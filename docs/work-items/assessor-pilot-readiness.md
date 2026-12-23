# Three-chapter pilot readiness

The coordinating Codex session owns the single release from `295b8c10` on
`feat/assessor-pilot-readiness`. The merge PR carries the exact release receipts.
This follows the approved [Chapter 3 release](https://github.com/jongsky25/BHW-Connect-Phase-2/pull/535).

## Verification and changes

1. The existing authenticated Chapter 1 award test continues with that same
   assessor in a disposable transaction. Chapter 2 uses its migrated lesson
   requirements and scoring unit. Chapter 3 uses synthetic bilingual forms and
   cases. The fixture adapts only the two Chapter 1 contract references to match
   the earned fixture award. It checks progression, source records, automatic
   issuance, owner display, disabled public verification, repeated recovery,
   administrator reporting and rollback. No real assessment items belong in CI.
2. The bilingual reference checks covered 42, 55 and 65 lessons respectively.
   Preparation and qualification views now distinguish a direct chapter
   qualification from the Chapter 1 combined award. A private scoring retry
   explains what to review without promising an answer key.
3. Exam and scoring forms warn before leaving unsent choices. If confirmation
   is lost, the holder can check the same exam attempt. Only an open attempt
   can be submitted again. Choices stay in memory and leave the device only
   on submission. Closing the page can lose unsubmitted choices.
4. The admin dashboard counts distinct assessors by their latest submitted
   post-test or scoring outcome, excluding active qualifications from retries.
   It uses the saved decision even when a high score missed a critical case.
   Existing chapter qualification totals and current overall certificate counts
   are separate. Area and chapter scope apply to counts. Search, role and
   pagination affect individual listings. Preview personas get no new metrics.
5. The holder can request explicit overall recovery only for three compatible
   chapter records with no overall award. Reads never issue. The server
   rechecks eligibility. Confidential keys, clinical material, account access,
   disclosure controls, existing achievements and Gemini settings are unchanged.

## Release and review

Apply `20261223042700_assessor_dashboard_followup.sql` once at merge after
the full disposable replay, checks and database health review. No content load
or feature change is needed. Use the [personal certifications page](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/assessor/qualifications)
and [training dashboard](https://bhw-connect-phase-2.vercel.app/admin/training-dashboard)
with the appropriate roles. Check status and next steps, then compare scoped
retry groups with the records in the person list. Avoid new attempts on real
accounts for testing. Signed-in live checks require an existing review session.
The signed-out route check alone does not verify a role-specific page.

To roll back, revert the app merge. If necessary restore the previous
`rpc_training_dashboard` definition and grants from
`20261011000000_training_dashboard_timestamps_scores.sql` in a follow-up migration.
Its body matched the pilot before this change. Retain all progress and awards.
