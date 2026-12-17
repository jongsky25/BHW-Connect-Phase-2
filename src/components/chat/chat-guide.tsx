"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";
import { ChatHistory } from "@/components/chat/chat-history";
import { NavIcon } from "@/components/nav/nav-icon";
import { PreviewNote } from "@/components/preview/preview-note";
import { usePreview } from "@/components/preview/preview-provider";
import { normalizeText } from "@/lib/chat/normalize";
import { createClient } from "@/lib/supabase/client";

type ChatEntrySummary = {
  id: string;
  question_fil: string;
  question_en: string;
  answer_fil: string;
  answer_en: string;
  score: number;
};

type ClarifierPayload = {
  id: string;
  question_fil: string;
  question_en: string;
  // Deliberately no entry_id: the client sends back the option's index and the
  // server resolves it, so a tampered payload cannot select an arbitrary entry.
  options: { label_fil: string; label_en: string }[];
};

// How the server decided this turn. Present only when the chat_conversation
// flag is on; absent responses render exactly as they did before.
type ChatRoute = "direct" | "red_flag" | "clarify" | "selection" | "context_carry" | "measurement";

// A computed BMI / blood-pressure result. `urgency` is decided server-side:
// "emergency" (raised reading with warning signs) is announced like a red
// flag, "attention" (highest BP category) gets the urgent border only.
type MeasurementPayload = {
  type: "measurement";
  kind: "bmi" | "bp";
  outcome: "result" | "needs_input" | "out_of_scope" | "invalid";
  urgency: "none" | "attention" | "emergency";
  text_fil: string;
  text_en: string;
  related: ChatEntrySummary[];
  // The clinician-approved "what should I tell them" entry for this result,
  // or null (missing input, invalid, emergency, or not published).
  advice: ChatEntrySummary | null;
  route?: ChatRoute;
};

type ChatApiResult =
  | { type: "answer"; answer: ChatEntrySummary; related: ChatEntrySummary[]; route?: ChatRoute }
  | { type: "did_you_mean"; candidates: ChatEntrySummary[]; route?: ChatRoute }
  | { type: "clarify"; clarifier: ClarifierPayload; route?: ChatRoute }
  | MeasurementPayload
  | { type: "no_answer"; route?: ChatRoute };

type ChatApiResponse = ChatApiResult & {
  session_id: string | null;
  message_id: string | null;
  is_first_answer: boolean;
};

type Exchange = {
  key: string;
  question: string;
  status: "loading" | "done" | "error";
  result?: ChatApiResult;
  messageId?: string | null;
  isFirstAnswer?: boolean;
  errorMessage?: string;
  feedback?: "up" | "down" | null;
};

type ChatRequest = { question: string } | { selection: { clarifier_id: string; option_index: number } };

type ChatTranslations = ReturnType<typeof useTranslations>;

function pick(locale: string, fil: string, en: string): string {
  return locale === "en" ? en : fil;
}

// Starter questions on the empty screen. Each is an exact published KB
// question (hhp-ncd module 3 and 1, philhealth-gabay modules 1 and 2), so
// a tap asks something the Chat Guide can answer. Fixed: no query to list them.
const SUGGESTIONS: { fil: string; en: string }[] = [
  { en: "How long should the person rest before I take their blood pressure?", fil: "Gaano katagal dapat magpahinga ang tao bago sukatin ang presyon?" },
  { en: "What is PhilHealth YAKAP?", fil: "Ano ang PhilHealth YAKAP?" },
  { en: "What is PhilPEN and how does it relate to my work as a BHW?", fil: "Ano ang PhilPEN at ano ang kaugnayan nito sa trabaho ko bilang BHW?" },
  { en: "How do I obtain medicine through GAMOT?", fil: "Paano kukuha ng gamot sa PhilHealth GAMOT?" },
];

