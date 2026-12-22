"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LessonModule, type LessonPosition } from "@/components/elearning/lesson-module";
import { LessonSlides } from "@/components/elearning/lesson-slides";
import { TestForm, TestScores } from "@/components/elearning/pre-post-test";
import { PreviewNote } from "@/components/preview/preview-note";
import { usePreview } from "@/components/preview/preview-provider";
import { mapElearningRpcError } from "@/lib/elearning/error-messages";
import type {
  CourseModule,
  CourseModuleAudio,
  CourseModuleVisual,
  CourseProgressStatus,
  CourseTestAttempt,
  CourseTestQuestion,
  LessonDensity,
  ModuleProgress,
  QuizQuestion,
  QuizReviewItem,
} from "@/lib/elearning/types";
import { createClient } from "@/lib/supabase/client";
import { ReferenceLessons, type ReferenceData } from './reference-lessons';

type Props = {
  reference?: ReferenceData;
  chapter2?: boolean;
  assessmentOnly?: boolean;
  courseId: string;
  assessmentKind: "standard" | "gabay_roleplay";
  openingDiagnostic: Array<{ id: string; prompt_fil: string; prompt_en: string; answer_fil: string; answer_en: string }>;
  failedObservation: { scenario_id: string | null; notes: string; practice_advice: string | null } | null;
  quizMaxAttempts: number;
  modules: CourseModule[];
  questions: QuizQuestion[];
  quizReview: QuizReviewItem[];
  visuals: CourseModuleVisual[];
  audios: CourseModuleAudio[];
  testQuestions: CourseTestQuestion[];
  testAttempts: CourseTestAttempt[];
  density: LessonDensity;
  sessionId: string | null;
  progressStatus: CourseProgressStatus | null;
  moduleProgress: ModuleProgress[];
  certificateCode: string | null;
  locale: string;
};

