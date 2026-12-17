# UI-R5: Forum redesign

Branch: `claude/epic-volta-lzwtcf`, based on main `1e4aa1b` (after UI-R4, #524).
Scope: `/forum`, `/forum/[id]` and `/forum/new`. Agreed mockup: the "Forum"
row of the "BHW Connect redesign mockup" design canvas.

## What changed

1. List: a large "New thread" button and category filter pills. The selected
   pill is filled, with `aria-current`.
2. Each thread is a card with an initial avatar, title, author, "how long
   ago", a category chip and tags.
3. Thread page: the original post is a highlighted card. Replies are
   chat-style, with avatar, name and time. The reply form is a card.
4. New-thread page: the form is in the same card style.
5. Fixes: category names follow the user's language (they were always
   English). The thread list is capped at the 50 newest, per CLAUDE.md
   "bound every list".
6. No new queries. `InitialAvatar` and `TimeAgo` live in
   `src/components/forum/forum-meta.tsx`.

## Checks

1. `npm run typecheck`, ESLint and `src` unit tests pass: 1,797, including
   the new `src/app/forum/page.test.tsx`.
2. Local-stack E2E passed: forum, notifications, admin-preview (8).
3. Visual check on desktop and phone with real local threads and replies.

Rollback: revert the squash commit.
