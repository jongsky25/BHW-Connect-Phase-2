// Offline only. Read private workbook on stdin. Never print input, SQL or database errors.
import ExcelJS from "exceljs";
import {readCalibration,readForms,validateForms} from './validate.mjs';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const actor = '00000000-0000-4000-8000-000000000001';
const draft = JSON.parse(read('src/app/admin/courses/chapter-3-review/chapter-3-assessment.draft.json'));
const blueprint = JSON.parse(read('content/training/chapter3-core-competencies/chapter-blueprint.json'));
const lessons = blueprint.modules.flatMap((m, position) => m.lessons.map((l, index) => ({position,index,key:l.lesson_key})));

function helper(file, name) {
  const sql = read(`supabase/migrations/${file}`);
  const start = sql.indexOf(`create or replace function public.${name}(`);
  if (start < 0) throw new Error('Missing platform helper');
  return sql.slice(start, sql.indexOf('$$;', start) + 3);
}

async function platform(db) {
  await db.exec(read('scripts/tests/fixtures/assessor-study-platform.sql'));
  await db.exec(read('scripts/chapter3-assessor/offline-platform.sql'));
  for (const name of ['current_app_user','current_org_path'])
    await db.exec(helper('20260720000000_baseline_captured_from_remote.sql',name));
  await db.exec(helper('20260727000000_inc10_announcements.sql','org_unit_path'));
  for (const name of ['org_visible_to_actor','assessor_catchment_includes','training_lesson_visible'])
    await db.exec(helper('20261002000100_assessor_catchment_bhw_barangay.sql',name));
  for (const file of ['20260928080043_assessor_candidate_learning.sql','20260928093110_assessor_candidate_exams.sql',
    '20260929050611_assessor_scoring_orientation.sql','20260929054250_assessor_chapter_qualification.sql'])
    await db.exec(read(`supabase/migrations/${file}`));
  await db.exec('create function assessor_private.chapter1_shared_form_active() returns boolean language sql as $$ select false $$;');
}

const db = new PGlite();
let step = 'input';
try {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(readFileSync(0));
  const {pretest,posttest} = readForms(workbook);
  validateForms({pretest,posttest}, blueprint, draft);
  const privateCases = process.argv.includes('--private-calibration') || !!workbook.getWorksheet('Private calibration');
  const orientation = privateCases ? readCalibration(workbook,draft.orientation) : {
    ...draft.orientation, cases:draft.orientation.cases.map(({lesson,indicator,critical,correct,reason,case:scenario},i) => ({
      id:'c3v2-case-'+String(i+1).padStart(2,'0'),lesson,indicator,critical,correct,reason,case:scenario,
    })),
  };
  const payload = Buffer.from(JSON.stringify({
    version: 'c3-assessor-v2', passing_percent: draft.passing_percent, orientation,
    lessons, pretest, posttest,
  })).toString('base64');
  step = 'platform';
  await platform(db);
  step = 'rehearsal';
  const sql = read('e2e/fixtures/chapter3-assessment.sql')
    .replace('__OFFLINE_PLATFORM__', () => read('supabase/migrations/20261223020600_chapter3_private_assessor.sql'))
    .replace('__INSTALL__', () => read('scripts/chapter3-assessor/install.sql'))
    .replaceAll('__ACTOR_ID__', actor).replace('__PACKAGE__',payload);
  await db.exec(sql);
  step = 'rollback';
  const {rows} = await db.query("select to_regclass('assessor_private.chapter3_form_items') as forms, count(*) as awards from assessor_chapter_qualifications");
  if (rows[0].forms || Number(rows[0].awards)) throw new Error('Rollback failed');
  console.log(privateCases ? 'Used private calibration scenarios.' : 'Used public practice examples only.');
  console.log('Chapter 3 rehearsal passed. Two private forms, 65 lessons, exam and calibration thresholds, recovery and rollback verified.');
} catch {
  console.error(`Chapter 3 ${step} failed. Check the private workbook and local setup.`);
  process.exitCode = 1;
} finally {
  await db.close();
}
