import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { AnnouncementCard } from "@/components/announcements/announcement-card";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { TimeAgo } from "@/components/forum/forum-meta";
import { groupAnnouncements, type AnnouncementGroup } from "@/lib/announcements/group";
import type { Announcement } from "@/lib/announcements/types";
import { withVisible } from "@/lib/content/visibility";
import { createClient } from "@/lib/supabase/server";
import { getRequestAppUser, getRequestAuthUser, getRequestFeatureFlags } from "@/lib/supabase/request";

const FEED_LIMIT = 50;
export default async function AnnouncementsPage() {
  const supabase = await createClient();
  const flags = await getRequestFeatureFlags();

  if (!flags.announcements) {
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

  const t = await getTranslations("announcements");
  const tCrumbs = await getTranslations("breadcrumbs");
  const locale = await getLocale();

  const { data: announcements } = await withVisible(
    supabase
      .from("announcements")
      .select(
        "id, org_unit_id, author_user_id, body_fil, body_en, link_url, image_url, created_at, hidden_at, archived_at, org_units(name), users!announcements_author_user_id_fkey(full_name)",
      ),
  )
    .order("created_at", { ascending: false })
    // Newest first, bounded: the feed must never read every announcement.
    .limit(FEED_LIMIT)
    .returns<Announcement[]>();

  const rows = announcements ?? [];

  const now = new Date().getTime();
  const headings: Record<AnnouncementGroup, string> = { today: t("groupToday"), week: t("groupWeek"), earlier: t("groupEarlier") };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-2">
        <Breadcrumbs items={[{ label: tCrumbs("home"), href: "/home" }, { label: t("heading") }]} />
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{t("heading")}</h1>
        <p className="text-ink/80 sm:text-lg">{t("intro")}</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState message={t("empty")} />
      ) : (
        groupAnnouncements(rows, now).map(({ group, rows: groupRows }) => (
          <section key={group} aria-labelledby={`announcements-${group}`} className="flex flex-col gap-4">
            <h2 id={`announcements-${group}`} className="text-sm font-bold uppercase tracking-wide text-ink/75">{headings[group]}</h2>
            {groupRows.map((announcement) => (
              <div key={announcement.id} id={`announcement-${announcement.id}`} className="scroll-mt-24">
                <AnnouncementCard
                  announcement={announcement}
                  locale={locale}
                  timeLabel={<TimeAgo iso={announcement.created_at} locale={locale} now={now} />}
                  isNew={group === "today"}
                />
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
