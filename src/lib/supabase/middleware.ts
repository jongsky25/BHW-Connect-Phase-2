import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPreviewableRole, type AppRole } from "../auth/roles";
import { resolveFlags, tryFetchFlagRows } from "../flags/get-flags";
import type { FeatureFlags } from "../flags/types";
import { PREVIEW_COOKIE } from "../preview/cookies";
import { APP_FLAGS_HEADER, APP_USER_HEADER, getAppUser, type AppUser } from "./app-user";
import { getSupabaseAnonKey, getSupabaseUrl } from "./env";

// A BHW's working day session: idle 8h with no requests signs them out,
// refreshed on every request that carries an active session (§5.1).
const IDLE_TIMEOUT_MS = 8 * 60 * 60 * 1000;
const LAST_ACTIVITY_COOKIE = "bhw_last_activity";

// The header bell's unread count was a `count: exact` query on notifications
// (whose RLS evaluates org_unit_path() per row) on every page request — the
// second most-called query on the pilot. It is cached per user in a cookie
// for a minute instead, and recomputed at once when the read cursor moves or
// on /notifications itself. The value is display-only: tampering with it only
// changes the number the same user sees on their own bell.
const NOTIF_COOKIE = "bhw_notif_unread";
const NOTIF_TTL_MS = 60 * 1000;

// Vercel kills a middleware that has not answered within 25 s. When the
// database is slow (27 Sep and 14 Oct: Supabase calls took 5-15 s under load),
// each read below gets its own budget so one slow call degrades the page
// instead of hanging the request until it is killed. Worst case is about
// max(profile, flags) + unread count + claims, well inside 25 s.
const PROFILE_TIMEOUT_MS = 8_000;
const FLAGS_TIMEOUT_MS = 6_000;
const NOTIF_TIMEOUT_MS = 3_000;

// The last flag rows this instance read. If the flags read fails or times out
// these are used rather than the defaults, which would hide e-learning etc.
// from everyone until the database recovers. Per-instance and best effort.
let lastFlagRows: Awaited<ReturnType<typeof tryFetchFlagRows>> = null;
let lastFlagRowsAt = 0;

// Flags change when an admin flips a toggle, not per request, but every page
// request used to read the table (one of the two reads in every 504 burst on
// 15 Oct). Rows younger than this are reused without a query. A toggle
// reaches each instance within this window.
const FLAGS_TTL_MS = 30 * 1000;

export function resetFlagRowsCache() {
  lastFlagRows = null;
  lastFlagRowsAt = 0;
}

async function loadFlagRows(supabase: Parameters<typeof tryFetchFlagRows>[0]) {
  if (lastFlagRows && Date.now() - lastFlagRowsAt < FLAGS_TTL_MS) return lastFlagRows;
  const rows = await tryFetchFlagRows(supabase, AbortSignal.timeout(FLAGS_TIMEOUT_MS));
  if (rows) {
    lastFlagRows = rows;
    lastFlagRowsAt = Date.now();
  }
  return rows ?? lastFlagRows ?? [];
}

// Shown instead of signing the visitor out when their profile could not be
// read in time. Retries itself; the session cookie is untouched.
function busyResponse(pathname: string) {
  if (isApiPath(pathname)) {
    return NextResponse.json({ error: "busy" }, { status: 503, headers: { "Retry-After": "5" } });
  }
  return new NextResponse(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="5"><title>BHW Connect</title></head>' +
      '<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem">' +
      "<h1>Sandali lang po / One moment</h1>" +
      "<p>Maraming gumagamit ngayon. Susubukan ulit ito nang kusa sa loob ng ilang segundo.</p>" +
      "<p>Many people are online right now. This page will retry automatically in a few seconds.</p></body></html>",
    {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "5", "Cache-Control": "no-store" },
    },
  );
}

const PUBLIC_PATHS = new Set(["/", "/privacy", "/login", "/offline"]);

function isApiPath(pathname: string) {
  return pathname.startsWith("/api/");
}

// Certificate verification is meant to work for anyone with the code —
// employers, program officers — without requiring a BHW Connect account.
function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.has(pathname) || pathname.startsWith("/certificates/");
}

