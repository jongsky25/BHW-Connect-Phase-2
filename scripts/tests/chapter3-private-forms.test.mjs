// @vitest-environment node
import {describe, it, expect} from 'vitest';
import ExcelJS from 'exceljs';
import {readCalibration,readForms,validateForms} from '../chapter3-assessor/validate.mjs';
import blueprint from '../../content/training/chapter3-core-competencies/chapter-blueprint.json';
import draft from '../../src/app/admin/courses/chapter-3-review/chapter-3-assessment.draft.json';

function pair() {
  const form = phase => draft.questions.map(({lesson},i) => ({
    lesson, prompt: {en: `${phase} question ${i}`, fil: `${phase} tanong ${i}`},
    options: ['a','bb','ccc'].map(value => ({en: 'option '+value, fil: 'sagot '+value})),
    correct_option_index: i%3,
  }));
  return {pretest:form('a'),posttest:form('b')};
}

describe('private Chapter 3 input checks', () => {
  it('accepts two aligned forms', () => expect(() => validateForms(pair(),blueprint,draft)).not.toThrow());
  it.each([
    ['missing item', f => f.posttest.pop()],
    ['wrong lesson', f => { f.pretest[0].lesson='3.1.999'; }],
    ['wrong pairing', f => f.posttest.reverse()],
    ['duplicate choice', f => { f.pretest[2].options[1].fil='SAGOT A!'; }],
    ['blank translation', f => { f.posttest[0].prompt.fil=' '; }],
    ['public prompt', f => { f.pretest[4].prompt.en=draft.questions[0].prompt.en.toLowerCase(); }],
    ['reused question', f => { f.posttest[3].prompt.fil=f.pretest[3].prompt.fil+'?'; }],
    ['predictable position', f => f.posttest.forEach(q => {q.correct_option_index=1;})],
    ['predictable length', f => f.posttest.forEach(q => {q.options[q.correct_option_index].fil+=' extra text';})],
  ])('rejects %s', (_, change) => {
    const forms = pair();
    change(forms);
    expect(() => validateForms(forms,blueprint,draft)).toThrow();
  });
});

it('aligns both language sheets with each key and rejects shifted rows', () => {
  const workbook = new ExcelJS.Workbook();
  const key = workbook.addWorksheet('Reviewer key');
  const forms = pair();
  for (const [letter,items] of [['A',forms.pretest],['B',forms.posttest]]) {
    const english = workbook.addWorksheet(letter+' English');
    const filipino = workbook.addWorksheet(letter+' Filipino');
    items.forEach((q,i) => {
      const id = letter+String(i+1).padStart(2,'0');
      key.getRow(i+4+(letter==='B'?24:0)).values = [id,'ABC'[q.correct_option_index],q.lesson];
      english.getRow(i+4).values = [id,q.prompt.en,...q.options.map(o => o.en)];
      filipino.getRow(i+4).values = [id,q.prompt.fil,...q.options.map(o => o.fil)];
    });
  }
  expect(readForms(workbook)).toEqual(forms);
  workbook.getWorksheet('B Filipino').getCell('A4').value = 'B02';
  expect(() => readForms(workbook)).toThrow('Misaligned rows');
});

it('requires distinct, bilingual, correctly mapped calibration scenarios', () => {
  const wb = new ExcelJS.Workbook();
  const read = () => readCalibration(wb,draft.orientation);
  expect(read).toThrow();
  const sheet = wb.addWorksheet('Private calibration');
  draft.orientation.cases.forEach((item,i) => {
    sheet.getRow(4+i).values = ['c3v2-case-'+String(i+1).padStart(2,'0'),item.lesson,
      item.critical?'Yes':'No','English '+i,'Filipino '+i,'kaya_na','Explanation','Paliwanag'];
  });
  const result=read();
  expect(result.cases).toHaveLength(12);
  expect(result.cases[0].indicator).toBe(draft.orientation.cases[0].indicator);
  expect(result.cases[0]).not.toHaveProperty('anchor');
  for (const [address,value] of [['B4','wrong'],['C4','Yes'],['E4','Filipino 1'],['D4',draft.orientation.cases[2].case.en],['F4','other'],['H4','']]) {
    const cell=sheet.getCell(address);
    const original=cell.value;
    cell.value=value;
    expect(read).toThrow();
    cell.value=original;
  }
});

it('cannot release public practice data or a different workbook', async()=>{
  const {preparePilotRelease} = await import('../chapter3-assessor/release.mjs');
  await expect(preparePilotRelease(Buffer.from(JSON.stringify(draft)),{})).rejects.toThrow('Unrecognized review workbook');
});
