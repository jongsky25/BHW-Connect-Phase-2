import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import fil from "../../../messages/fil.json";
import { ChatGuide } from "./chat-guide";

vi.mock("@/components/preview/preview-provider", () => ({ usePreview: () => false }));
vi.mock("@/components/chat/chat-history", () => ({ ChatHistory: () => null }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({ update: () => ({ eq: async () => ({}) }) }),
    rpc: async () => ({}),
  }),
}));

const answer = {
  type: "answer",
  route: "direct",
  session_id: "s1",
  message_id: "m1",
  is_first_answer: false,
  answer: { id: "e1", question_fil: "Q", question_en: "Q", answer_fil: "Sagot", answer_en: "Five minutes of rest.", score: 1 },
  related: [],
};

function show(locale: "en" | "fil") {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : fil}>
      <ChatGuide />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => answer }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ChatGuide", () => {
  it("offers suggested questions in the user's language and asks one when tapped", async () => {
    show("fil");
    const list = screen.getByRole("list", { name: fil.chat.suggestionsLabel });
    const suggestion = screen.getByRole("button", { name: "Ano ang PhilHealth YAKAP?" });
    expect(list).toContainElement(suggestion);
    fireEvent.click(suggestion);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    const [, options] = vi.mocked(fetch).mock.calls[0];
    expect(JSON.parse(String(options?.body))).toMatchObject({ question: "Ano ang PhilHealth YAKAP?" });
  });

  it("keeps the input's label and the send button's name, and labels feedback in words", async () => {
    show("en");
    fireEvent.change(screen.getByLabelText(en.chat.inputLabel), { target: { value: "How long should they rest?" } });
    fireEvent.click(screen.getByRole("button", { name: en.chat.send, exact: true }));
    expect(await screen.findByText("Five minutes of rest.")).toBeInTheDocument();
    // The start screen gives way to the conversation.
    expect(screen.queryByRole("list", { name: en.chat.suggestionsLabel })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.chat.feedbackUp, exact: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.chat.feedbackDown, exact: true })).toBeInTheDocument();
  });
});
