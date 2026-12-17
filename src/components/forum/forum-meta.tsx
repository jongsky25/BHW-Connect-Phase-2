// Small presentational helpers shared by the forum list and thread pages.

const TINTS = ["bg-primary/15", "bg-secondary/15", "bg-info/15", "bg-celebration/25"];

/** A decorative initial avatar; the name itself is always shown as text beside it. */
export function InitialAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const box = size === "sm" ? "h-9 w-9 text-sm" : "h-11 w-11 text-base";
  return (
    <span aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-ink ${box} ${TINTS[hash % TINTS.length]}`}>
      {initial}
    </span>
  );
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600], ["month", 30 * 24 * 3600], ["week", 7 * 24 * 3600],
  ["day", 24 * 3600], ["hour", 3600], ["minute", 60],
];

/** "2 hours ago" / "2 oras ang nakalipas", with the exact date in the element's dateTime. */
export function TimeAgo({ iso, locale, now }: { iso: string; locale: string; now: number }) {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const format = new Intl.RelativeTimeFormat(locale === "en" ? "en" : "fil", { numeric: "auto" });
  const [unit, size] = UNITS.find(([, s]) => Math.abs(seconds) >= s) ?? ["minute", 60];
  const text = Math.abs(seconds) < 60 ? format.format(0, "minute") : format.format(Math.round(seconds / size), unit);
  return <time dateTime={iso}>{text}</time>;
}
