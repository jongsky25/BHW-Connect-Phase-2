# UI-R4: Chat Guide redesign

Branch: `claude/epic-volta-lzwtcf`, based on main `de05f51` (after UI-R3, #523).
Scope: `/chat` presentation only. Answer selection, clarifiers, measurements
and red-flag routing are unchanged. Agreed mockup: the "Chat Guide" row of
the "BHW Connect redesign mockup" design canvas.

## What changed

1. Compact header: an icon title, one-line disclaimer, and chat history as a
   pill button with the KB link beside it. The intro line is hidden on phones.
2. Start screen: a welcome plus four suggested questions, each an exact
   published KB question (HHP+ M3 and M1, PhilHealth YAKAP and GAMOT). The
   list is fixed in code, so there is no query.
3. Messaging layout: rounded bubbles and related or option buttons as chips.
   Urgent answers keep the danger border and `role="alert"`.
4. The question box is pinned: sticky above the phone tab bar, at the bottom
   on desktop. On phones the send button shows only an icon; its accessible
   name is unchanged.
5. Feedback buttons use words, not emoji. Their names are unchanged.
6. On `/chat` the floating page-comment button sits above the pinned box.

## Checks

1. `src` unit tests: 1,793 passed, including the new `chat-guide.test.tsx`.
2. `tsc`, ESLint and the production build pass.
3. Local-stack E2E passed: chat-guide-ui, chat-guide-a11y, chat-conversation,
   chat-history, chat-guide, a11y-font-scale.
4. `scripts/chat-history-browser.mjs` (the chat-history-mobile spec) passed
   8 of 8 when given the sandbox's pre-installed Chromium.
5. Visual check on desktop and phone with a real KB answer.

Rollback: revert the squash commit.