export function CourseDetail({
  reference, assessmentOnly=false, chapter2=false,
  courseId,
  assessmentKind,
  openingDiagnostic,
  failedObservation,
  quizMaxAttempts,
  modules,
  questions,
  quizReview,
  visuals,
  audios,
  testQuestions,
  testAttempts: initialTestAttempts,
  density,
  sessionId,
  progressStatus,
  moduleProgress,
  certificateCode,
  locale,
}: Props) {
  const t = useTranslations("courses");
  const tt = useTranslations("training");
  const router = useRouter();
  const isPreview = usePreview();
  const [pendingModuleId, setPendingModuleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryPending, setRetryPending] = useState(false);

  async function requestRetry() {
    if (isPreview) return;
    setError(null);
    setRetryPending(true);
    try {
      const { error: rpcError } = await createClient().rpc("rpc_gabay_assessment_retry", { p_course_id: courseId });
      if (rpcError) setError(t(mapElearningRpcError(rpcError.message)));
      else router.refresh();
    } finally { setRetryPending(false); }
  }
  // INC-26: Basahin/Islide is a per-module toggle, not a page-level one —
  // each module.map() row owns its own view and reading position, keyed by
  // module id, so switching one module's renderer never touches another's.
  const [moduleView, setModuleView] = useState<Record<string, "read" | "slides">>(
    {},
  );
  const [modulePosition, setModulePosition] = useState<
    Record<string, LessonPosition>
  >({});
  const [quizResult, setQuizResult] = useState<
    Record<string, { passed: boolean; score: number; attemptsLeft: number }>
  >({});
  const [testAttempts, setTestAttempts] = useState<
    Array<Pick<CourseTestAttempt, "phase" | "score_percent">>
  >(
    initialTestAttempts.map(({ phase, score_percent }) => ({
      phase,
      score_percent,
    })),
  );

  function handleTestSubmitted(attempt: {
    phase: "pretest" | "posttest";
    score_percent: number;
  }) {
    setTestAttempts((prev) => [
      ...prev.filter((a) => a.phase !== attempt.phase),
      attempt,
    ]);
  }

  const pretestAttempt =
    testAttempts.find((a) => a.phase === "pretest") ?? null;
  const posttestAttempt =
    testAttempts.find((a) => a.phase === "posttest") ?? null;
  const hasTestBank = testQuestions.length > 0;
  const priorAchievement = reference && ['certified','content_completed','failed_assessment'].includes(progressStatus ?? '');
  const pretestRequired = hasTestBank && !pretestAttempt && !priorAchievement;

  function progressFor(moduleId: string) {
    return moduleProgress.find((p) => p.module_id === moduleId) ?? null;
  }

  function setModuleViewFor(moduleId: string, view: "read" | "slides") {
    setModuleView((prev) => ({ ...prev, [moduleId]: view }));
  }

  function setModulePositionFor(moduleId: string, position: LessonPosition) {
    setModulePosition((prev) => ({ ...prev, [moduleId]: position }));
  }

  async function handleModuleComplete(moduleId: string) {
    if (isPreview) return;
    setError(null);
    setPendingModuleId(moduleId);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc(
        "rpc_course_module_complete",
        {
          p_course_id: courseId,
          p_module_id: moduleId,
        },
      );

      if (rpcError) {
        setError(t(mapElearningRpcError(rpcError.message)));
        return;
      }

      router.refresh();
    } finally {
      setPendingModuleId(null);
    }
  }

  if (progressStatus === "certified" && !reference) {
    return (
      <div className="rounded-md border border-success/40 bg-success/5 p-4">
        <p className="font-medium text-success">{t("status.certified")}</p>
        {certificateCode ? (
          <div className="mt-2 flex flex-wrap gap-4">
            <Link prefetch={false}
              href={`/certificates/${certificateCode}`}
              className="text-sm font-medium text-secondary underline"
            >
              {t("viewCertificateAction")}
            </Link>
            <a
              href={`/api/certificates/${certificateCode}/pdf`}
              className="text-sm font-medium text-secondary underline"
            >
              {t("downloadPdfAction")}
            </a>
          </div>
        ) : null}
      </div>
    );
  }

  if (progressStatus === "failed_assessment" && !reference && assessmentKind !== "gabay_roleplay") {
    return (
      <div className="rounded-md border border-danger/40 bg-danger/5 p-4">
        <p className="font-medium text-danger">
          {t("status.failed_assessment")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {isPreview ? <PreviewNote /> : null}
      {progressStatus === "failed_assessment" && assessmentKind === "gabay_roleplay" ? (
        <div className="rounded-md border border-danger/40 bg-danger/5 p-4 text-sm text-ink">
          <p className="font-medium text-danger">{t("status.failed_assessment")}</p>
          {failedObservation?.practice_advice ? <p className="mt-2">{t("roleplayAdvice")}: {failedObservation.practice_advice}</p> : null}
          <p className="mt-2">{t("roleplayRetryInfo")}</p>
          <button type="button" disabled={retryPending || isPreview} onClick={requestRetry}
            className="mt-3 rounded-md bg-primary px-4 py-2 font-medium text-on-primary disabled:opacity-60">
            {t("roleplayRetryAction")}
          </button>
        </div>
      ) : null}
      {reference && <p>{locale==='en'?`Chapter ${chapter2?'II':'I'} assessment and certificate`:`Pagtatasa at sertipiko ng Kabanata ${chapter2?'II':'I'}`}: {progressStatus ? t(`status.${progressStatus}`) : '—'}
        {certificateCode && <Link prefetch={false} className="ml-2 underline" href={`/certificates/${certificateCode}`}>{t('viewCertificateAction')}</Link>}
      </p>}
      {progressStatus === "content_completed" ? (
        <div className="rounded-md border border-info/40 bg-info/5 p-4">
          <p className="font-medium text-info">
            {t("status.content_completed")}
          </p>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      {openingDiagnostic.length > 0 && progressStatus !== "certified" ? (
        <section className="rounded-md border border-ink/10 p-4">
          <h2 className="font-semibold text-ink">{t("diagnosticHeading")}</h2>
          <p className="mt-1 text-sm text-ink/70">{t("diagnosticHelp")}</p>
          <div className="mt-3 space-y-2">{openingDiagnostic.map((item) => (
            <details key={item.id} className="rounded-md border border-ink/10 p-3 text-sm">
              <summary className="cursor-pointer font-medium">{locale === "en" ? item.prompt_en : item.prompt_fil}</summary>
              <p className="mt-2">{locale === "en" ? item.answer_en : item.answer_fil}</p>
            </details>
          ))}</div>
        </section>
      ) : null}

      {quizReview.length > 0 ? <section className="rounded-md border border-ink/10 p-4">
        <h2 className="font-semibold text-ink">{t("quizReviewHeading")}</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm">{quizReview.map((item) => <li key={item.id}>
          <p>{locale === "en" ? item.prompt_en : item.prompt_fil}</p>
          <p className="font-medium">{t("quizReviewAnswer")}: {locale === "en" ? item.options[item.correct_option_index]?.en : item.options[item.correct_option_index]?.fil}</p>
          <p className="text-ink/70">{locale === "en" ? item.rationale_en : item.rationale_fil}</p>
        </li>)}</ol>
      </section> : null}

      {hasTestBank ? (
        <TestScores
          pretestAttempt={pretestAttempt}
          posttestAttempt={posttestAttempt}
        />
      ) : null}

      {chapter2 && posttestAttempt && <Link prefetch={false} href="/my-results" className="inline-block min-h-11 py-3 underline">{locale==='en'?'Review my results':'Balikan ang aking mga resulta'}</Link>}
      {pretestRequired ? (
        <TestForm chapter2={chapter2}
          courseId={courseId}
          phase="pretest"
          sessionId={sessionId}
          questions={testQuestions}
          locale={locale}
          onSubmitted={handleTestSubmitted}
        />
      ) : (
        <>
          {reference && !assessmentOnly && <ReferenceLessons {...reference} modules={modules} locale={locale}
            onResume={async value=>{
              const {error}=await createClient().rpc('rpc_course_lesson_resume',{
                p_lesson_id:value.lesson_id,p_revision_id:value.revision_id,p_modality:value.modality,
                p_language:value.language,p_position_key:value.position_key,p_concept_id:value.concept_id,
              }); if(error)throw error;
            }}
            onComplete={async lesson=>{
              const {error}=await createClient().rpc('rpc_course_lesson_complete',{p_lesson_id:lesson.id,p_revision_id:lesson.revision.id});
              if(error)throw error; router.refresh();
            }}
          />}
          {(!reference && !assessmentOnly ? modules : []).map((module) => {
            if(reference?.lessons.some(l=>l.module_id===module.id))return null;
            const title = locale === "en" ? module.title_en : module.title_fil;
            const mProgress = progressFor(module.id);
            const isDone = mProgress?.completed_at != null;

            return (
              <div
                key={module.id}
                className="flex flex-col gap-3 rounded-md border border-ink/10 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-medium text-ink">{title}</h2>

                  {module.type === "text" && module.lesson ? (
                    <div className="inline-flex overflow-hidden rounded-full border border-ink/15 text-sm">
                      {(["read", "slides"] as const).map((view) => (
                        <button
                          key={view}
                          type="button"
                          aria-pressed={(moduleView[module.id] ?? "read") === view}
                          onClick={() => setModuleViewFor(module.id, view)}
                          className={`px-3 py-1 font-medium ${
                            (moduleView[module.id] ?? "read") === view
                              ? "bg-primary text-on-primary"
                              : "bg-transparent text-ink hover:bg-ink/5"
                          }`}
                        >
                          {view === "read" ? tt("readModeLabel") : tt("slideModeLabel")}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                {module.type === "text" && module.lesson ? (
                  (moduleView[module.id] ?? "read") === "slides" ? (
                    <LessonSlides
                      module={module}
                      visuals={visuals.filter((v) => v.module_id === module.id)}
                      audios={audios.filter((a) => a.module_id === module.id)}
                      density={density}
                      locale={locale}
                      isDone={isDone}
                      pending={pendingModuleId === module.id}
                      onComplete={() => handleModuleComplete(module.id)}
                      completedLabel={t("completedLabel")}
                      markCompleteLabel={t("markCompleteAction")}
                      initialPosition={modulePosition[module.id]}
                      onPositionChange={(position) =>
                        setModulePositionFor(module.id, position)
                      }
                    />
                  ) : (
                    <LessonModule
                      module={module}
                      visuals={visuals.filter((v) => v.module_id === module.id)}
                      audios={audios.filter((a) => a.module_id === module.id)}
                      density={density}
                      locale={locale}
                      isDone={isDone}
                      pending={pendingModuleId === module.id}
                      onComplete={() => handleModuleComplete(module.id)}
                      completedLabel={t("completedLabel")}
                      markCompleteLabel={t("markCompleteAction")}
                      initialPosition={modulePosition[module.id]}
                      onPositionChange={(position) =>
                        setModulePositionFor(module.id, position)
                      }
                    />
                  )
                ) : (
                  <>
                    {module.type === "text" ? (
                      <p className="whitespace-pre-wrap text-sm text-ink/80">
                        {locale === "en" ? module.body_en : module.body_fil}
                      </p>
                    ) : null}

                    {module.type === "video" && module.video_url ? (
                      <a
                        href={module.video_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-secondary underline"
                      >
                        {module.video_url}
                      </a>
                    ) : null}

                    {module.type === "text" || module.type === "video" ? (
                      isDone ? (
                        <span className="self-start rounded-md bg-success/10 px-3 py-1 text-xs font-medium text-ink">
                          {t("completedLabel")}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={pendingModuleId === module.id || isPreview}
                          onClick={() => handleModuleComplete(module.id)}
                          className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-60"
                        >
                          {t("markCompleteAction")}
                        </button>
                      )
                    ) : null}
                  </>
                )}

                {module.type === "quiz" ? (
                  <QuizForm
                    courseId={courseId}
                    moduleId={module.id}
                    questions={questions.filter(
                      (q) => q.module_id === module.id,
                    )}
                    locale={locale}
                    isDone={isDone}
                    attemptsUsed={mProgress?.quiz_attempts ?? 0}
                    maxAttempts={quizMaxAttempts}
                    lastScore={mProgress?.quiz_score ?? null}
                    result={quizResult[module.id]}
                    onResult={(result) =>
                      setQuizResult((prev) => ({
                        ...prev,
                        [module.id]: result,
                      }))
                    }
                    onSubmitted={() => router.refresh()}
                  />
                ) : null}
              </div>
            );
          })}

          {hasTestBank && pretestAttempt && !posttestAttempt && !["certified","failed_assessment"].includes(progressStatus??"") ? (
            progressStatus === "content_completed" ? (
              <TestForm chapter2={chapter2}
                courseId={courseId}
                phase="posttest"
                sessionId={sessionId}
                questions={testQuestions}
                locale={locale}
                onSubmitted={handleTestSubmitted}
              />
            ) : (
              <p className="text-sm text-ink/70">
                {tt("posttestLockedMessage")}
              </p>
            )
          ) : null}
        </>
      )}
    </div>
  );
}

type QuizFormProps = {
  courseId: string;
  moduleId: string;
  questions: QuizQuestion[];
  locale: string;
  isDone: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  lastScore: number | null;
  result: { passed: boolean; score: number; attemptsLeft: number } | undefined;
  onResult: (result: {
    passed: boolean;
    score: number;
    attemptsLeft: number;
  }) => void;
  onSubmitted: () => void;
};

function QuizForm({
  courseId,
  moduleId,
  questions,
  locale,
  isDone,
  attemptsUsed,
  maxAttempts,
  lastScore,
  result,
  onResult,
  onSubmitted,
}: QuizFormProps) {
  const t = useTranslations("courses");
  const isPreview = usePreview();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attemptsLeft = result?.attemptsLeft ?? maxAttempts - attemptsUsed;
  const noAttemptsLeft = attemptsLeft <= 0;

  if (isDone) {
    return (
      <span className="self-start rounded-md bg-success/10 px-3 py-1 text-xs font-medium text-ink">
        {t("completedLabel")} {lastScore != null ? `(${lastScore}%)` : ""}
      </span>
    );
  }

  if (noAttemptsLeft) {
    return (
      <p className="text-sm text-danger">{t("noAttemptsRemainingMessage")}</p>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPreview) return;
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const payload = questions.map((q) => ({
        question_id: q.id,
        selected_option_index: answers[q.id] ?? -1,
      }));

      const { data, error: rpcError } = await supabase.rpc(
        "rpc_course_quiz_submit",
        {
          p_course_id: courseId,
          p_module_id: moduleId,
          p_answers: payload,
        },
      );

      if (rpcError) {
        setError(t(mapElearningRpcError(rpcError.message)));
        return;
      }

      const row = (
        data as Array<{
          passed: boolean;
          score_percent: number;
          attempts_used: number;
          max_attempts: number;
        }> | null
      )?.[0];
      if (!row) {
        setError(t("genericError"));
        return;
      }

      onResult({
        passed: row.passed,
        score: row.score_percent,
        attemptsLeft: row.max_attempts - row.attempts_used,
      });
      onSubmitted();
    } catch {
      setError(t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {result ? (
        <p
          className={
            result.passed ? "text-sm text-success" : "text-sm text-danger"
          }
        >
          {t(result.passed ? "quizPassedMessage" : "quizFailedMessage", {
            score: result.score,
          })}
          {!result.passed && result.attemptsLeft > 0
            ? ` ${t("attemptsRemainingMessage", { remaining: result.attemptsLeft })}`
            : ""}
        </p>
      ) : null}

      {questions.map((question) => {
        const prompt =
          locale === "en" ? question.prompt_en : question.prompt_fil;
        return (
          <fieldset key={question.id} disabled={isPreview} className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-ink">{prompt}</legend>
            <div className="flex flex-col gap-1">
              {question.options.map((option, index) => (
                <label
                  key={index}
                  className="flex min-h-[44px] items-center gap-2 text-sm text-ink"
                >
                  <input
                    type="radio"
                    name={`quiz-${question.id}`}
                    required
                    checked={answers[question.id] === index}
                    onChange={() =>
                      setAnswers((prev) => ({ ...prev, [question.id]: index }))
                    }
                  />
                  {locale === "en" ? option.en : option.fil}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading || isPreview}
        className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:opacity-60"
      >
        {loading ? t("quizSubmitting") : t("quizSubmitAction")}
      </button>
      {isPreview ? <PreviewNote /> : null}
    </form>
  );
}