function redirectTo(request: NextRequest, path: string, response: NextResponse, search = "") {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = search;
  const redirect = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

function cleanAppHeaders(request: NextRequest) {
  const forwardedHeaders = new Headers(request.headers);
  for (const name of forwardedHeaders.keys()) {
    if (name.startsWith("x-app-")) forwardedHeaders.delete(name);
  }
  return forwardedHeaders;
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: cleanAppHeaders(request) } });

  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request: { headers: cleanAppHeaders(request) } });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getClaims() verifies the access token locally against the project's
  // published ES256 key (cached for 10 minutes per instance) and refreshes an
  // expired session like getUser() did — but without a round trip to the
  // Auth server, and the auth.users read behind it, on every request. A
  // deactivated account is still refused below: getAppUser() reads the
  // profile's status on every request.
  const { data: claimsData } = await supabase.auth.getClaims();
  const authUserId = claimsData?.claims?.sub ?? null;

  const pathname = request.nextUrl.pathname;

  if (!authUserId) {
    if (isApiPath(pathname)) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    if (!isPublicPath(pathname)) {
      return redirectTo(request, "/login", response);
    }
    return response;
  }

  const lastActivity = request.cookies.get(LAST_ACTIVITY_COOKIE)?.value;
  const idleExpired = lastActivity ? Date.now() - Number(lastActivity) > IDLE_TIMEOUT_MS : false;

  if (idleExpired) {
    await supabase.auth.signOut();
    const redirect = redirectTo(request, "/login?timeout=1", response);
    redirect.cookies.delete(LAST_ACTIVITY_COOKIE);
    return redirect;
  }

  response.cookies.set(LAST_ACTIVITY_COOKIE, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  // Pages need feature_flags for the layout headers below; start that read
  // alongside the profile lookup instead of after it, so the two cost one
  // round trip instead of two. API routes never use the flags (or the
  // unread count), so they skip both reads entirely. The rows can't be
  // resolved into role-effective flags until effectiveRole is known below
  // (docs/role-feature-toggles-plan.md §5 A2), so this reads rows, not flags.
  const flagRowsPromise = isApiPath(pathname) ? null : loadFlagRows(supabase);
  let appUser: AppUser | null;
  try {
    appUser = await getAppUser(supabase, authUserId, {
      signal: AbortSignal.timeout(PROFILE_TIMEOUT_MS),
      throwOnError: true,
    });
  } catch {
    // Slow or failing database, not a missing account: keep the session.
    return busyResponse(pathname);
  }

  if (!appUser || appUser.status !== "active") {
    await supabase.auth.signOut();
    if (isApiPath(pathname)) {
      return NextResponse.json({ error: "account inactive" }, { status: 403 });
    }
    return redirectTo(request, "/login?blocked=1", response);
  }

  if (appUser.must_change_password) {
    if (isApiPath(pathname)) {
      return NextResponse.json({ error: "password change required" }, { status: 403 });
    }
    if (pathname !== "/change-password") {
      return redirectTo(request, "/change-password", response);
    }
    return response;
  }

  if (!appUser.consented_at) {
    if (isApiPath(pathname)) {
      return NextResponse.json({ error: "consent required" }, { status: 403 });
    }
    if (pathname !== "/consent") {
      return redirectTo(request, "/consent", response);
    }
    return response;
  }

  // A BHW provisioned at their city/municipality chooses their PSGC barangay
  // before anything else (rpc_bhw_select_barangay).
  if (appUser.role === "bhw" && appUser.org_unit_level && appUser.org_unit_level !== "barangay") {
    if (isApiPath(pathname)) {
      return NextResponse.json({ error: "barangay selection required" }, { status: 403 });
    }
    if (pathname !== "/select-barangay") {
      return redirectTo(request, "/select-barangay", response);
    }
    return response;
  }

  // The public landing page only makes sense signed out; a signed-in user
  // opening the app's root goes to their own home.
  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/change-password" ||
    pathname === "/consent" ||
    pathname === "/select-barangay"
  ) {
    return redirectTo(request, "/home", response);
  }

  if (pathname.startsWith("/admin") && appUser.role !== "admin") {
    return redirectTo(request, "/home", response);
  }

  // RFT B1 (docs/role-feature-toggles-plan.md §4.4): only an admin's own
  // preview cookie is ever honoured — anyone else's is a leftover from a
  // role change or a forged cookie, and is deleted rather than trusted.
  const previewCookieValue = request.cookies.get(PREVIEW_COOKIE)?.value;
  let effectiveRole: AppRole = appUser.role;
  let isPreview = false;
  if (previewCookieValue) {
    if (appUser.role === "admin" && isPreviewableRole(previewCookieValue)) {
      effectiveRole = previewCookieValue;
      isPreview = true;
    } else {
      response.cookies.delete(PREVIEW_COOKIE);
    }
  }

  // Previewing hides the admin console from itself, so "what I see" stays
  // honest: the admin must exit preview to manage anything.
  if (isPreview && pathname.startsWith("/admin")) {
    return redirectTo(request, "/home", response, "?preview=1");
  }

  // RFT B2 (docs/role-feature-toggles-plan.md §6 B2): a client component can
  // fail to disable a write action it doesn't know about, but every write
  // still has to cross this route-handler boundary — so this is the one
  // place that has to hold, whatever a component forgets. GET requests
  // (including admin API reads, since isPreview is never true on /admin/*
  // for the reason above) are unaffected.
  if (isPreview && isApiPath(pathname) && request.method !== "GET") {
    return NextResponse.json({ error: "preview read-only" }, { status: 403 });
  }

  if (!flagRowsPromise) {
    // API routes still read x-app-language (via next-intl) for localized
    // exports/PDFs, so keep forwarding the profile headers.
    return withAppUserHeaders(response, request, appUser, effectiveRole, isPreview, null, 0);
  }

  const flags = resolveFlags(await flagRowsPromise, effectiveRole);

  let notifUnreadCount = 0;
  if (flags.notifications) {
    const since = appUser.notifications_last_read_at ?? "1970-01-01T00:00:00Z";
    const cached = readNotifCookie(request, appUser.id, since);
    if (cached !== null && !pathname.startsWith("/notifications")) {
      notifUnreadCount = cached;
    } else {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .gt("created_at", since)
        .abortSignal(AbortSignal.timeout(NOTIF_TIMEOUT_MS));
      // Display-only: on a timeout show the last cached number (or 0) and
      // leave the cookie alone, so the next request tries again.
      if (error) {
        notifUnreadCount = cached ?? 0;
      } else {
        notifUnreadCount = count ?? 0;
        response.cookies.set(NOTIF_COOKIE, [appUser.id, since, Date.now(), notifUnreadCount].join("~"), {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
        });
      }
    }
  }

  return withAppUserHeaders(response, request, appUser, effectiveRole, isPreview, flags, notifUnreadCount);
}

