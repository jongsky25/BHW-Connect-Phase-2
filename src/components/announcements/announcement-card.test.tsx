import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import fil from "../../../messages/fil.json";
import { groupAnnouncements } from "@/lib/announcements/group";
import type { Announcement } from "@/lib/announcements/types";
import { AnnouncementCard, linkHost } from "./announcement-card";

const base: Announcement = {
  id: "a1", org_unit_id: "o1", author_user_id: "u1",
  body_fil: "Bakuna sa Sabado.", body_en: "Vaccination on Saturday.",
  link_url: "https://www.doh.gov.ph/vaccines", image_url: null,
  created_at: "2026-12-17T01:00:00Z", hidden_at: null, archived_at: null,
  org_units: { name: "Batong Malake" }, users: { full_name: "Rosa Cruz" },
};

function show(locale: "en" | "fil", props: Partial<Parameters<typeof AnnouncementCard>[0]> = {}) {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : fil}>
      <AnnouncementCard announcement={base} locale={locale} {...props} />
    </NextIntlClientProvider>,
  );
}

afterEach(cleanup);

describe("AnnouncementCard", () => {
  it("shows the author, place, message and a site-named link button", () => {
    show("fil", { isNew: true, timeLabel: "2 oras ang nakalipas" });
    expect(screen.getByText("Rosa Cruz")).toBeInTheDocument();
    expect(screen.getByText("Batong Malake · 2 oras ang nakalipas")).toBeInTheDocument();
    expect(screen.getByText("Bakuna sa Sabado.")).toBeInTheDocument();
    expect(screen.getByText(fil.announcements.newTag)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Buksan ang link · doh\.gov\.ph/ });
    expect(link).toHaveAttribute("href", "https://www.doh.gov.ph/vaccines");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("keeps the date and the admin actions when used in the console", () => {
    show("en", { actions: <button type="button">Actions</button> });
    expect(screen.getByText(/December 17, 2026/)).toBeInTheDocument();
    expect(screen.queryByText(en.announcements.newTag)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions" })).toBeInTheDocument();
  });

  it("names a link by its site, or falls back to the raw text", () => {
    expect(linkHost("https://www.doh.gov.ph/x?y=1")).toBe("doh.gov.ph");
    expect(linkHost("not a url")).toBe("not a url");
  });
});

describe("groupAnnouncements", () => {
  it("splits by the Philippine calendar day and a seven-day window, newest groups first", () => {
    // 17 Dec 2026, 09:00 in Manila.
    const now = Date.parse("2026-12-17T01:00:00Z");
    const rows = [
      { id: "today-early", created_at: "2026-12-16T16:30:00Z" }, // 00:30 Manila, 17 Dec
      { id: "yesterday", created_at: "2026-12-16T15:30:00Z" }, // 23:30 Manila, 16 Dec
      { id: "six-days", created_at: "2026-12-11T02:00:00Z" },
      { id: "old", created_at: "2026-11-30T02:00:00Z" },
    ];
    expect(groupAnnouncements(rows, now).map(({ group, rows: r }) => [group, r.map((x) => x.id)])).toEqual([
      ["today", ["today-early"]],
      ["week", ["yesterday", "six-days"]],
      ["earlier", ["old"]],
    ]);
    expect(groupAnnouncements([], now)).toEqual([]);
  });
});
