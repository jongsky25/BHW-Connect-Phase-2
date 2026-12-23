import {readFileSync} from 'node:fs';
import proposal from '../../src/app/admin/courses/chapter-3-review/chapter-3-assessment.draft.json';
import blueprint from '../../content/training/chapter3-core-competencies/chapter-blueprint.json';

export function chapterThreeSql(actorId:string, program?:string) {
  const install = readFileSync('scripts/chapter3-assessor/install.sql','utf8');
  // The browser scenario earns the local Chapter 1 award under a fixture contract.
  // Only the two matching references vary. Chapter 2 and 3 use their real versions.
  const rule = program ? install.replace('chapter-1:c1af25.pilot-1','chapter-1:c1af.draft-1')
    .replace('c1af25.combined-1','local-award') : install;
  const lessons = blueprint.modules.flatMap((m, position) => m.lessons.map((l, index) => ({position,index,key:l.lesson_key})));
  // Never put real forms or keys into CI. The lesson pairing alone is shared.
  const form = (phase: string) => proposal.questions.map(({lesson}, i) => ({
    lesson,
    prompt: {en: `${phase} question ${i}`, fil: `${phase} tanong ${i}`},
    options: [1,2,3].map(n => ({en: `${phase} option ${n}`, fil: `${phase} sagot ${n}`})),
    correct_option_index: (i + (phase === 'A' ? 0 : 1)) % 3,
  }));
  const orientation = {...proposal.orientation, cases:proposal.orientation.cases.map(({indicator,critical,lesson},i) => ({
    id:'c3v2-case-'+String(i+1).padStart(2,'0'),indicator,critical,lesson,
    case:{en:'Case '+i,fil:'Kaso '+i},correct:['kaya_na','hindi_pa','kailangan_practice'][i%3],
    reason:{en:'Test explanation',fil:'Paliwanag sa pagsubok'},
  }))};
  const payload = Buffer.from(JSON.stringify({
    version: 'c3-assessor-v2', passing_percent: proposal.passing_percent, orientation,
    lessons, pretest: form('A'), posttest: form('B'),
  })).toString('base64');
  return readFileSync('e2e/fixtures/chapter3-assessment.sql','utf8')
    .replace('__OFFLINE_PLATFORM__','')
    .replace('__INSTALL__', () => rule)
    .replaceAll('__ACTOR_ID__',actorId).replace('__PACKAGE__',payload)
    .replace('-- __PRIOR_PROGRAM__', () => program ? "program := '"+program+"';" : '')
    .replace('-- __CHAPTER_TWO__', () => program ? readFileSync('e2e/fixtures/qualify-chapter-two.sql','utf8') : '')
    .replace('-- __CHECK_OVERALL__', () => program ? readFileSync('e2e/fixtures/check-overall.sql','utf8') : '');
}
