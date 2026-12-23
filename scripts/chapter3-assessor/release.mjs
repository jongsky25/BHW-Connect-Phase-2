// Build only in a private process. Never log the returned statement or SQL errors.
// This module has no connection, network path, credentials or automatic writes.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import ExcelJS from 'exceljs';
import {readCalibration,readForms,validateForms} from './validate.mjs';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const approvedDigest = '048b440f8dadfdd11a75499c29ff4998f26a82c9fac44099cfb20108cba9ba68';
const version = 'c3-assessor-v2';

export async function preparePilotRelease(bytes, {programId,chapterId,courseId,reviewer,issuer}) {
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest!==approvedDigest) throw new Error('Unrecognized review workbook');
  if (![programId,chapterId,courseId].every(v=>typeof v==='string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)))
    throw new Error('Invalid target');
  if (![reviewer,issuer?.organization,issuer?.signatory,issuer?.title].every(v=>typeof v==='string' && v.trim()))
    throw new Error('Missing release attribution');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes);
  const draft = JSON.parse(read('../../src/app/admin/courses/chapter-3-review/chapter-3-assessment.draft.json'));
  const blueprint = JSON.parse(read('../../content/training/chapter3-core-competencies/chapter-blueprint.json'));
  const lessons = blueprint.modules.flatMap((m,position) => m.lessons.map((l,index) => ({position,index,key:l.lesson_key})));
  const forms = readForms(workbook);
  validateForms(forms,blueprint,draft);
  const orientation = readCalibration(workbook,draft.orientation);
  const payload = Buffer.from(JSON.stringify({
    version,lessons,orientation,...forms,passing_percent:draft.passing_percent,
    reviewer,issuer,workbook_sha256:digest,
  })).toString('base64');
  return {
    summary:{version,workbook_sha256:digest,lessons:lessons.length,pretest:forms.pretest.length,
      posttest:forms.posttest.length,cases:orientation.cases.length,critical:orientation.cases.filter(c=>c.critical).length},
    statement:`do $release$
declare
  program uuid := '${programId}';
  chapter uuid := '${chapterId}';
  course uuid := '${courseId}';
  payload jsonb := convert_from(decode('${payload}','base64'),'UTF8')::jsonb;
begin
  if not exists(select 1 from assessor_rollout_private.award_contracts where enabled
    and requirements_version='chapter-1:c1af25.pilot-1' and award_rule_version='c1af25.combined-1')
    or not exists(select 1 from assessor_private.exam_requirements r
      join assessor_private.orientation_units u using(chapter_key,curriculum_version)
      where r.chapter_key='chapter-2' and r.curriculum_version='2026-09-28.1'
        and u.orientation_version='2026-09-29.2')
    then raise exception 'incompatible earlier chapter rules'; end if;
  ${read('./install.sql')}
end;
$release$;`,
  };
}
