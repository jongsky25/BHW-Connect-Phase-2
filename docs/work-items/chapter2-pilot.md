# Chapter 2 pilot enhancements

Single coordinator, 22 December 2026. Started on main 9bd1dc6a following the owner's direction to proceed incrementally and merge when ready. [Chapter 1 technical review](c1-pe-6.md) passed. Signed-in participant feedback is still outstanding. No change to qualification, certification, clinical policy or retake rules.

## Audit and 2.1

The Los Baños pilot returned 55 published lesson IDs and keys matching the Chapter 2 release inventory and blueprint. All 55 revision IDs have changed since the September 25 release. Keep the live records intact. A read-only comparison retrieved lesson metadata only. The package validator passed all seven subchapters.

The original 2022 reference manual matched the SHA-256 in the source inventory. Reproduce the extracts with Python, PyMuPDF and scripts/extract-chapter2-manual.py, passing the source PDF path. PDF page 29 corresponds to printed page 18. The four difficult-situation lessons use the whole nine-step section, ending before Quality Service. Explanations are separate from quotations. Both study routes select the lesson by key on the server.

No content load, migration or flag change. Revert the application commit to roll back. PRs carry CI and deployment evidence. Review the [first lesson](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/chapter-2/1afee142-4b1b-4c28-bf6a-74e78e8458bb/5786c3b0-d533-4ef9-b479-75929c4fbc8b) in both languages with an established account.

## Reading across 2.2–2.7

The seven subchapters now use the same optional reader. There are 55 bilingual lesson explanations. All references cite printed and PDF pages separately. Source tables and diagrams on PDF pages 31–35 and 55 are extracted from the pinned PDF, with larger originals available. The disaster tabletop combines all three corresponding sections.

First aid and plant references are explicitly introductory. The course's [first-aid source decisions](../chapter-2-firstaid-review.md) and [plant safeguards](../chapter-2-plants-review.md) exclude obsolete procedures, recipes and doses. These 30 lessons link to the original manual and identify the topic pages separately from the excerpt. The bleeding citation includes PDF page 44 where the passage continues. No new clinical sign-off is asserted.

Recheck with the chapter2-reading tests and scripts/chapter2-reading-browser.mjs. The existing completion, resume, reading tools, lesson feedback and next-lesson navigation remain in use.

## Assessor study and monitoring

On the [Chapter 2 study outline](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/assessor/chapter-2), open Monitor BHW training and select a subchapter. The existing scoped guide loads its BHW list only on demand. Filters operate on the displayed roster and preserve zero scores. They do not grant write access or certify readiness. The existing roster limit still applies. Guided practice after the diagnostic uses seven fictional scenes with explanation and retry. No simulation choices leave the page or confer credit. Formal orientation remains separate.
