import Link from "next/link";
import { ActivityLibrary } from "./activity-library";
import type { FacilitatorActivity } from "@/lib/elearning/activities";
import type { ReactNode } from "react";
import { NotesMarkdown } from "@/components/elearning/notes-markdown";
import {
  FacilitatorRoster,
  type RosterIndicator,
  type RosterRow,
} from "@/components/elearning/facilitator-roster";
import { parseFacilitatorNotes, type CompetencyObservation, type TestItemStat } from "@/lib/elearning/facilitator-guide";
import type { CourseModuleFacilitatorNotes, CourseSessionDelivery, ObservationIndicator } from "@/lib/elearning/types";
import type { CourseModuleVisual } from "@/lib/elearning/types";
import { sanitizeSvgMarkup } from "@/lib/elearning/svg-allowlist";

// Facilitator guide for the manual's subchapter and lesson pages. Server
// components only; rendered only for assessor/admin viewers, from notes RLS
// already withholds from BHWs. Never pass these props to learner components.

type Lang = "fil" | "en";
const pick = (lang: Lang, fil: string, en: string) => (lang === "en" ? en : fil);

function Section({ id, title, open = false, compact = false, children }: { id: string; title: string; open?: boolean; compact?:boolean; children: ReactNode }) {
  return (
    <details id={id} open={open} className={`group rounded-xl border border-ink/15 ${compact?'p-3 sm:p-5':'p-5'} [&_summary::-webkit-details-marker]:hidden`}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 font-semibold">
        <span>{title}</span>
        <span aria-hidden className="text-ink/50 transition-transform group-open:rotate-90">›</span>
      </summary>
      <div id={`${id}-content`} tabIndex={-1} className="mt-4 flex scroll-mt-40 flex-col gap-4 focus-visible:outline-2 focus-visible:outline-primary md:scroll-mt-28">{children}</div>
    </details>
  );
}

export function IndicatorCard({ indicator, objective, lang, index, id, collapsibleLevels=false }: { indicator: ObservationIndicator; objective?: string; lang: Lang; index: number; id?:string; collapsibleLevels?:boolean }) {
  const levels: Array<[string, string, string]> = [
    [pick(lang, "Kaya na", "Kaya na (can do)"), pick(lang, indicator.levels.kaya_na_fil, indicator.levels.kaya_na_en), "bg-success/10"],
    [pick(lang, "Kailangan pa ng practice", "Needs practice"), pick(lang, indicator.levels.kailangan_practice_fil, indicator.levels.kailangan_practice_en), "bg-celebration/40"],
    [pick(lang, "Hindi pa", "Not yet"), pick(lang, indicator.levels.hindi_pa_fil, indicator.levels.hindi_pa_en), "bg-danger/10"],
  ];
  const rubric=<dl className={`mt-3 grid grid-cols-1 ${collapsibleLevels?'gap-3 lg:grid-cols-3':'gap-2 sm:grid-cols-3'}`}>
    {levels.map(([label, text, tone]) => (
      <div key={label} className={`rounded-md ${collapsibleLevels?'min-w-0 p-3':'p-2'} ${tone}`}>
        <dt className={collapsibleLevels?'font-semibold text-ink':'text-xs font-semibold uppercase tracking-wide text-ink/70'}>{label}</dt>
        <dd className={collapsibleLevels?'mt-2 leading-relaxed text-ink':'mt-1 text-sm text-ink/85'}>{text}</dd>
      </div>
    ))}
  </dl>;
  return (
    <li id={id} tabIndex={id?-1:undefined} className={`rounded-md border ${collapsibleLevels?'min-w-0 scroll-mt-40 space-y-4 border-ink/20 p-3 text-base leading-relaxed wrap-anywhere focus-visible:outline-2 focus-visible:outline-primary sm:p-4 md:scroll-mt-28':'border-ink/10 p-4'}`}>
      {collapsibleLevels?<>
        <h3 className="text-lg font-semibold">{`Indicator ${index+1}`}</h3>
        {objective&&<div><p className="font-semibold">{pick(lang,'Layunin','Objective')}</p><p className="mt-1">{objective}</p></div>}
        <dl className="space-y-4">
          <div className="border-l-4 border-success pl-3"><dt className="font-semibold">{pick(lang,'Nakikita — kaya na','What you see when they can')}</dt><dd className="mt-1">{pick(lang,indicator.observable_fil,indicator.observable_en)}</dd></div>
          <div className="border-l-4 border-danger pl-3"><dt className="font-semibold">{pick(lang,'Hindi pa sapat','Not yet')}</dt><dd className="mt-1">{pick(lang,indicator.not_yet_fil,indicator.not_yet_en)}</dd></div>
        </dl>
        <details className="rounded-md border border-ink/20 p-3">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">{pick(lang,'Ihambing ang tatlong antas','Compare the three levels')}</summary>
          {rubric}
        </details>
      </>:<>
      <p className="text-sm text-ink/60">{pick(lang, `Indicator ${index + 1}`, `Indicator ${index + 1}`)}{objective ? ` · ${objective}` : ""}</p>
      <p className="mt-2 font-medium text-success">{pick(lang, "Nakikita — kaya na: ", "What you see when they can: ")}{pick(lang, indicator.observable_fil, indicator.observable_en)}</p>
      <p className="mt-1 font-medium text-danger">{pick(lang, "Hindi pa sapat: ", "Not yet: ")}{pick(lang, indicator.not_yet_fil, indicator.not_yet_en)}</p>
      {rubric}
      </>}
    </li>
  );
}

