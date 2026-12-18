// Splits the announcements feed into Today / This week / Earlier.

const WEEK_MS = 7 * 24 * 3600 * 1000;

// Calendar day in the Philippines, so "Today" matches what a BHW sees.
const manilaDay = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(date);

export type AnnouncementGroup = "today" | "week" | "earlier";

export function groupAnnouncements<T extends { created_at: string }>(rows: T[], now: number): { group: AnnouncementGroup; rows: T[] }[] {
  const today = manilaDay(new Date(now));
  const groups: Record<AnnouncementGroup, T[]> = { today: [], week: [], earlier: [] };
  for (const row of rows) {
    const created = new Date(row.created_at);
    if (manilaDay(created) === today) groups.today.push(row);
    else if (now - created.getTime() < WEEK_MS) groups.week.push(row);
    else groups.earlier.push(row);
  }
  return (["today", "week", "earlier"] as const).filter((g) => groups[g].length).map((g) => ({ group: g, rows: groups[g] }));
}