export function ChatGuide() {
  const t = useTranslations("chat");
  const locale = useLocale();
  const isPreview = usePreview();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const sessionIdRef = useRef<string | null>(null);

  // `label` is what the transcript shows for this turn; `payload` is what the
  // server is asked. They differ for a clarifier selection, where the BHW taps
  // an option and the server resolves it by index rather than re-matching the
  // label text — re-asking could return a different entry than the one tapped.
  async function send(label: string, payload: ChatRequest) {
    if (sending) return;

    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setExchanges((prev) => [...prev, { key, question: label, status: "loading" }]);
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, session_id: sessionIdRef.current }),
      });

      if (!response.ok) {
        const message =
          response.status === 429
            ? t("rateLimitError", { seconds: response.headers.get("Retry-After") ?? "60" })
            : t("genericError");
        setExchanges((prev) =>
          prev.map((exchange) =>
            exchange.key === key ? { ...exchange, status: "error", errorMessage: message } : exchange,
          ),
        );
        return;
      }

      const body = (await response.json()) as ChatApiResponse;
      sessionIdRef.current = body.session_id;

      setExchanges((prev) =>
        prev.map((exchange) =>
          exchange.key === key
            ? {
                ...exchange,
                status: "done",
                result: body,
                messageId: body.message_id,
                isFirstAnswer: body.is_first_answer,
                feedback: null,
              }
            : exchange,
        ),
      );
    } catch {
      setExchanges((prev) =>
        prev.map((exchange) =>
          exchange.key === key ? { ...exchange, status: "error", errorMessage: t("genericError") } : exchange,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  function ask(questionText: string) {
    if (isPreview) return;
    const question = questionText.trim();
    if (!question) return;
    void send(question, { question });
  }

  function selectClarifierOption(clarifierId: string, optionIndex: number, label: string) {
    if (isPreview) return;
    void send(label, { selection: { clarifier_id: clarifierId, option_index: optionIndex } });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input;
    setInput("");
    ask(question);
  }

  async function handleFeedback(exchange: Exchange, vote: "up" | "down") {
    if (isPreview) return;
    if (!exchange.messageId) return;
    setExchanges((prev) =>
      prev.map((item) => (item.key === exchange.key ? { ...item, feedback: vote } : item)),
    );

    const supabase = createClient();
    await supabase.from("chat_messages").update({ feedback: vote }).eq("id", exchange.messageId);
    await supabase.rpc("rpc_track_event", {
      p_event_name: "chat.feedback_given",
      p_properties: { vote },
    });

    // A measurement turn's text holds a patient's numbers; the vote is kept
    // but the text must not be written to the content-gap log.
    if (vote === "down" && exchange.result?.type !== "measurement") {
      await supabase.rpc("rpc_chat_upsert_unmatched", {
        p_text: exchange.question,
        p_normalized_text: normalizeText(exchange.question),
        p_reason: "bad_answer",
      });
    }
  }

  return (
    <div className="mt-3 flex flex-1 flex-col">
      <div className="flex flex-col gap-3 border-b border-ink/10 pb-3">
        <p className="flex items-start gap-2 text-sm text-ink/75">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />
          </svg>
          <span>{t("disclaimer")}</span>
        </p>
        <ChatHistory />
      </div>

      <div role="log" aria-live="polite" aria-relevant="additions" className="flex flex-1 flex-col gap-5 py-5">
        {exchanges.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-on-primary">
              <NavIcon id="chat" className="h-7 w-7" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="text-xl font-bold text-ink">{t("startHeading")}</p>
              <p className="text-ink/80">{t("startHint")}</p>
            </div>
            <Suggestions locale={locale} label={t("suggestionsLabel")} disabled={isPreview || sending} onAsk={ask} />
          </div>
        ) : null}
        {exchanges.map((exchange) => (
          <ExchangeBubbles
            key={exchange.key}
            exchange={exchange}
            locale={locale}
            t={t}
            onSelectQuestion={ask}
            onSelectClarifierOption={selectClarifierOption}
            onFeedback={handleFeedback}
          />
        ))}
      </div>

      {/* Pinned like a messaging app: above the phone tab bar, at the bottom
          of the window on larger screens. */}
      <form onSubmit={handleSubmit} noValidate
        className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] -mx-4 border-t border-ink/10 bg-canvas px-4 py-3 sm:-mx-6 sm:px-6 md:bottom-0">
        <label htmlFor="chat-question" className="sr-only">
          {t("inputLabel")}
        </label>
        <div className="flex gap-2 rounded-2xl border-2 border-ink/15 bg-surface p-1.5 focus-within:border-secondary">
          <input
            id="chat-question"
            name="question"
            type="text"
            autoComplete="off"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t("inputPlaceholder")}
            disabled={isPreview}
            className="min-h-11 min-w-0 flex-1 bg-transparent px-2 text-base text-ink outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim() || isPreview}
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-primary px-3 font-semibold text-on-primary transition-opacity disabled:opacity-60 sm:px-5"
          >
            <span className="sr-only sm:not-sr-only">{sending ? t("sending") : t("send")}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
        {isPreview ? <PreviewNote /> : null}
      </form>
    </div>
  );
}

