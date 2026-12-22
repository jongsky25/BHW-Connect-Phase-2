# Chapter 3 assessment review

Single coordinator on `feat/chapter3-assessment-review`, based on c301931a. The release PR records CI and the deployment.

## What is available for review

Open [Chapter 3 assessment review](https://bhw-connect-phase-2.vercel.app/admin/courses/chapter-3-review) from Courses as the active super admin, outside View as or a linked persona. Switch language on the same unit. Expand the answers, reasons and rating levels. Use the lesson numbers to report issues with translation, scope, clinical safety or scoring. The app limits this page to super admins. The source repository is public, so the examples must stay out of any confidential qualifying form.

The package has two bilingual examples per subchapter. The orientation has six lessons and one fictional scoring case per subchapter. Each case references an existing observation indicator. The proposed assessor post-test minimum is 80% (20 of 24). The proposed calibration minimum is 10 of 12 with all six critical decisions correct. These numbers demonstrate a review proposal. No owner, clinical, programme or language approval is recorded.

## Rehearsal and release boundary

The live Chapter 3 course is available with 65 published lessons, zero current questions and no staff exam or orientation requirements. The database study function also limits completion to Chapters 1 and 2. Inserting a bank by itself could affect BHW access without providing a usable assessor path.

The Playwright rehearsal sends the sample package and the 65 real lesson keys to disposable local PostgreSQL. It uses synthetic lesson rows, a transaction-local study function and the existing exam, orientation and qualification functions. The transaction rolls back. It does not exercise an approved production study UI or grant a live credential. The prior compatibility fixture still checks the three-chapter rule. No pilot migration, exam publication, scope change, feature toggle or credential is part of this release. Revert the app merge to remove the review page.

## Before activation

Follow the [Chapter 3 adapter checklist](../chapter-1-assessor-c1af-23-adapter-checklist.md). Review the content, safety cases, proposed thresholds and assessment purpose. Keep independent diagnostic and qualifying forms in controlled storage. Resolve BHW routing and retakes before any shared course bank is loaded. Review the study adapter and chapter manifest, the versioned rubric and overall qualification contract, then rehearse on the final definitions. Require the actual review and release decision before activation. Existing achievements and the three-chapter denominator stay intact.

## Learner routing follow-up

The follow-up on `fix/chapter3-learner-progression` starts at 8f731d02. See the merge PR for the exact release and checks. The [Chapter 3 outline](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/chapter-3) directs a BHW to the first unfinished unit or back to the beginning after the required lessons. Lesson completion and supervised practice remain separate. Existing certificates remain visible. Learner and supervisor progress use required lesson counts even if the generic course status says content completed or failed assessment.

The old course URL returns to the outline before fetching test data. Opening a lesson no longer checks for a Chapter 3 pretest, even if a shared question bank exists. Chapters 1 and 2 keep their pretest and post-test routes. The manual now limits Chapter 1 learning notes and checkpoint links to Chapter 1.

These changes affect app navigation and progress displays only. Database permissions, submission functions, formal decisions, assessment history and publication are unchanged. Keep confidential forms outside the shared bank. Before opening a Chapter 3 exam, review role-specific question delivery, submission, retakes, study access and credential rules with the final approved materials. Revert this app merge to roll back. No pilot data recovery is needed.