// A cached count is only reused for the same user and read cursor, and for
// NOTIF_TTL_MS; anything else (another account on this browser, a mark-read,
// a malformed value) recomputes.
function readNotifCookie(request: NextRequest, appUserId: string, since: string): number | null {
  const parts = request.cookies.get(NOTIF_COOKIE)?.value.split("~");
  if (!parts || parts.length !== 4) return null;
  const [userId, cachedSince, at, count] = parts;
  const cachedAt = Number(at);
  const value = Number(count);
  if (userId !== appUserId || cachedSince !== since) return null;
  if (!Number.isFinite(cachedAt) || Date.now() - cachedAt > NOTIF_TTL_MS) return null;
  if (!Number.isInteger(value) || value < 0) return null;
  return value;
}

// The root layout and i18n config need the signed-in user's language/a11y
// prefs (and, since INC-15, whether offline_pwa is on; since INC-16, the
// notifications flag + unread count for the header bell) on every request,
// but appUser/flags are already fetched above — forward them as request
// headers instead of making the layout re-fetch a second time inside the
// page render. That second fetch was adding an extra Supabase round trip to
// every request (including the public "/" this middleware already lets
// through), which was enough to blow the Lighthouse performance budget.
function withAppUserHeaders(
  response: NextResponse,
  request: NextRequest,
  appUser: AppUser,
  effectiveRole: AppRole,
  isPreview: boolean,
  flags: FeatureFlags | null,
  notifUnreadCount: number,
) {
  const forwardedHeaders = cleanAppHeaders(request);
  forwardedHeaders.set("x-app-language", appUser.language);
  forwardedHeaders.set("x-app-a11y", JSON.stringify(appUser.a11y_settings ?? {}));
  forwardedHeaders.set("x-app-offline-pwa", flags?.offline_pwa ? "1" : "0");
  forwardedHeaders.set("x-app-notifications", flags?.notifications ? "1" : "0");
  forwardedHeaders.set("x-app-notif-unread", String(notifUnreadCount));
  // Signed-in users landed here with a fully set-up account (active, password
  // set, consented) — the site header's app-name link should take them back
  // to their /home, not the signed-out "/" marketing page it defaults to.
  forwardedHeaders.set("x-app-signed-in", "1");
  forwardedHeaders.set("x-app-username", appUser.username);
  forwardedHeaders.set("x-app-role", appUser.role);
  // RFT B1 (docs/role-feature-toggles-plan.md §4.4): the role every page and
  // layout should gate and resolve flags on (src/lib/auth/viewer.ts) — the
  // admin's own role, unless a validated `bhw_view_as` preview is active.
  forwardedHeaders.set("x-app-effective-role", effectiveRole);
  forwardedHeaders.set("x-app-preview", isPreview ? "1" : "0");
  // Lets the root layout tell whether the signed-in user is one of the
  // super admin's test personas (the persona bar) without another lookup.
  forwardedHeaders.set("x-app-user-id", appUser.id);
  // The whole profile and flag set this middleware already read, so pages'
  // getRequestAppUser()/getRequestFeatureFlags() (src/lib/supabase/request.ts)
  // reuse them instead of querying users and feature_flags a second time.
  // cleanAppHeaders() strips any client-sent x-app-* first, so these can
  // only come from here. The profile is URI-encoded: names can hold "ñ" and
  // header values must be ASCII.
  forwardedHeaders.set(APP_USER_HEADER, encodeURIComponent(JSON.stringify(appUser)));
  if (flags) forwardedHeaders.set(APP_FLAGS_HEADER, JSON.stringify(flags));

  const next = NextResponse.next({ request: { headers: forwardedHeaders } });
  for (const cookie of response.cookies.getAll()) {
    next.cookies.set(cookie);
  }
  return next;
}