export type GuideLesson = {
  id: string;
  href: string;
  title: string;
  objectives: string[];
  takeaways: string[];
};

export type SubchapterGuideView = "learning" | "competency" | "activities" | "run" | "bhws" | "slides";

export function SubchapterFacilitatorGuide({
  monitoring,
  lang,
  lessons,
  objectives,
  notes,
  roster,
  observations,
  moduleId,
  rosterTruncated,
  deliveries = [],
  view,
  href,
  slidesContent,
  visuals = [],
}: {
  lang: Lang;
  lessons: GuideLesson[];
  objectives: string[];
  notes: CourseModuleFacilitatorNotes | null;
  roster: RosterRow[];
  observations: CompetencyObservation[];
  moduleId: string;
  monitoring?: "chapter-2" | "chapter-3";
  rosterTruncated: boolean;
  deliveries?: CourseSessionDelivery[];
  view: SubchapterGuideView;
  href: string;
  slidesContent: ReactNode;
  visuals?: CourseModuleVisual[];
}) {
  const indicators = notes?.observation_indicators ?? [];
  const rosterIndicators: RosterIndicator[] = indicators.map((i) => ({
    objective_index: i.objective_index,
    observable: pick(lang, i.observable_fil, i.observable_en),
    levels: {
      kaya_na: pick(lang, i.levels.kaya_na_fil, i.levels.kaya_na_en),
      kailangan_practice: pick(lang, i.levels.kailangan_practice_fil, i.levels.kailangan_practice_en),
      hindi_pa: pick(lang, i.levels.hindi_pa_fil, i.levels.hindi_pa_en),
    },
  }));
  const script = notes ? pick(lang, notes.notes_fil, notes.notes_en) : "";
  const statement = notes ? pick(lang, notes.competency_statement_fil, notes.competency_statement_en) : "";
  const choices: Array<{ key: SubchapterGuideView; fil: string; en: string }> = [
    { key: "learning", fil: "Ano ang natututuhan", en: "What BHWs learn" },
    { key: "competency", fil: "Kakayahang hahanapin", en: "Competency" },
    ...(notes?.activities?.length ? [{ key: "activities" as const, fil: "Mga gawain", en: "Activities" }] : []),
    { key: "run", fil: "Paano patakbuhin", en: "How to run it" },
    { key: "bhws", fil: "Mga BHW", en: "BHWs" },
    { key: "slides", fil: "BHW Slides", en: "BHW Slides" },
  ];

  return (
    <section aria-labelledby="facilitator-guide" className="flex flex-col gap-4">
      <div className="rounded-xl border border-secondary/30 bg-secondary/5 p-5">
        <h2 id="facilitator-guide" className="text-xl font-semibold">{pick(lang, "Gabay ng facilitator", "Facilitator guide")}</h2>
        <p className="mt-1 text-sm text-ink/70">
          {pick(lang,
            "Para lamang sa facilitator at admin. Hindi ito nakikita ng BHW.",
            "For facilitators and admins only. BHWs never see this.")}
        </p>
        <nav className="mt-4 grid gap-2 sm:grid-cols-2" aria-label={pick(lang, "Mga bahagi ng gabay", "Guide sections")}>
          {choices.map(({ key, fil, en }) => (
            <Link prefetch={false} key={key} href={key === "learning" ? href : `${href}?view=${key}`}
              aria-current={view === key ? "page" : undefined}
              className={`flex min-h-[48px] items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary ${view === key ? "border-primary bg-primary text-on-primary" : "border-ink/20 bg-canvas text-ink hover:bg-ink/5"}`}>
              <span>{pick(lang, fil, en)}</span><span aria-hidden="true">›</span>
            </Link>
          ))}
        </nav>
      </div>

      {view === "learning" && <Section id="guide-learning" title={pick(lang, "1. Ano ang natututuhan ng BHW dito", "1. What the BHW is learning here")} open>
        {objectives.length > 0 && (
          <div>
            <p className="font-medium">{pick(lang, "Mga layunin ng subchapter", "Subchapter objectives")}</p>
            <ul className="mt-1 list-disc pl-5 text-ink/85">{objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
          </div>
        )}
        <ol className="flex flex-col gap-3">
          {lessons.map((l, i) => (
            <li key={l.id} className="rounded-md border border-ink/10 p-4">
              <Link prefetch={false} className="font-semibold underline" href={l.href}>{i + 1}. {l.title}</Link>
              {l.objectives.length > 0 && (
                <p className="mt-1 text-sm text-ink/70">{pick(lang, "Layunin: ", "Objective: ")}{l.objectives.join(" · ")}</p>
              )}
              {l.takeaways.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-sm text-ink/85">{l.takeaways.map((t, j) => <li key={j}>{t}</li>)}</ul>
              )}
            </li>
          ))}
        </ol>
      </Section>}

      {view === "competency" && <Section id="guide-competency" title={pick(lang, "2. Kakayahang hahanapin sa BHW", "2. Competency to look for")} open compact>
        {indicators.length>1&&<nav aria-label={pick(lang,'Pumunta sa indicator','Jump to an indicator')} className="flex flex-wrap gap-2">
          {indicators.map((_,i)=><a key={i} href={`#competency-indicator-${i+1}`} className="inline-flex min-h-11 items-center rounded-md border border-ink/25 px-3 py-2 underline">{`Indicator ${i+1}`}</a>)}
        </nav>}
        {statement && (
          <div className="rounded-md border border-secondary/30 bg-secondary/5 p-3 leading-relaxed wrap-anywhere">
            <p className="font-semibold">{pick(lang, "Pahayag ng kakayahan", "Competency statement")}</p>
            <p className="mt-2">{statement}</p>
          </div>
        )}
        {indicators.length ? (
          <ul className="flex flex-col gap-3">
            {indicators.map((ind, i) => <IndicatorCard key={i} id={`competency-indicator-${i+1}`} collapsibleLevels index={i} indicator={ind} lang={lang} objective={objectives[ind.objective_index]} />)}
          </ul>
        ) : (
          <p className="text-ink/85">{pick(lang, "Wala pang indicator para sa subchapter na ito.", "No indicators authored for this subchapter yet.")}</p>
        )}
        {visuals.length > 0 && <section aria-label={pick(lang, "Mga dayagram bilang sanggunian", "Reference diagrams")} className="space-y-3 border-t border-ink/15 pt-4">
          <h3 className="text-lg font-semibold">{pick(lang, "Mga dayagram bilang sanggunian", "Reference diagrams")}</h3>
          <p>{pick(lang,
            "Ipinapakita ng mga dayagram ang mga tungkulin at daloy ng talaan. Gamitin ang buong pamantayan sa itaas sa pagmamasid at pagmamarka.",
            "These diagrams show the roles and record flow. Use the full criteria above when observing and rating a BHW.")}</p>
          <div className="grid gap-3 lg:grid-cols-3">{visuals.map(visual => {
            const svg = visual.svg_markup ? sanitizeSvgMarkup(visual.svg_markup) : null;
            const alt = pick(lang, visual.alt_text_fil, visual.alt_text_en);
            return (svg || visual.image_url) && <figure key={visual.id} className="min-w-0 space-y-2 rounded-lg border border-ink/15 p-3">
              {svg ? <div role="img" aria-label={alt} className="text-ink [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{__html:svg}} />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={visual.image_url!} alt={alt} className="w-full" />}
              <figcaption>{pick(lang, visual.caption_fil, visual.caption_en)}</figcaption>
            </figure>;
          })}</div>
        </section>}
      </Section>}

      {view === "activities" && <ActivityLibrary activities={notes?.activities ?? []} lang={lang}/>}
      {view === "run" && <Section id="guide-run" title={pick(lang, "3. Paano patakbuhin ang subchapter", "3. How to run this subchapter")} open>
        {script ? <NotesMarkdown markdown={script} /> : <p className="text-sm text-ink/75">{pick(lang, "Wala pang tala ng facilitator.", "No facilitator notes authored yet.")}</p>}
        {lessons.length>0 && <nav aria-label={pick(lang,"Mga gabay ng facilitator sa bawat aralin","Lesson facilitation guides")}>
          <h3 className="font-semibold">{pick(lang,"Buksan ang gabay sa bawat aralin","Open a lesson’s facilitator guide")}</h3>
          <ul className="mt-2 space-y-2">{lessons.map(lesson=><li key={lesson.id}>
            <Link prefetch={false} className="inline-flex min-h-11 items-center wrap-anywhere py-2 underline" href={lesson.href}>{lesson.title}</Link>
          </li>)}</ul>
        </nav>}
        <div>
          <p className="font-medium">{pick(lang, "Mga huling pagtuturo nito sa iyong lugar", "Recent runs in your area")}</p>
          {deliveries.length ? (
            <ul className="mt-2 flex flex-col divide-y divide-ink/10 rounded-md border border-ink/10 text-sm">
              {deliveries.map((d) => (
                <li key={d.id} className="flex flex-col gap-1 p-3">
                  <span className="font-medium">
                    {new Date(d.recorded_at).toLocaleDateString(lang === "en" ? "en-PH" : "fil-PH")} · {pick(lang, `${d.duration_minutes} minuto`, `${d.duration_minutes} min`)}
                  </span>
                  {d.notes && <span className="whitespace-pre-wrap text-ink/80">{d.notes}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-ink/75">{pick(lang, "Wala pang naitalang pagtuturo ng subchapter na ito. Itala ito sa iyong training session.", "No logged runs of this subchapter yet. Log them from your training session.")}</p>
          )}
        </div>
      </Section>}

      {view === "bhws" && <Section id="guide-bhws" title={pick(lang, "4. Mga BHW sa iyong lugar", "4. BHWs in your area")} open>
        <FacilitatorRoster key={moduleId} monitoring={monitoring} lang={lang} moduleId={moduleId} rows={roster} indicators={rosterIndicators} observations={observations} lessonCount={lessons.length} activities={notes?.activities ?? []} />
        {rosterTruncated && <p className="text-sm text-ink/70">{pick(lang, "Unang 500 BHW lamang ang ipinapakita.", "Showing the first 500 BHWs only.")}</p>}
      </Section>}
      {view === "slides" && <section aria-labelledby="guide-slides" className="rounded-xl border border-ink/15 p-5">
        <h3 id="guide-slides" className="text-lg font-semibold">BHW Slides</h3>
        <p className="mt-1 mb-4 text-sm text-ink/70">{pick(lang, "Pumili ng aralin para makita ang nilalaman at slides na ipinapakita sa BHW.", "Choose a lesson to see the content and slides shown to BHWs.")}</p>
        {slidesContent}
      </section>}
    </section>
  );
}

export function LessonFacilitatorGuide({
  lang,
  notesMarkdown,
  activities = [],
  indicators,
  objectives,
}: {
  lang: Lang;
  notesMarkdown: string | null;
  activities?: FacilitatorActivity[];
  indicators: ObservationIndicator[];
  objectives: string[];
}) {
  const sections = notesMarkdown ? parseFacilitatorNotes(notesMarkdown) : [];
  const groupSections=sections.filter(s=>['opening','steps','expected-answers','practice','support'].includes(s.id));
  return (
    <section aria-labelledby="lesson-guide" className="flex flex-col gap-4">
      <div className="rounded-xl border border-secondary/30 bg-secondary/5 p-5">
        <h2 id="lesson-guide" className="text-xl font-semibold">{pick(lang, "Gabay ng facilitator sa araling ito", "Facilitator guide for this lesson")}</h2>
        <p className="mt-1 text-sm text-ink/70">{pick(lang, "Para lamang sa facilitator at admin. Hindi ito nakikita ng BHW.", "For facilitators and admins only. BHWs never see this.")}</p>
        {objectives.length > 0 && (
          <ul className="mt-3 list-disc pl-5">{objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
        )}
      </div>
      {groupSections.length>0 && <nav aria-labelledby="group-learning-steps-title" className="space-y-3 rounded-xl border border-ink/20 p-4">
        <h3 id="group-learning-steps-title" className="font-semibold">{pick(lang,"Talakayan, pagsasanay at follow-up","Discussion, practice and follow-up")}</h3>
        <p className="text-sm">{pick(lang,
          "Gamitin ang presentasyon ng BHW para sa pangkat, saka huminto para sa talakayan at pagsasanay. Hiwalay ang pakikilahok at online self-check sa pagpapakita ng kakayahan.",
          "Use the BHW presentation with the group, then pause for discussion and practice. Participation and an online self-check are separate from demonstrating competence.")}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">{groupSections.map(section=><li key={section.id}>
          <a className="inline-flex min-h-11 items-center wrap-anywhere py-2 underline" href={`#lesson-guide-${section.id}-content`}>{section.heading}</a>
        </li>)}</ul>
      </nav>}
      <ActivityLibrary activities={activities} lang={lang}/>
      {sections.length ? (
        sections.map((s, i) => (
          <Section key={s.id} id={`lesson-guide-${s.id}`} title={s.heading || pick(lang, "Tala", "Notes")} open={i < 2 || s.id === "steps"}>
            <NotesMarkdown markdown={s.body} />
            {s.id === "observe" && indicators.length > 0 && (
              <ul className="flex flex-col gap-3">
                {indicators.map((ind, j) => <IndicatorCard key={j} index={j} indicator={ind} lang={lang} objective={objectives[ind.objective_index]} />)}
              </ul>
            )}
          </Section>
        ))
      ) : (
        <p className="text-sm text-ink/60">{pick(lang, "Wala pang gabay para sa araling ito.", "No guide authored for this lesson yet.")}</p>
      )}
      {!sections.some((s) => s.id === "observe") && indicators.length > 0 && (
        <Section id="lesson-guide-observe" title={pick(lang, "Ano ang oobserbahan", "What to observe")} open>
          <ul className="flex flex-col gap-3">
            {indicators.map((ind, j) => <IndicatorCard key={j} index={j} indicator={ind} lang={lang} objective={objectives[ind.objective_index]} />)}
          </ul>
        </Section>
      )}
    </section>
  );
}

export function ChapterTestInsights({ lang, items, bhwCount }: { lang: Lang; items: TestItemStat[]; bhwCount: number }) {
  const pct = (p: number | null) => (p === null ? "—" : `${p}%`);
  return (
    <section aria-labelledby="test-insights" className="flex flex-col gap-3 rounded-xl border border-secondary/30 bg-secondary/5 p-5">
      <h2 id="test-insights" className="text-lg font-semibold">{pick(lang, "Saan nahihirapan ang mga BHW sa iyong lugar", "Where BHWs in your area struggle")}</h2>
      <p className="text-sm text-ink/70">
        {pick(lang,
          `Pretest at posttest ng kabanatang ito, mula sa pinakahuling sagot ng ${bhwCount} BHW. Nasa itaas ang pinakamahirap na tanong — unahin ito sa pagbabalik-aral.`,
          `This chapter's pretest and posttest, from the latest answers of ${bhwCount} BHWs. The hardest questions are first — review these first.`)}
      </p>
      {items.length === 0 || bhwCount === 0 ? (
        <p className="text-sm text-ink/60">{pick(lang, "Wala pang sumasagot sa pretest o posttest.", "No pretest or posttest answers yet.")}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {items.map(({ question, pretest, posttest, commonWrongOption }) => {
            const wrong = commonWrongOption === null ? null : question.options[commonWrongOption];
            return (
              <li key={question.id} className="rounded-md border border-ink/10 bg-canvas p-3 text-sm">
                <p className="font-medium">{pick(lang, question.prompt_fil, question.prompt_en)}</p>
                <p className="mt-1 text-ink/80">
                  {pick(lang, "Pretest", "Pretest")}: {pct(pretest.percent)} {pick(lang, "tama", "correct")} ({pretest.correct}/{pretest.answered})
                  {" · "}{pick(lang, "Posttest", "Posttest")}: {pct(posttest.percent)} {pick(lang, "tama", "correct")} ({posttest.correct}/{posttest.answered})
                </p>
                {wrong && (
                  <p className="mt-1 text-ink/70">
                    {pick(lang, "Karaniwang maling sagot: ", "Most common wrong answer: ")}<span className="italic">{pick(lang, wrong.fil, wrong.en)}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
