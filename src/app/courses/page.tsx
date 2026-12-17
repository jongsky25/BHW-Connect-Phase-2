import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import * as Sentry from "@sentry/nextjs";
import { NavIcon } from "@/components/nav/nav-icon";
import { MyTrainingCard } from "@/components/progress/my-training-card";
import { withVisible } from "@/lib/content/visibility";
import { loadManualProgress } from "@/lib/progress/load-manual-progress";
import type { ManualProgress } from "@/lib/progress/manual-progress";
import { createClient } from "@/lib/supabase/server";
import { getRequestAppUser, getRequestAuthUser, getRequestFeatureFlags } from "@/lib/supabase/request";

type CourseRow = {
  id: string;
  title_fil: string;
  title_en: string;
  description_fil: string;
  description_en: string;
};

export default async function CoursesPage() {
  const supabase = await createClient();
  const flags = await getRequestFeatureFlags();

  if (!flags.elearning) {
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

  const t = await getTranslations("courses");
  const tCrumbs = await getTranslations("breadcrumbs");
  const locale = await getLocale();

  const { data: courses } = await withVisible(
    supabase
      .from("courses")
      .select("id, title_fil, title_en, description_fil, description_en")
      .eq("status", "published"),
  )
    .order("created_at", { ascending: false })
    .returns<CourseRow[]>();

  const {data: programs, error: programError} = await supabase.from('training_programs')
    .select('id,content_key,title_fil,title_en').eq('status','published').order('created_at');
  if(programError) throw new Error('Unable to load training catalog');
  const {data: chapters, error: chapterError} = programs?.length ? await supabase.from('training_program_chapters')
    .select('course_id').in('program_id',programs.map(p=>p.id)) : {data:[],error:null};
  if(chapterError) throw new Error('Unable to load training chapters');
  const mapped = new Set((chapters??[]).map(c=>c.course_id));
  const rows = (courses ?? []).filter(c=>!mapped.has(c.id));

  const en = locale === "en";
  const text = (fil: string, eng: string) => (en ? eng : fil);

  // A BHW sees their own progress on each manual, the same card as /home.
  // If it cannot load, the manual still appears as a plain card below.
  let training: ManualProgress[] = [];
  if (appUser.role === "bhw" && programs?.length) {
    try {
      training = await loadManualProgress(supabase, appUser.id);
    } catch (error) {
      Sentry.captureException(error);
    }
  }
  const withProgress = new Set(training.map((p) => p.programId));
  const plainPrograms = (programs ?? []).filter((p) => !withProgress.has(p.id));

  const tools = [
    ...(appUser.role === "bhw" || appUser.role === "assessor"
      ? [{ href: "/my-results", icon: "assessments", tint: "bg-info/10 text-info",
          title: text("Aking mga resulta sa pagsusulit", "My test results"),
          body: text("Tingnan ang iyong mga marka sa pretest at post-test.", "See your pretest and post-test scores."), pilot: false }]
      : []),
    { href: "/plant-aids", icon: "plant", tint: "bg-secondary/10 text-secondary",
      title: text("Mga reference aid sa halaman", "Plant reference aids"),
      body: text("Suriin ang sampung bilingual card, subukan ang practice case, at magbigay ng puna.", "Review ten bilingual cards, try a practice case, and give feedback."), pilot: true },
    { href: "/content-clarifications", icon: "help", tint: "bg-secondary/10 text-secondary",
      title: text("Mga paglilinaw sa aralin", "Content clarifications"),
      body: text("Linawin ang papel ng BHW, pagsusuri ng problema, network/referral at benepisyo. Subukan ang apat na practice case at magkomento.", "Explore BHW roles, problem analysis, networks/referrals and benefits. Try four practice cases and comment."), pilot: true },
  ];

  const cardClass = "flex h-full gap-4 rounded-2xl border border-ink/10 bg-surface p-5 text-ink hover:border-ink/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-2">
        <Breadcrumbs items={[{ label: tCrumbs("home"), href: "/home" }, { label: t("heading") }]} />
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{t("heading")}</h1>
        <p className="max-w-2xl text-ink/80 sm:text-lg">{t("intro")}</p>
      </div>

      {training.map((progress) => (
        <MyTrainingCard key={progress.programId} progress={progress} locale={en ? "en" : "fil"} />
      ))}

      {rows.length === 0 && !programs?.length ? (
        <EmptyState message={t("empty")} />
      ) : plainPrograms.length + rows.length > 0 ? (
        <section aria-labelledby="courses-list-heading" className="flex flex-col gap-3">
          <h2 id="courses-list-heading" className="text-xl font-bold">
            {training.length ? text("Iba pang kurso", "Other courses") : t("heading")}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {plainPrograms.map((program) => (
              <li key={program.id}>
                <Link prefetch={false} href={`/training/${program.id}`} className={cardClass}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-text"><NavIcon id="courses" /></span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-lg font-semibold">{program.content_key === "bhw-reference-manual" ? "BHW Reference Manual" : en ? program.title_en : program.title_fil}</span>
                    <span className="text-sm leading-relaxed text-ink/75">{text("Piliin ang kabanata, subchapter, at maiikling aralin.", "Explore chapters, subchapters and short lessons.")}</span>
                  </span>
                </Link>
              </li>
            ))}
            {rows.map((course) => {
              const description = en ? course.description_en : course.description_fil;
              return (
                <li key={course.id}>
                  <Link prefetch={false} href={`/courses/${course.id}`} className={cardClass}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-text"><NavIcon id="courses" /></span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-lg font-semibold">{en ? course.title_en : course.title_fil}</span>
                      {description ? <span className="text-sm leading-relaxed text-ink/75">{description}</span> : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="courses-tools-heading" className="flex flex-col gap-3">
        <h2 id="courses-tools-heading" className="text-xl font-bold">{text("Pagsasanay at mga kagamitan", "Practice & tools")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {tools.map((tool) => (
            <li key={tool.href}>
              <Link prefetch={false} href={tool.href} className={cardClass}>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tool.tint}`}><NavIcon id={tool.icon} /></span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{tool.title}</span>
                    {/* Lowercase in the DOM: it is part of the link's name ("… pilot"). */}
                    {tool.pilot ? <span className="rounded-full bg-celebration px-2 py-0.5 text-xs font-semibold text-celebration-ink">pilot</span> : null}
                  </span>
                  <span className="text-sm leading-relaxed text-ink/75">{tool.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
