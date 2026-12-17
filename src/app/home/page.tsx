import { readGreetingName } from "@/lib/settings/greeting-name";
import * as Sentry from "@sentry/nextjs";
import { getLocale, getTranslations } from "next-intl/server";
import { DestinationLink } from "@/components/nav/destination-link";
import { NavIcon } from "@/components/nav/nav-icon";
import { redirect } from "next/navigation";
import { OnboardingChecklist } from "@/components/onboarding/onboarding-checklist";
import { MyTrainingCard } from "@/components/progress/my-training-card";
import { AssessorHomeCards } from "@/components/home/assessor-home-cards";
import { loadAssessorProgress, type AssessorStudyProgress } from "@/lib/progress/load-assessor-progress";
import { SignOutButton } from "@/components/sign-out-button";
import { getViewer } from "@/lib/auth/viewer";
import { getNavItems } from "@/lib/nav/nav-items";
import { loadManualProgress } from "@/lib/progress/load-manual-progress";
import type { ManualProgress } from "@/lib/progress/manual-progress";
import { parseOnboardingProgress } from "@/lib/settings/types";
import { getRequestFeatureFlags } from "@/lib/supabase/request";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const viewer = await getViewer();

  if (!viewer.appUser || !viewer.role) {
    redirect("/login");
  }
  const appUser = viewer.appUser;
  const role = viewer.role;

  const t = await getTranslations("authHome");
  const tDest = await getTranslations("destinations");
  const flags = await getRequestFeatureFlags();
  const locale = (await getLocale()) === "en" ? "en" : "fil";
  const navItems = getNavItems({ role, flags });
  const greetingRead = viewer.isPreview ? Promise.resolve(null)
    : createClient().then(readGreetingName).then(result => result.name).catch(() => null);

  // "My training" is a convenience: if progress cannot load, the rest of
  // home still renders and the manual itself remains reachable via Courses.
  let training: ManualProgress[] = [];
  if (flags.elearning && role === "bhw") {
    try {
      training = (await loadManualProgress(await createClient(), appUser.id)).filter((p) =>
        p.chapters.some((ch) => ch.state !== "unavailable"),
      );
    } catch (error) {
      Sentry.captureException(error);
    }
  }

  let assessorTraining: AssessorStudyProgress[] = [];
  let assessorProgressFailed = false;
  if (flags.elearning && role === "assessor" && appUser.role === "assessor" && appUser.status === "active" && !viewer.isPreview) {
    try {
      assessorTraining = await loadAssessorProgress(await createClient(), appUser.id);
    } catch (error) {
      assessorProgressFailed = true;
      Sentry.captureException(error);
    }
  }

  const greeting = await greetingRead;
  // Assessors get two primary destinations instead of the destination grid;
  // every other page stays reachable from the header, More menu and drawer.
  const assessorHome = flags.elearning && role === "assessor";
  const studyCounts = assessorTraining.length ? (() => {
    const done = assessorTraining.reduce((n, p) => n + p.counts.done, 0);
    const total = assessorTraining.reduce((n, p) => n + p.counts.total, 0);
    return { done, total, percent: total ? Math.round(done / total * 100) : 0 };
  })() : null;
  // Straight into the assessor's own study: the first chapter with lessons
  // left, else the first available chapter (finished study stays reviewable).
  const studyChapters = assessorTraining.flatMap(p => p.chapters).filter(c => c.href);
  const studyHref = (studyChapters.find(c => c.counts.done < c.counts.total) ?? studyChapters[0])?.href ?? "/courses";
  const today = new Intl.DateTimeFormat(locale === "en" ? "en-PH" : "fil-PH", {
    weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Manila",
  }).format(new Date());
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-ink/75">{today}</p>
        <h1 className="max-w-full break-words text-3xl font-bold tracking-tight text-ink [overflow-wrap:anywhere] sm:text-4xl">
          {t("heading", { name: greeting || appUser.full_name })}
        </h1>
        <p className="max-w-xl text-base text-ink/80 sm:text-lg">{assessorHome
          ? (locale === "en" ? "Welcome to the BHW Connect Assessor Portal." : "Maligayang pagdating sa Assessor Portal ng BHW Connect.")
          : t("body")}</p>
      </div>

      {role === "bhw" && !appUser.onboarding_completed_at ? (
        <OnboardingChecklist progress={parseOnboardingProgress(appUser.onboarding_progress)} />
      ) : null}

      {training.map((progress) => (
        <MyTrainingCard key={progress.programId} progress={progress} locale={locale} />
      ))}
      {assessorHome ? <AssessorHomeCards locale={locale} progress={studyCounts} progressFailed={assessorProgressFailed} studyHref={studyHref} /> :
      <nav aria-labelledby="home-destinations-heading" className="flex w-full flex-col gap-2">
        <h2 id="home-destinations-heading" className="text-xl font-bold">{tDest("heading")}</h2>
        <p className="text-ink/80">{tDest("intro")}</p>
        <ul className="mt-2 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {navItems.map((item) => <li key={item.id} className="min-w-0">
            <DestinationLink href={item.href} label={t(item.labelKey)} description={tDest(item.id)} idPrefix={`home-nav-${item.id}`}
              icon={<span className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${
                item.variant === "primary" ? "bg-on-primary/15 text-on-primary" : "bg-primary/10 text-primary-text"
              }`}><NavIcon id={item.id} /></span>}
              className={`block h-full min-h-11 break-words rounded-2xl p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                item.variant === "primary" ? "bg-primary text-on-primary shadow-sm hover:opacity-95" : "border border-ink/10 bg-surface text-ink hover:border-ink/25"
              }`} />
          </li>)}
        </ul>
      </nav>}
      <div><SignOutButton /></div>
    </div>
  );
}
