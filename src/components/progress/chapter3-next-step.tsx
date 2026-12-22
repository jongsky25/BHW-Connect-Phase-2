import Link from "next/link";
import type { ChapterProgress } from "@/lib/progress/manual-progress";
import type { Locale } from "./progress-styles";

export function Chapter3NextStep({ chapter, locale }: { chapter: ChapterProgress; locale: Locale }) {
  const en = locale === "en";
  const units = chapter.subchapters.filter(unit => unit.counts.total > 0);
  const next = units.find(unit => unit.counts.done < unit.counts.total);
  const target = next ?? units[0];
  if (!target) return null;

  const started = chapter.counts.done > 0 || units.some(unit => unit.state === "in_progress");
  const action = started ? (en ? "Continue" : "Ituloy ang") : (en ? "Start" : "Simulan ang");
  const label = next
    ? `${action} ${target.number} · ${en ? target.title_en : target.title_fil}`
    : en ? `Review from ${target.number}` : `Balikan mula sa ${target.number}`;

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink/80">
        {next
          ? en ? "You can study Chapter 3 without a pretest." : "Maaari mong pag-aralan ang Kabanata 3 nang walang paunang pagsusulit."
          : en ? "You finished the required lessons. Ask your facilitator about supervised practice."
            : "Natapos mo na ang mga kinakailangang aralin. Tanungin ang iyong tagapagsanay tungkol sa pagsasanay na may gabay."}
      </p>
      <Link prefetch={false} href={target.href}
        className="flex min-h-12 items-center justify-center rounded-xl bg-primary px-4 py-3 text-center font-semibold text-on-primary">
        {label}
      </Link>
      {chapter.certificateCode && (
        <Link prefetch={false} className="inline-flex min-h-11 items-center underline" href={`/certificates/${chapter.certificateCode}`}>
          {en ? "View certificate" : "Tingnan ang sertipiko"}
        </Link>
      )}
    </div>
  );
}
