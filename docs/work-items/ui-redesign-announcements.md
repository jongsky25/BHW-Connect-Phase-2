# UI-R6: Announcements redesign

Branch: `claude/epic-volta-lzwtcf`, based on main `6757cdb` (after UI-R5, #525).
Scope: `/announcements` and the shared `AnnouncementCard` (also used by the
admin console). Agreed mockup: the "Announcements" row of the "BHW Connect
redesign mockup" design canvas.

## What changed

1. Feed posts: an initial avatar, the author (or the place when the author's
   name is not readable to the viewer), the place and "how long ago", then
   the message in larger text, the picture, and an "Open link · site" button.
2. Grouping: Today, This week and Earlier, by the Philippine calendar day
   (`src/lib/announcements/group.ts`). Today's posts carry a "New" tag.
3. The feed is capped at the 50 newest, per CLAUDE.md "bound every list".
4. The admin console keeps the plain date and its actions menu (the card's
   new props are optional).
5. No new queries.

## Checks

1. `npm run typecheck`, ESLint and `src` unit tests pass: 1,801, including the
   new `announcement-card.test.tsx`.
2. Local-stack E2E passed: announcements, notifications (8).
3. Visual check on phone, with three temporary local rows (since deleted).

Rollback: revert the squash commit.