function Suggestions({ locale, label, disabled, onAsk }: {
  locale: string; label: string; disabled: boolean; onAsk: (question: string) => void;
}) {
  return (
    <ul aria-label={label} className="flex w-full flex-col gap-2 text-left sm:grid sm:grid-cols-2">
      {SUGGESTIONS.map((suggestion) => {
        const question = pick(locale, suggestion.fil, suggestion.en);
        return (
          <li key={suggestion.en}>
            <button type="button" onClick={() => onAsk(question)} disabled={disabled}
              className="h-full min-h-12 w-full rounded-2xl border border-ink/10 bg-surface px-4 py-3 text-left font-medium text-ink hover:border-ink/25 disabled:opacity-60">
              {question}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ExchangeBubbles({
  exchange,
  locale,
  t,
  onSelectQuestion,
  onSelectClarifierOption,
  onFeedback,
}: {
  exchange: Exchange;
  locale: string;
  t: ChatTranslations;
  onSelectQuestion: (question: string) => void;
  onSelectClarifierOption: (clarifierId: string, optionIndex: number, label: string) => void;
  onFeedback: (exchange: Exchange, vote: "up" | "down") => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="ml-auto max-w-[85%] break-words rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-on-primary">
        {exchange.question}
      </div>

      {exchange.status === "loading" ? (
        <div
          className="mr-auto max-w-[85%] rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3 leading-relaxed text-ink/70"
          aria-hidden="true"
        >
          &hellip;
        </div>
      ) : null}

      {exchange.status === "error" ? (
        <p role="alert" className="mr-auto max-w-[85%] text-sm text-danger">
          {exchange.errorMessage}
        </p>
      ) : null}

      {exchange.status === "done" && exchange.result ? (
        <AnswerBubble
          exchange={exchange}
          result={exchange.result}
          locale={locale}
          t={t}
          onSelectQuestion={onSelectQuestion}
          onSelectClarifierOption={onSelectClarifierOption}
          onFeedback={onFeedback}
        />
      ) : null}
    </div>
  );
}

function AnswerBubble({
  exchange,
  result,
  locale,
  t,
  onSelectQuestion,
  onSelectClarifierOption,
  onFeedback,
}: {
  exchange: Exchange;
  result: ChatApiResult;
  locale: string;
  t: ChatTranslations;
  onSelectQuestion: (question: string) => void;
  onSelectClarifierOption: (clarifierId: string, optionIndex: number, label: string) => void;
  onFeedback: (exchange: Exchange, vote: "up" | "down") => void;
}) {
  if (result.type === "no_answer") {
    return (
      <div className="mr-auto max-w-[85%] rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3 leading-relaxed text-ink">
        {t("noAnswerMessage")}
      </div>
    );
  }

  // The system is asking the BHW a question rather than answering one. Options
  // are resolved server-side by index, so this is a selection, not a re-ask.
  if (result.type === "clarify") {
    return (
      <div className="mr-auto flex max-w-[85%] flex-col gap-2 rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3">
        <p className="font-medium text-ink">
          {pick(locale, result.clarifier.question_fil, result.clarifier.question_en)}
        </p>
        <p className="text-sm text-ink/70">{t("clarifyHint")}</p>
        <div className="flex flex-col gap-2">
          {result.clarifier.options.map((option, index) => {
            const label = pick(locale, option.label_fil, option.label_en);
            return (
              <button
                key={`${result.clarifier.id}-${index}`}
                type="button"
                onClick={() => onSelectClarifierOption(result.clarifier.id, index, label)}
                className="min-h-[44px] rounded-2xl border border-secondary/50 bg-surface px-4 py-2 text-left text-sm font-medium text-ink hover:bg-secondary/5"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (result.type === "measurement") {
    const emergency = result.urgency === "emergency";
    const flagged = result.urgency !== "none";
    return (
      <div className="mr-auto flex max-w-[85%] flex-col gap-3">
        {emergency ? (
          <p role="alert" className="font-semibold text-danger">
            {t("urgentHeading")}
          </p>
        ) : null}
        <div
          className={
            flagged
              ? "rounded-2xl rounded-tl-md border-2 border-danger bg-surface px-4 py-3 leading-relaxed text-ink"
              : "rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3 leading-relaxed text-ink"
          }
        >
          {pick(locale, result.text_fil, result.text_en)}
        </div>
        {result.advice ? <MeasurementAdvice advice={result.advice} locale={locale} t={t} /> : null}
        <FeedbackControls exchange={exchange} t={t} onFeedback={onFeedback} />
        {result.related.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-ink/80">{t("relatedHeading")}</p>
            {result.related.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectQuestion(pick(locale, entry.question_fil, entry.question_en))}
                className="min-h-[44px] rounded-2xl border border-secondary/50 bg-surface px-4 py-2 text-left text-sm font-medium text-ink hover:bg-secondary/5"
              >
                {pick(locale, entry.question_fil, entry.question_en)}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  if (result.type === "did_you_mean") {
    return (
      <div className="mr-auto flex max-w-[85%] flex-col gap-2 rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3">
        <p className="font-medium text-ink">{t("didYouMeanHeading")}</p>
        <div className="flex flex-col gap-2">
          {result.candidates.map((candidate) => (
            <button
              key={candidate.id}
              type="button"
              onClick={() => onSelectQuestion(pick(locale, candidate.question_fil, candidate.question_en))}
              className="min-h-[44px] rounded-2xl border border-secondary/50 bg-surface px-4 py-2 text-left text-sm font-medium text-ink hover:bg-secondary/5"
            >
              {pick(locale, candidate.question_fil, candidate.question_en)}
            </button>
          ))}
        </div>
        <FeedbackControls exchange={exchange} t={t} onFeedback={onFeedback} />
      </div>
    );
  }

  const urgent = result.route === "red_flag";

  return (
    <div className="mr-auto flex max-w-[85%] flex-col gap-3">
      {exchange.isFirstAnswer && !urgent ? (
        <div className="rounded-2xl bg-celebration px-4 py-2 text-sm font-medium text-celebration-ink">
          {t("celebrationMessage")}
        </div>
      ) : null}

      {/* An intercepted emergency is announced assertively rather than politely:
          role="alert" so it is read immediately, and a danger-tinted border so
          it does not look like the routine answer that scoring would have given. */}
      {urgent ? (
        <p role="alert" className="font-semibold text-danger">
          {t("urgentHeading")}
        </p>
      ) : null}

      <div
        className={
          urgent
            ? "rounded-2xl rounded-tl-md border-2 border-danger bg-surface px-4 py-3 leading-relaxed text-ink"
            : "rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3 leading-relaxed text-ink"
        }
      >
        {pick(locale, result.answer.answer_fil, result.answer.answer_en)}
      </div>

      <FeedbackControls exchange={exchange} t={t} onFeedback={onFeedback} />

      {result.related.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-ink/80">{t("relatedHeading")}</p>
          {result.related.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectQuestion(pick(locale, entry.question_fil, entry.question_en))}
              className="min-h-[44px] rounded-2xl border border-secondary/50 bg-surface px-4 py-2 text-left text-sm font-medium text-ink hover:bg-secondary/5"
            >
              {pick(locale, entry.question_fil, entry.question_en)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// Shown inline, from the response, so opening it costs no extra request (the
// Chat Guide is rate-limited) and shows exactly the approved entry rather than
// re-scoring a question against the whole KB.
function MeasurementAdvice({
  advice,
  locale,
  t,
}: {
  advice: ChatEntrySummary;
  locale: string;
  t: ChatTranslations;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="min-h-[44px] rounded-2xl border border-ink/20 bg-surface px-4 py-2 text-left text-sm font-medium text-ink hover:bg-ink/5"
      >
        {t("adviceButton")}
      </button>
      {open ? (
        <div role="region" aria-label={t("adviceHeading")} className="rounded-2xl border border-ink/10 bg-surface px-4 py-3 leading-relaxed text-ink">
          <p className="mb-1 text-sm font-semibold text-ink/70">{t("adviceHeading")}</p>
          {pick(locale, advice.answer_fil, advice.answer_en)}
        </div>
      ) : null}
    </div>
  );
}

function FeedbackControls({
  exchange,
  t,
  onFeedback,
}: {
  exchange: Exchange;
  t: ChatTranslations;
  onFeedback: (exchange: Exchange, vote: "up" | "down") => void;
}) {
  if (exchange.feedback) {
    return <p className="text-sm text-ink/70">{t("feedbackThanks")}</p>;
  }

  const pill = "flex min-h-11 items-center justify-center rounded-full border border-ink/20 bg-surface px-4 text-sm font-medium text-ink hover:bg-ink/5";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-ink/75">{t("feedbackPrompt")}</span>
      <button type="button" onClick={() => onFeedback(exchange, "up")} className={pill}>
        {t("feedbackUp")}
      </button>
      <button type="button" onClick={() => onFeedback(exchange, "down")} className={pill}>
        {t("feedbackDown")}
      </button>
    </div>
  );
}
