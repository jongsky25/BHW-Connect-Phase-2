import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {cleanup, render, screen} from '@testing-library/react';
import {describeSpot} from '@/lib/spot-feedback/element';
import {feedbackHref,reviewPath} from '@/lib/spot-feedback/chapter3-review';
import blueprint from '../../../../../content/training/chapter3-core-competencies/chapter-blueprint.json';
import {rubrics} from './rubrics';
import examples from './needs-practice.draft.json';
import Page from './page';
import draft from './chapter-3-assessment.draft.json';

const state = vi.hoisted(() => ({
  user:true, role:'admin', status:'active', password:false, preview:false, enabled:true, feedback:true, rpc:vi.fn(),
}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation', () => ({notFound:()=>{throw new Error('NOT_FOUND');}}));
vi.mock('next/headers', () => ({headers:async()=>new Headers({'x-app-preview':state.preview?'1':'0'})}));
vi.mock('next-intl/server', () => ({getLocale:async()=>'fil'}));
vi.mock('@/lib/supabase/request', () => ({
  getRequestAuthUser:async()=>({data:{user:state.user ? {id:'a'} : null}}),
  getRequestAppUser:async()=>({role:state.role,status:state.status,must_change_password:state.password}),
  getRequestMasterFlags:async()=>({elearning:state.enabled,spot_feedback:state.feedback}),
}));
vi.mock('@/lib/supabase/server', () => ({createClient:async()=>({rpc:state.rpc})}));

const page = (unit?:string, lang?:string, compare?:string) => Page({searchParams:Promise.resolve({unit,lang,compare})});
beforeEach(()=>{
  Object.assign(state,{user:true,role:'admin',status:'active',password:false,preview:false,enabled:true,feedback:true});
  state.rpc.mockReset().mockResolvedValue({data:[{is_super_admin:true,is_persona:false}],error:null});
});
afterEach(cleanup);

it.each([{user:false},{role:'bhw'},{role:'assessor'},{status:'deactivated'},{password:true},{preview:true},{enabled:false}])(
  'rejects disallowed access before reading the proposal %j',async patch=>{
    Object.assign(state,patch);
    await expect(page()).rejects.toThrow('NOT_FOUND');
    expect(state.rpc).not.toHaveBeenCalled();
  });
it.each([{data:[{is_super_admin:false}]},{data:[]},{data:[{is_super_admin:true,is_persona:true}]},{error:'failed'}])(
  'denies ordinary admins, personas and failed checks %j',async response=>{
    state.rpc.mockResolvedValue(response);
    await expect(page()).rejects.toThrow('NOT_FOUND');
  });
it.each(['0','13','01','3.2','__proto__'])('rejects invalid unit %s',async unit=>{
  await expect(page(unit)).rejects.toThrow('NOT_FOUND');
});
it.each(['fil','en'] as const)('exposes just one unit at a time to the reviewer in %s',async lang=>{
  for (let i=1;i<=12;i++) {
    const {container,unmount}=render(await page(String(i),lang));
    expect(state.rpc).toHaveBeenCalledWith('rpc_super_admin_context');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('link',{name:'3.'+i})).toHaveAttribute('aria-current','page');
    const toggle = screen.getByRole('link',{name:/Basahin sa Filipino|Read in English/});
    expect(toggle).toHaveAttribute('href',`/admin/courses/chapter-3-review?unit=${i}&lang=${lang==='fil'?'en':'fil'}`);
    expect(container.querySelector('form,button,input')).toBeNull();
    expect(container.textContent?.includes('Check safety first')).toBe(lang==='en');
    expect(container.textContent?.includes('Unahin ang kaligtasan')).toBe(lang==='fil');
    for (const [code,example] of Object.entries(examples)) {
      expect(container.textContent?.includes(example[lang])).toBe(code.startsWith('3.'+i+'.'));
      expect(container.textContent).not.toContain(example[lang==='en'?'fil':'en']);
    }
    for(const q of draft.questions) {
      expect(container.textContent?.includes(q.prompt[lang])).toBe(q.lesson.startsWith('3.'+i+'.'));
    }
    expect(container.textContent).toContain(draft.orientation.cases[i-1].reason[lang]);
    unmount();
  }
});

it.each(blueprint.modules)('compares the questions, case and every scoring criterion in $code', async module => {
  const unit = module.code.split('.')[1];
  const {container} = render(await page(unit, 'en', '1'));
  expect(screen.getByRole('link',{name:'English only'})).toHaveAttribute('href',reviewPath+'?unit='+unit+'&lang=en');
  expect(screen.getByRole('link',{name:'Basahin sa Filipino'})).toHaveAttribute('href',reviewPath+'?unit='+unit+'&lang=fil&compare=1');
  expect(screen.getByRole('link',{name:'Review comments'})).toHaveAttribute('href','/admin/feedback?path='+encodeURIComponent(reviewPath));
  expect(container.querySelector('form,button,input')).toBeNull();
  const critical = screen.getByRole('navigation',{name:'Critical cases'}).querySelectorAll('a');
  expect(critical).toHaveLength(6);
  const rubric = rubrics[module.module_key as keyof typeof rubrics];
  expect(rubric).toHaveLength(module.lessons.length);
  const rows = container.querySelectorAll('#coverage details');
  expect(rows).toHaveLength(module.lessons.length);
  const selected = draft.questions.filter(q => q.lesson.startsWith(module.code+'.'));
  const scene = draft.orientation.cases[Number(unit)-1];
  for (const language of ['en','fil'] as const) {
    const texts = [...container.querySelectorAll('div[lang="'+language+'"]')].map(n=>n.textContent).join(' ');
    expect(texts).toContain(language==='en'?'Check safety first':'Unahin ang kaligtasan');
    for (const q of selected) {
      expect(texts).toContain(q.prompt[language]);
      expect(texts).toContain(q.reason[language]);
      for (const o of q.options) expect(texts).toContain(o[language]);
    }
    expect(texts).toContain(scene.case[language]);
    expect(texts).toContain(scene.reason[language]);
    for (const l of draft.orientation.lessons) expect(texts).toContain(l.title[language]);
  }
  for (const [i,lesson] of module.lessons.entries()) {
    expect(rubric[i].objective_index).toBe(i);
    expect(rows[i].textContent).toContain(lesson.code);
    const included = selected.some(q => q.lesson===lesson.code) || lesson.code===scene.lesson;
    expect(rows[i].textContent?.includes('Criteria only')).toBe(!included);
    expect(rows[i].querySelectorAll('dt')).toHaveLength(3);
    const example = examples[lesson.code as keyof typeof examples];
    for (const language of ['fil','en'] as const) {
      const levels = rows[i].querySelectorAll('dd');
      expect(levels[1].querySelector(`[lang="${language}"]`)).toHaveTextContent(example[language]);
      expect(levels[0]).not.toHaveTextContent(example[language]);
      expect(levels[2]).not.toHaveTextContent(example[language]);
      if (lesson.code===scene.lesson) {
        expect(screen.getAllByRole('article')[2].querySelectorAll('dd')[1]).toHaveTextContent(example[language]);
      }
    }
    for (const value of Object.values(rubric[i].levels)) {
      expect(value.trim()).toBeTruthy();
      expect(rows[i].textContent).toContain(value);
    }
  }
  const refs = container.querySelectorAll<HTMLElement>('[data-spot-label]');
  expect(new Set([...refs].map(node=>node.id)).size).toBe(4+rows.length);
  for (const node of refs) {
    const spot = describeSpot(node.querySelector('[lang="fil"]')!);
    expect(spot.label).toContain('Filipino');
    expect(feedbackHref(reviewPath,spot.selector)).toBe(reviewPath+'?unit='+unit+'&lang=en&compare=1#'+node.id);
  }
  for(const a of container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) expect(container.querySelector(a.hash)).toBeTruthy();
});

it('keeps the second language and comment shortcut off unless requested and enabled',async()=>{
  state.feedback=false;
  const {container}=render(await page('3','fil','false'));
  expect(screen.queryByRole('link',{name:'Mga komento sa pagsusuri'})).toBeNull();
  expect(container.textContent).not.toContain(draft.questions[4].prompt.en);
  expect(container.textContent).toContain(draft.questions[4].prompt.fil);
});

it('keeps unknown selectors and unrelated feedback on the original path',()=>{
  for(const value of [null,'#anything','#c3-review-1-u2-en-one-question-3-3-1',
    '#c3-review-1-u13-en-one-scoring','#c3-review-1-u3-fil-one-case-3-3-6?user=123',
    '#c3-review-1-u2-en-one-lesson-3-2-2 > p','https://other.invalid/']) {
    expect(feedbackHref(reviewPath,value)).toBe(reviewPath);
  }
  expect(feedbackHref('/home','#c3-review-1-u3-en-both-case-3-3-6')).toBe('/home');
});

it('keeps explanations open for the same item and closes them for a new case',async()=>{
  const {rerender,container}=render(await page('10','en'));
  const panels = () => container.querySelectorAll<HTMLDetailsElement>('article details');
  panels()[0].open=true;
  panels()[3].open=true;
  rerender(await page('10','fil','1'));
  expect(panels()[0].open).toBe(true);
  expect(panels()[3].open).toBe(true);
  rerender(await page('4','fil','1'));
  expect(container.querySelectorAll('article details[open]')).toHaveLength(0);
});

it('has one distinct draft example per lesson in each language', () => {
  const codes = blueprint.modules.flatMap(m => m.lessons.map(l => l.code));
  expect(Object.keys(examples)).toEqual(codes);
  for (const lang of ['en','fil'] as const) {
    const texts = Object.values(examples).map(example => example[lang].trim());
    expect(texts).not.toContain('');
    expect(new Set(texts).size).toBe(65);
  }
});
