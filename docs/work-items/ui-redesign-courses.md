# UI-R2: Courses page redesign

Branch: `claude/epic-volta-lzwtcf`, based on main `88b7b67` (after UI-R1, #521).
Scope: `/courses` only. Agreed mockup: the "Courses" row of the "BHW Connect
redesign mockup" design canvas.

## What changed

1. A BHW sees each published manual as the same "My training" card as
   `/home`: progress, Continue and chapters. If progress cannot load, the
   manual falls back to a plain card.
2. Other roles see the manual as a plain card, and standalone courses appear
   as cards under "Other courses".
3. My test results and the two pilots are grouped under "Practice & tools".
   The pilot links keep "pilot" in their accessible names, which the E2E
   specs use.
4. Cost: for BHWs, one `loadManualProgress` call per visit, the same reads as
   `/home`. Nothing new for other roles.

## Checks

1. New `src/app/courses/page.test.tsx` (BHW, non-BHW, progress failure).
2. `tsc`, ESLint and the production build pass.
3. Local-stack E2E passed: plant-aids, personal-test-results,
   content-clarifications, elearning.
4. Visual check on desktop and phone. The local database has no training
   manual, so the progress card was checked on `/home` in UI-R1.

Rollback: revert the squash commit.
