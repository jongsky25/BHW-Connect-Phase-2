# Chapter 1 review and open pull requests

Reviewed 21 December 2026 against [main at 9bd1dc6a](https://github.com/jongsky25/BHW-Connect-Phase-2/commit/9bd1dc6adf3dba25a93ea376e0b82aff27995b99). The working branch is `work`. This is a local review record.

## Live review still needed

The [Chapter 1 plan](chapter1-pilot-enhancements-2026-11-20.md) requires an owner review before expanding to another chapter. Both protected routes returned HTTP 307 to the pilot sign-in page. No signed-in review session or stable review credentials were available here. No pilot data, settings, permissions or deployments changed.

- **BHW** — Open the [course](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59) with an established review account. Check that a returning learner can find a scenario, read the glossary and manual, and follow the next lesson link. In [My results](https://bhw-connect-phase-2.vercel.app/my-results), open an existing eligible post-test, select “Needs review” and check its explanation and manual link.
- **Assessor** — In the [workspace](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/assessor/workspace), open Guided practice in My preparation. Check the fictional scenario and the monitoring example. Check whether the roster makes outstanding work and follow-up clear. Leave real assessments and progress unchanged.

Record whether both journeys are acceptable or list specific issues with the role, language, screen and observed behavior. Never include personal learner details. No change to the existing pre-test disclosure or retake rules was approved in this review.

## Evidence

- **Implementation** — Chapter 1 changes through [#520](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/520) and the subsequent interface changes through [#526](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/526) are in the reviewed commit.
- **Deployment** — Vercel reported production deployment `dpl_EcjkjaCt2ZK8XAPcfWnwLDQnH5rs` as READY at the exact commit above for the pilot hostname.
- **Publication** — The reference point is the [captured publication baseline](c1-pe-0/publication-baseline.json). No new live database audit or publication took place.
- **Local checks** — Results below use local fixtures and source files. They cannot establish actual account eligibility, participant comprehension, or behavior on a physical phone.

### Local results

All 956 tests passed across 95 files. The 886 training, assessor, course, progress and content checks included shared navigation for Chapters 2 and 3. The remaining 70 covered Chapter 2 and reference content. The 42 Chapter 1 lessons matched the recorded publication hashes and manual mappings.

All ten local Chromium scripts passed.

| Area | Evidence |
| --- | --- |
| Manual and vocabulary | All 42 lesson mappings in both languages, 390 px manual and 320 px reading help, keyboard access, and reopening loaded text offline. |
| Learner assessment and review | Pre-test and post-test, pause and resume, final confirmation, saved result review and manual expansion. The test fixture passed a Next.js prefetch property to a plain link and emitted a React warning. No assessment assertion failed. |
| Connection recovery | Ten slow or interrupted HTTP cases passed with no lost saved answers or positions and no duplicate submission. This does not guarantee recovery of unsaved edits after forced closure. |
| Assessor | Guided practice, simulation instructions, unsaved notes and monitoring in English and Filipino at 320 px with enlarged text. Eight assessor home checks and 28 progress guidance checks passed. |

## Open pull requests

The [18 open PRs](https://github.com/jongsky25/BHW-Connect-Phase-2/pulls) were compared with main by commit ancestry, files and subsequent implementation. None was closed or merged.

| PRs | Finding and recommendation |
| --- | --- |
| [#184](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/184), [#185](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/185), [#187](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/187) | All three Gabay branch tips are ancestors of main. Their implementation is already included. Candidates for closure. |
| [#306](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/306) | The only changed handoff is byte-identical on main. Candidate for closure. |
| [#193](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/193) | [#330](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/330) implements cross-subchapter progression with expanded navigation tests. Retire the earlier draft. |
| [#290](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/290), [#292](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/292), [#295](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/295), [#297](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/297), [#300](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/300) | Historical handoffs for the storyboard, runner, issuance, certification and lifecycle. Implementations followed in [#291](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/291), [#294](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/294), [#296](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/296), [#298](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/298) and [#301](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/301) respectively. Retain the PR history and avoid merging outdated instructions. |
| [#166](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/166), [#182](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/182) | Older assessor and Gabay plans. Exams, orientation and qualifications followed in [#169](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/169), [#186](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/186) and [#188](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/188). Gabay integration and release were recorded in [#194](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/194) and [#195](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/195). Check for unique decisions worth preserving before retiring the plans. |
| [#324](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/324) | The 30-second feature flag cache remains a distinct proposal. Main uses the previous result only when a read fails. Check current database load and acceptable delay for administrator changes before adopting this draft. |
| [#33](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/33), [#42](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/42), [#52](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/52) | Overlapping WHO funding, costing and proposal revisions. Reconcile the intended budget and audience before using any version. |
| [#177](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/177), [#257](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/257) | Distinct course walkthrough and three-slide WHO brief are absent from main. Preserve these materials for editorial review. [#257](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/257) flags the currency of the 1.8 billion figure for confirmation. |
