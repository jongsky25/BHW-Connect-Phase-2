"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { InitialAvatar } from "@/components/forum/forum-meta";
import type { Announcement } from "@/lib/announcements/types";

type Props = {
  announcement: Announcement;
  locale: string;
  /** RFT C4: the admin console's Visibility badge + actions menu, rendered
   * where the old standalone Delete button used to be. Absent for the
   * user-facing feed. */
  actions?: ReactNode;
  /** The feed passes "2 hours ago"; without it the card shows the date. */
  timeLabel?: ReactNode;
  /** Posted today, so the feed marks it "New". */
  isNew?: boolean;
};

/** The site name for the link button ("doh.gov.ph"); the raw text if it is not a URL. */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function AnnouncementCard({ announcement, locale, actions, timeLabel, isNew = false }: Props) {
  const t = useTranslations("announcements");
  const body = locale === "en" ? announcement.body_en : announcement.body_fil;
  const postedAt = new Date(announcement.created_at).toLocaleDateString(locale === "en" ? "en-US" : "fil-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const author = announcement.users?.full_name ?? null;
  const place = announcement.org_units?.name ?? "—";

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-ink/10 bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <InitialAvatar name={author ?? place} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="break-words font-semibold text-ink">{author ?? place}</span>
          <span className="text-sm text-ink/75">
            {author ? `${place} · ` : ""}
            {timeLabel ?? postedAt}
          </span>
        </div>
        {isNew ? (
          <span className="shrink-0 rounded-full bg-celebration px-2.5 py-0.5 text-xs font-bold text-celebration-ink">
            {t("newTag")}
          </span>
        ) : null}
      </div>

      <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-ink sm:text-lg">{body}</p>

      {announcement.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin-authored announcement image, no known dimensions to optimize for
        <img
          src={announcement.image_url}
          alt=""
          className="max-h-[28rem] w-full rounded-xl border border-ink/10 object-cover"
        />
      ) : null}

      {announcement.link_url ? (
        <a
          href={announcement.link_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 self-stretch rounded-xl border-2 border-secondary/60 px-4 text-sm font-semibold text-secondary hover:bg-secondary/5 sm:self-start"
        >
          {t("openLink")} · {linkHost(announcement.link_url)}
          <span aria-hidden="true">↗</span>
        </a>
      ) : null}

      {actions ? <div className="self-start">{actions}</div> : null}
    </article>
  );
}
