import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { InitialAvatar, TimeAgo } from "@/components/forum/forum-meta";
import type { ForumCategory } from "@/lib/forum/types";
import { createClient } from "@/lib/supabase/server";
import { getRequestAppUser, getRequestAuthUser, getRequestFeatureFlags } from "@/lib/supabase/request";

type ThreadListRow = {
  id: string;
  title: string;
  author_full_name: string;
  tags: string[];
  created_at: string;
  category_id: string;
  forum_categories: { name_fil: string; name_en: string } | null;
};

const THREAD_LIMIT = 50;

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string }>;
}) {
  const { category, tag } = await searchParams;
  const supabase = await createClient();
  const flags = await getRequestFeatureFlags();

  if (!flags.forum) {
    redirect("/home");
  }

  const {
    data: { user },
  } = await getRequestAuthUser();
  if (!user) {
    redirect("/login");
  }
  const appUser = await getRequestAppUser(user.id);
  if (!appUser) {
    redirect("/login");
  }

  const t = await getTranslations("forum");
  const tCrumbs = await getTranslations("breadcrumbs");
  const locale = await getLocale();
  const en = locale === "en";

  const { data: categories } = await supabase
    .from("forum_categories")
    .select("id, slug, name_fil, name_en, description_fil, description_en, sort_order")
    .order("sort_order")
    .returns<ForumCategory[]>();

  // status='visible' already excludes a moderator-hidden thread (its own
  // hidden_at is set at the same time); archived_at is the one column that
  // status doesn't cover, so it's filtered directly here rather than through
  // the shared withVisible() helper, which would filter hidden_at too and
  // could read as redundant with the status check right next to it.
  let query = supabase
    .from("forum_threads")
    .select("id, title, author_full_name, tags, created_at, category_id, forum_categories(name_fil, name_en)")
    .eq("status", "visible")
    .is("archived_at", null)
    .order("created_at", { ascending: false })
    // Newest first, bounded: the list page must never read every thread.
    .limit(THREAD_LIMIT);

  if (category) {
    query = query.eq("category_id", category);
  }
  if (tag) {
    query = query.contains("tags", [tag]);
  }

  const { data: threads } = await query.returns<ThreadListRow[]>();
  const rows = threads ?? [];

  const now = new Date().getTime();
  const pill = (active: boolean) => `inline-flex min-h-11 items-center rounded-full px-4 text-sm ${
    active ? "bg-ink font-semibold text-canvas" : "border border-ink/20 bg-surface text-ink hover:border-ink/40"
  }`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-2">
        <Breadcrumbs items={[{ label: tCrumbs("home"), href: "/home" }, { label: t("heading") }]} />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{t("heading")}</h1>
            <p className="mt-1 text-ink/80 sm:text-lg">{t("intro")}</p>
          </div>
          <Link prefetch={false}
            href="/forum/new"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-5 font-semibold text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span aria-hidden="true" className="text-xl leading-none">+</span>
            {t("newThreadCta")}
          </Link>
        </div>
      </div>

      {categories && categories.length > 0 ? (
        <nav aria-label={t("heading")} className="flex flex-wrap gap-2">
          <Link prefetch={false} href="/forum" aria-current={!category ? "page" : undefined} className={pill(!category)}>
            {t("allCategories")}
          </Link>
          {categories.map((c) => (
            <Link prefetch={false}
              key={c.id}
              href={`/forum?category=${c.id}`}
              aria-current={category === c.id ? "page" : undefined}
              className={pill(category === c.id)}
            >
              {en ? c.name_en : c.name_fil}
            </Link>
          ))}
        </nav>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState message={t("empty")} actionLabel={t("newThreadCta")} actionHref="/forum/new" />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((thread) => (
            <li key={thread.id}>
              <Link prefetch={false}
                href={`/forum/${thread.id}`}
                className="flex min-h-11 items-start gap-4 rounded-2xl border border-ink/10 bg-surface p-4 text-ink hover:border-ink/25 sm:p-5"
              >
                <InitialAvatar name={thread.author_full_name} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="break-words text-lg font-semibold leading-snug">{thread.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink/75">
                    <span>{thread.author_full_name}</span>
                    <span aria-hidden="true">·</span>
                    <TimeAgo iso={thread.created_at} locale={locale} now={now} />
                    {thread.forum_categories ? (
                      <span className="rounded-full border border-secondary/50 px-2.5 py-0.5 text-xs font-semibold text-secondary">
                        {en ? thread.forum_categories.name_en : thread.forum_categories.name_fil}
                      </span>
                    ) : null}
                    {thread.tags.map((tagValue) => (
                      <span key={tagValue} className="text-xs">#{tagValue}</span>
                    ))}
                  </span>
                </span>
                <span aria-hidden="true" className="self-center text-xl text-ink/50">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
