# Chapter 3 assessment review

Single coordinator on `feat/chapter3-assessment-review`, based on c301931a. The release PR records CI and the deployment.

## What is available for review

Open [Chapter 3 assessment review](https://bhw-connect-phase-2.vercel.app/admin/courses/chapter-3-review) from Courses as the active super admin, outside View as or a linked persona. Switch language on the same unit. Expand the answers, reasons and rating levels. Use the lesson numbers to report issues with translation, scope, clinical safety or scoring. The app limits this page to super admins. The source repository is public, so the examples must stay out of any confidential qualifying form.

The package has two bilingual examples per subchapter. The orientation has six lessons and one fictional scoring case per subchapter. Each case references an existing observation indicator. The proposed assessor post-test minimum is 80% (20 of 24). The proposed calibration minimum is 10 of 12 with all six critical decisions correct. These numbers demonstrate a review proposal. The project approval for the v2 review package is recorded below. The examples on this page remain public practice material.

## Rehearsal and release boundary

The live Chapter 3 course is available with 65 published lessons, zero current questions and no staff exam or orientation requirements. The database study function also limits completion to Chapters 1 and 2. Inserting a bank by itself could affect BHW access without providing a usable assessor path.

The Playwright rehearsal sends the sample package and the 65 real lesson keys to disposable local PostgreSQL. It uses synthetic lesson rows, a transaction-local study function and the existing exam, orientation and qualification functions. The transaction rolls back. It does not exercise an approved production study UI or grant a live credential. The prior compatibility fixture still checks the three-chapter rule. No pilot migration, exam publication, scope change, feature toggle or credential is part of this release. Revert the app merge to remove the review page.

## Before activation

Follow the [Chapter 3 adapter checklist](../chapter-1-assessor-c1af-23-adapter-checklist.md). Review the content, safety cases, proposed thresholds and assessment purpose. Keep independent diagnostic and qualifying forms in controlled storage. Resolve BHW routing and retakes before any shared course bank is loaded. Review the study adapter and chapter manifest, the versioned rubric and overall qualification contract, then rehearse on the final definitions. Require the actual review and release decision before activation. Existing achievements and the three-chapter denominator stay intact.

## Learner routing follow-up

The follow-up on `fix/chapter3-learner-progression` starts at 8f731d02. See the merge PR for the exact release and checks. The [Chapter 3 outline](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/chapter-3) directs a BHW to the first unfinished unit or back to the beginning after the required lessons. Lesson completion and supervised practice remain separate. Existing certificates remain visible. Learner and supervisor progress use required lesson counts even if the generic course status says content completed or failed assessment.

The old course URL returns to the outline before fetching test data. Opening a lesson no longer checks for a Chapter 3 pretest, even if a shared question bank exists. Chapters 1 and 2 keep their pretest and post-test routes. The manual now limits Chapter 1 learning notes and checkpoint links to Chapter 1.

These changes affect app navigation and progress displays only. Database permissions, submission functions, formal decisions, assessment history and publication are unchanged. Keep confidential forms outside the shared bank. Before opening a Chapter 3 exam, review role-specific question delivery, submission, retakes, study access and credential rules with the final approved materials. Revert this app merge to roll back. No pilot data recovery is needed.

## Reviewing the middle rating

The follow-up on `feat/chapter3-rating-examples` starts at 88c1f9e0. The merge PR records checks and deployment. The 65 original indicators share a single description of “Needs practice”. Each lesson now has its own bilingual illustration under that description, also visible when comparing the case’s three levels. The examples show how prompting can affect follow-up after the main task. A missed critical step or insufficient evidence requires separate treatment under the draft guidance.

Open [lesson 3.10.2 in both languages](https://bhw-connect-phase-2.vercel.app/admin/courses/chapter-3-review?unit=10&lang=en&compare=1#c3-review-1-u10-en-both-lesson-3-10-2) as an active super admin and expand the pulse criterion. Check whether the reminder fits the observed task. Leave feedback on that lesson if needed. Avoid personal data and private assessment material.

No underlying criterion, assessment key, threshold, grant, route access or learner content changes. No migration or pilot load. Reverting the app merge removes these examples and retains existing feedback.

## Bilingual comparison and coverage

The follow-up on `feat/chapter3-review-comparison` starts at a3d7dd04. The merge PR records release checks and deployment. Open [both languages for unit 3.10](https://bhw-connect-phase-2.vercel.app/admin/courses/chapter-3-review?unit=10&lang=en&compare=1) as an active super admin. Check the wording and rationale together, jump to a critical case, or open the lesson criteria below the examples. The coverage count deduplicates lesson numbers across the 24 public questions and 12 cases. Each of the 65 lessons has a draft observation rubric. An example or criterion alone cannot establish competence or approval.

When page feedback is enabled, select the item with the existing comment tool. It records the version, item and language without copying the question or answer into the label. Review comments opens the filtered admin inbox. Its links reconstruct the unit, language view and item from a recognised reference. Comments and optional screenshots follow the existing admin visibility rules. Keep confidential forms and personal information out of both.

No exam, observation, publication or credential changes. No migration, new feedback endpoint, flag change or pilot data load. Revert this app merge to remove the comparison and location links. Existing comments remain accessible by page.

## Private forms rehearsal

The follow-up on `feat/chapter3-private-forms` starts at 88c1f9e0. See the merge PR for checks. It replaces the shared-bank rehearsal above. It changes no deployed route, migration, permission, course or award. Revert the merge to remove this rehearsal.

Run `node scripts/chapter3-assessor/rehearse.mjs < /private/path/review.xlsx` from the repository root on a controlled machine. Keep the workbook outside the checkout. Use the two English and two Filipino form sheets with IDs A01–A24 and B01–B24 plus the matching Reviewer key. The command checks alignment, public prompt reuse, bilingual choices and whether a fixed position or the first longest or shortest choice can reach the proposed threshold. It uses in-memory PostgreSQL with a reduced platform fixture, prints no questions or keys, and checks rollback. It cannot validate clinical content, translation quality or approval.

CI uses invented questions on disposable Supabase. Both runs exercise the same proposed private bank and study changes, the diagnostic, all 65 lesson completions, qualifying attempts at 19 and 20, six separate critical misses, calibration at 9 and 10, idempotent issuance and learner isolation. The proposed forms share 24 lesson codes in order, two per unit. An unsuccessful qualifying attempt allows a new attempt on the same form. Confirm that retake policy during review. Public orientation cases remain examples. Do not install the fixture or its adapter on the pilot.

Keep reviewer attribution and programme release decisions with the exact reviewed materials. Review the final study UI, versioned award rule and any credential display before release. A successful technical rehearsal cannot supply those decisions.

## V2 decision and assessor study

On 23 December 2026 UTC the project requester approved the v2 materials presented after #532 and #533 at eb2164b3. The restricted approval record preserves all twelve original sheets and records the project decision separately. It covers the bilingual forms, safety guidance, observation criteria and proposed scoring. The diagnostic gives no credit. The qualifying pass is 20 of 24 after all 65 lessons. Calibration requires 10 of 12 including all six critical decisions. No named reviewer, professional attestation, issuer or signature is inferred.

The follow-up on `feat/chapter3-assessor-study` prepares the personal study, exam and orientation routes for `c3-assessor-v2`. The merge PR records checks and deployment. My certifications only links to the new study path when the server reports the matching staff version and a recognized step. The study route requires a complete published course. The orientation route also verifies the orientation version, six lessons, twelve private case IDs, six critical cases and redacted questions. The server remains responsible for all authorization, submission and issuance.

The public practice cases are excluded from the private calibration set. The new private scenarios need their own review. On a controlled machine run `node scripts/chapter3-assessor/rehearse.mjs --private-calibration < /private/path/review-copy.xlsx`. This mode requires the Private calibration sheet, rejects public prompt reuse and mismatched indicators, and runs the same rollback checks as the synthetic CI rehearsal. Neither mode records approval or publishes data.

No migration, private content load, award rule or pilot flag is part of the app change. The live staff path remains closed until reviewed private definitions and a production database adapter are installed together. Confirm the issuer and release details before enabling certificate output. To roll back this app change revert its merge. Keep the existing qualifications and three-chapter rule intact.

## Pilot release of the reviewed private package

On 23 December 2026 UTC the requester approved the twelve private scoring cases and named the authorized reviewer and certificate issuer for this pilot. This supersedes the pending decisions above. The signed-in holder sees the attribution. The private decision record retains the reviewer and the digest of the reviewed source. The release uses a typed pilot attribution and makes no external accreditation claim.

The release branch starts at 75b346c0. The merge PR records the migration, installation, deployment and verification. The migration installs functions and empty private tables. It does not contain the forms. CI supplies synthetic data to the same installation block on disposable Supabase. For the approved private workbook run the offline rehearsal with `--private-calibration`. A controlled caller can use `preparePilotRelease` with the original bytes, the resolved program, chapter and course IDs, and the reviewer and issuer details. Inspect only the summary. Never print the statement, include it in a migration or log database error context. Submit it once through the authorized database connection after schema verification. Existing rows prevent reinstallation.

A single transaction checks all 65 published lesson positions, installs the separate private forms, independent cases, scoring rules and named release, and enables the exact three-source rule. Chapter 1 requires its combined pilot award. Chapters 2 and 3 require their own compatible qualification records. The release does not convert earlier qualifications, issue anything at installation, enable public verification or change BHW assessments. Chapter 3 retries receive summary scores without calibration keys.

For an incident, disable the current Chapter 3 release and its matching overall rule together in one transaction for the affected program. Keep all evidence, private items and prior receipts. Verify no new exam opens or awards can result before reverting the app. Re-enabling requires verifying the same version and data first. Do not delete the definition or reset learner records.
