# Chapter 3 reading and facilitator follow-up

Single coordinator on `feat/chapter3-reading-practice`, based on 41b4cd95. The release PR carries the merge, deployment and verification record.

## Live baseline, 22 December 2026

A read-only check of the BHW Reference Manual found Chapter 3 available and its course published. All 65 published revisions across 12 modules matched the content hashes from the committed package when the comparison in `scripts/chapter3-sql-verify.mjs` was restricted to each lesson’s published revision. This supersedes the September staging notes for pilot availability. The local staging tool must retain its unpublished defaults.

The Chapter 3 question bank returned zero current questions. No change to assessment eligibility, certification, facilitated hours, observed practice, clinical guidance or assessor study access is included. No migration, publication, content load, flag change, generated media, Gemini request or learner data update is required. To roll back, revert this app release.

## Reading

Open the [first lesson](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/chapter-3/6798822b-b55b-4374-ad76-c9b87a44891f/356ec814-6454-4957-bb0b-f7af62b609f7) as a BHW. Expand the vocabulary and reference in English and Filipino. Opening these panels has no completion or scoring effect. The server sends the matching help for one lesson. Unknown keys have no fallback. The existing facilitator lesson view also uses this reader.

Run `python3 scripts/extract-chapter3-manual.py /path/to/manual.pdf` with PyMuPDF to reproduce the quotations. The extractor checks the 2022 source digest and each printed footer, which is 14 pages behind the PDF index in this chapter. Lesson topic pages follow the blueprint. The citation inside each excerpt identifies the pages actually quoted. Some topics use a broader introductory passage. Historical context is separate from the bilingual course explanations. The selections omit treatment instructions, immunization schedules, diagnostic thresholds and equipment repair procedures. No new clinical or local approval is asserted.

## Guided practice and monitoring

As a facilitator, open [3.1](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/chapter-3/6798822b-b55b-4374-ad76-c9b87a44891f) and try the fictional case. Each subchapter’s learning guide has one practice case with feedback and retry. The choices live only in the current page and carry no credit. Check [BHWs](https://bhw-connect-phase-2.vercel.app/training/8dfe8b88-84ce-4e60-a353-93031eceda59/chapter-3/6798822b-b55b-4374-ad76-c9b87a44891f?view=bhws) for follow-up by unfinished lessons, first observation or more practice. Only the current scoped roster is filtered, with the existing list limit. Check the groups without submitting an observation. Chapter 2 retains its existing test filters.

## Evidence

The offline Chapter 3 package and staging checks passed. The narration validator found 910 current sections. The seven focused test files passed 136 tests. Run `node scripts/chapter2-reading-browser.mjs --chapter3` to repeat the 130 local phone layouts at 320 px and 200% text and 24 accessibility and offline checks. Local fixture checks also covered guide practice and roster filters in English and Filipino in light and dark themes. These checks do not establish signed-in pilot usability. Stable review credentials were unavailable. No release workflow should use the content loader to impersonate a learner or assessor.
