# UI-R3: Knowledge Base redesign

Branch: `claude/epic-volta-lzwtcf`, based on main `c7ab24f` (after UI-R2, #522).
Scope: `/kb` and `/kb/[slug]`. Agreed mockup: the "Knowledge Base" row of the
"BHW Connect redesign mockup" design canvas.

## What changed

1. KB home: an "Ask the Chat Guide" card at the top. Each collection is a
   section with its own colour bar and a topic count. Topics are cards with
   their module number. Link names and descriptions are unchanged.
2. Topic page: a coloured collection chip, a larger title and a question
   count. Questions are styled `<details>` cards with the same `entry-…` ids
   and larger answer text. A "Still unsure? Ask the Chat Guide" card and a
   link back to all topics sit beside the questions on desktop (sticky) and
   below them on phone.
3. Collection colours live in `src/components/kb/collection-style.ts`. Text
   stays ink or coloured-on-surface, never coloured-on-tint, for contrast.
4. No new queries.

## Checks

1. `src` unit tests: 1,791 passed, including a new Chat Guide and back-link
   test.
2. `tsc`, ESLint and the production build pass.
3. Local-stack E2E: 24 passed across navigation-destinations, a11y-font-scale,
   admin-preview, dashboard, kb-authoring, kb-bulk-assign, onboarding,
   ops-hardening and shell.
4. Visual check on desktop and phone with the HHP and PhilHealth collections
   loaded locally.

Rollback: revert the squash commit.
