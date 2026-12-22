// @vitest-environment node
import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';

const read = path => JSON.parse(readFileSync(path,'utf8'));
const root = 'content/training/chapter3-core-competencies';
const {modules} = read(root + '/chapter-blueprint.json');
const draft = read('src/app/admin/courses/chapter-3-review/chapter-3-assessment.draft.json');
const {questions, orientation} = draft;
const bilingual = pair => {
  expect(pair.en.trim()).toBeTruthy();
  expect(pair.fil.trim()).toBeTruthy();
  expect(pair.en).not.toEqual(pair.fil);
};

it('keeps the proposal outside the published curriculum and covers all twelve units', () => {
  expect(draft).toMatchObject({status:'draft',chapter_key:'chapter-3',passing_percent:80});
  expect(read('content/assessor/bhw-reference-manual.v1.json').chapters.some(c=>c.chapter_key==='chapter-3')).toBe(false);
  expect(modules).toHaveLength(12);
  expect(modules.flatMap(m=>m.lessons)).toHaveLength(65);
  expect(questions).toHaveLength(24);
  expect(new Set(questions.map(q => q.lesson)).size).toBe(24);
  for (const lang of ['en','fil']) expect(new Set(questions.map(q => q.prompt[lang])).size).toBe(24);
  expect(orientation.cases).toHaveLength(12);
  expect(orientation.cases.filter(c=>c.critical).map(c=>c.lesson)).toEqual(['3.3.6','3.4.4','3.7.2','3.9.1','3.10.1','3.11.1']);
  expect(orientation.passing_count).toBe(10);
  expect(orientation.lessons).toHaveLength(6);
  bilingual(orientation.title);
  orientation.guide.forEach(bilingual);
  for (const lesson of orientation.lessons) {
    bilingual(lesson.title);
    expect(lesson.body.length).toBeGreaterThan(0);
    lesson.body.forEach(bilingual);
  }
});

it.each(modules)('checks both question keys and the exact scoring criteria for $code', module => {
  const codes = module.lessons.map(l=>l.code);
  const items = questions.filter(q=>codes.includes(q.lesson));
  expect(items).toHaveLength(2);
  for (const item of items) {
    bilingual(item.prompt);
    bilingual(item.reason);
    expect(item.options).toHaveLength(3);
    item.options.forEach(bilingual);
    for (const lang of ['fil','en']) expect(new Set(item.options.map(o=>o[lang])).size).toBe(3);
    expect([0,1,2]).toContain(item.correct_option_index);
  }
  const cases = orientation.cases.filter(c=>codes.includes(c.lesson));
  expect(cases).toHaveLength(1);
  const [scene] = cases;
  const index = codes.indexOf(scene.lesson);
  const rubric = read(root+'/drafts/'+module.module_key+'/competency.json');
  expect(scene.id).toBe(module.lessons[index].lesson_key);
  expect(scene.indicator).toBe('chapter-3:'+module.module_key+':indicator-'+(index+1));
  expect(scene.anchor).toEqual(rubric.observation_indicators[index]);
  expect(scene.anchor.objective_index).toBe(index);
  expect(['kaya_na','kailangan_practice','hindi_pa']).toContain(scene.correct);
  bilingual(scene.case);
  bilingual(scene.reason);
});
