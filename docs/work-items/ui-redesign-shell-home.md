# UI-R1: Shell, home and landing redesign

Owner/session: single session, no parallel batch.
Branch: `claude/epic-volta-lzwtcf`, based on main `e04e319`.
Scope: visual redesign of the app shell (header, footer, page-comment button,
new phone tab bar), the signed-in `/home` and the public `/` landing page.
Agreed mockup: the "BHW Connect redesign mockup" design canvas (warm and
friendly, desktop and phone).
Dependencies: none. No migration, content load or flag change.

## What changed

1. A `--color-surface` token for cards, header and footer, checked by
   `tokens-contrast.test.ts`. Dark-mode warning and info were brightened
   slightly so they still pass on the new surface.
2. Header nav: pill links with a tinted active state.
3. Phone tab bar below `md` for signed-in users: Home, Courses, Chat, Library
   and More (opens the existing drawer). The body reserves space for it.
4. Page comments: one compact button. On phones it shows only its icon, above
   the tab bar. "My feedback" moved to the footer.
5. `/home`: date and greeting, a wider "My training" card with chapters beside
   it, and destination cards with icons. No new queries.
6. `/`: new landing page (hero, login button, three benefits) in Filipino and
   English. Middleware now sends a signed-in user from `/` to `/home`.

## Checks

1. Unit tests: 1,129 passed (components, app, styles, middleware), including
   new tab bar and root-redirect tests.
2. `tsc` and ESLint clean; production build passes.
3. Local-stack E2E: shell, mobile header, navigation destinations, header
   themes, font scale, auth, preferred greeting and onboarding all passed.
4. Visual check on desktop and phone, light and dark.

Rollback: revert the squash commit; nothing else to undo.
