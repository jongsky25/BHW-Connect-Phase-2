import {cleanup,render,screen,within} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import StudyPage from './[programId]/assessor/[chapterKey]/[[...path]]/page';
import manifest from '../../../content/assessor/bhw-reference-manual.v1.json';
const state=vi.hoisted(()=>({role:'assessor',actualRole:'assessor',active:true,preview:false,enabled:true,ui:false,policy:null as unknown,acknowledgement:null as unknown,qualification:null as unknown,locale:'en',failing:'',calls:[] as string[],rows:{} as Record<string,Record<string,unknown>[]>}));
const translationCalls=vi.hoisted(()=>[] as {lesson:Record<string,unknown>;preview:boolean}[]);
vi.mock('@/lib/elearning/lesson-translations',()=>({translationsForLesson:(lesson:Record<string,unknown>,preview:boolean)=>{translationCalls.push({lesson,preview});return[];}}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({redirect:(url:string)=>{throw new Error('REDIRECT '+url)},notFound:()=>{throw new Error('NOT_FOUND')}}));
vi.mock('next-intl/server',()=>({getLocale:async()=>state.locale}));
vi.mock('@/lib/auth/viewer',()=>({getViewer:async()=>({appUser:{id:'self',role:state.actualRole,status:state.active?'active':'deactivated'},role:state.role,isPreview:state.preview})}));
vi.mock('@/lib/supabase/request',()=>({getRequestFeatureFlags:async()=>({elearning:state.enabled,assessor_flow_ui:state.ui})}));
vi.mock('@/components/elearning/manual-lesson',()=>({ManualLesson:({storyQuestionHandoff,readOnly,assessorChapterId,nextLessonHref}:{storyQuestionHandoff?:boolean;readOnly:boolean;assessorChapterId:string;nextLessonHref?:string})=><div data-story-handoff={String(storyQuestionHandoff)} data-readonly={String(readOnly)} data-chapter={assessorChapterId} data-next={nextLessonHref}>Study reader</div>}));
vi.mock('@/components/elearning/assessor-exam',()=>({AssessorExam:()=> <div>Existing exam</div>}));
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>({rpc:async(name:string)=>{state.calls.push(name);return {data:name==='rpc_assessor_flow_policy'?state.policy:name==='rpc_assessor_qualification_state'?state.qualification:state.acknowledgement,error:null}},from:(table:string)=>{
  state.calls.push(table);let single=false;
  const filters:Array<(r:Record<string,unknown>)=>boolean>=[];
  const q={select:()=>q,eq:(key:string,v:unknown)=>{filters.push(r=>r[key]===v);return q},in:(key:string,v:unknown[])=>{filters.push(r=>v.includes(r[key]));return q},not:(key:string,_op:string,v:unknown)=>{filters.push(r=>r[key]!==v);return q},order:()=>q,limit:()=>q,returns:()=>q,
    maybeSingle:()=>{single=true;return q},single:()=>{single=true;return q},then:(resolve:(v:unknown)=>void)=>{
      const rows=(state.rows[table]??[]).filter(r=>filters.every(f=>f(r)));
      resolve({data:single?rows[0]??null:rows,error:state.failing===table?{message:'error'}:null});
    }};return q;
}})}));
beforeEach(()=>{
  translationCalls.length=0;
  Object.assign(state,{role:'assessor',actualRole:'assessor',active:true,preview:false,enabled:true,ui:false,policy:null,locale:'en',failing:'',calls:[]});
  state.qualification={status:'in_progress',next_step:'study',curriculum_version:manifest.version};
  state.acknowledgement={actorId:'self',programInstanceId:'manual',chapterKey:'chapter-1',requirementsVersion:'chapter-1:c1af.draft-1',briefingVersion:'chapter-1:briefing.v1',acknowledgedAt:'2026-10-11T00:00:00Z'};
  state.rows={training_programs:[{id:'manual',content_key:'bhw-reference-manual',status:'published',title_en:'Manual',title_fil:'Manwal'}],
    training_program_chapters:[{id:'ch1',program_id:'manual',chapter_key:'chapter-1',position:0,course_id:'course',availability:'available',title_en:'Chapter I',title_fil:'Kabanata I'}],
    courses:[{id:'course',status:'published'}],course_modules:[{id:'m1',course_id:'course',position:0,title_en:'Roles',title_fil:'Tungkulin'}],
    course_lessons:[{id:'l1',module_id:'m1',lesson_key:'bhw-roles-hepo',position:0,published_revision_id:'r1',title_en:'HEPO',title_fil:'HEPO'},
      {id:'l2',module_id:'m1',lesson_key:'bhw-health-educator',position:1,published_revision_id:'r2',title_en:'Educator',title_fil:'Tagapagturo'}],
    course_lesson_revisions:[{id:'r1',lesson_id:'l1'}],assessor_lesson_progress:[{assessor_user_id:'other',chapter_id:'ch1',lesson_id:'l1',revision_id:'r1'}],assessor_lesson_resume:[],
    assessor_exam_attempts:[{id:'a1',assessor_user_id:'self',chapter_id:'ch1',curriculum_version:'2026-09-28.1',phase:'pretest',status:'submitted',score_percent:0,passed:false}]};
});
afterEach(cleanup);
const page=(path:string[]=[],chapterKey='chapter-1')=>StudyPage({params:Promise.resolve({programId:'manual',chapterKey,path})});
describe('assessor study route',()=>{
  it.each(['en','fil'])('opens the exact lesson and subchapter group guides without loading private notes in personal study (%s)',async locale=>{
    state.locale=locale;render(await page(['m1','l1']));
    const nav=screen.getByRole('navigation',{name:locale==='en'?'Group learning guides':'Mga gabay sa pag-aaral ng pangkat'});
    expect(within(nav).getAllByRole('link').map(link=>link.getAttribute('href'))).toEqual(['/training/manual/chapter-1/m1/l1','/training/manual/chapter-1/m1?view=run']);
    expect(state.calls).not.toContain('course_lesson_facilitator_notes');
    expect(state.calls).not.toContain('course_module_facilitator_notes');
    expect(state.calls.filter(n=>n.startsWith('rpc_'))).toEqual([]);
  });
  it('keeps lesson-specific group guidance off chapter roots and exam pages',async()=>{
    const first=render(await page());
    expect(screen.queryByRole('navigation',{name:'Group learning guides'})).toBeNull();first.unmount();
    render(await page(['exam','pretest']));
    expect(screen.queryByRole('navigation',{name:'Group learning guides'})).toBeNull();
  });
  it.each(['en','fil'])('offers a refresher over only personally completed current revisions (%s)',async locale=>{
    state.locale=locale;
    state.rows.assessor_lesson_progress.push({assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l1',revision_id:'r1'});
    render(await page());
    const review=screen.getByRole('region',{name:locale==='en'?'Optional refresher review':'Opsyonal na balik-aral'});
    expect(within(review).getByText(locale==='en'?'Review completed lessons (1)':'Balikan ang natapos na mga aralin (1)')).toBeInTheDocument();
    expect(review.querySelectorAll('a')).toHaveLength(1);
    expect(review.querySelector('a')).toHaveAttribute('href','/training/manual/assessor/chapter-1/m1/l1');
    expect(screen.getByRole('link',{name:locale==='en'?'Continue studying':'Magpatuloy sa pag-aaral'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/m1/l2');
    expect(review).toHaveAttribute('tabindex','-1');
    expect(state.calls.filter(n=>n.startsWith('rpc_'))).toEqual([]);
  });
  it('does not count another assessor, old revisions or unpublished lessons as refresher completion',async()=>{
    state.rows.assessor_lesson_progress.push({assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l2',revision_id:'old'});
    state.rows.course_lessons.push({id:'unpublished',module_id:'m1',lesson_key:'bhw-roles-application',position:2,published_revision_id:null,title_en:'Draft'});
    state.rows.assessor_lesson_progress.push({assessor_user_id:'self',chapter_id:'ch1',lesson_id:'unpublished',revision_id:'old'});
    render(await page());
    const review=screen.getByRole('region',{name:'Optional refresher review'});
    expect(review.querySelector('a')).toBeNull();
    expect(within(review).getByText(/Completed lessons will appear here/)).toBeInTheDocument();
  });
  it('keeps refresher navigation behind existing pretest requirements and out of exams',async()=>{
    state.rows.assessor_exam_attempts=[];
    const first=render(await page());
    expect(screen.queryByRole('link',{name:'Refresher review and study pace'})).toBeNull();
    expect(screen.queryByRole('region',{name:'Optional refresher review'})).toBeNull();first.unmount();
    render(await page(['exam','pretest']));
    expect(screen.queryByRole('link',{name:'Refresher review and study pace'})).toBeNull();
    expect(screen.queryByRole('region',{name:'Optional refresher review'})).toBeNull();
  });
  it('links a lesson back to the chapter refresher without adding another list or qualification read',async()=>{
    render(await page(['m1','l1']));
    expect(screen.getByRole('link',{name:'Refresher review and study pace'})).toHaveAttribute('href','/training/manual/assessor/chapter-1#assessor-refresher-review');
    expect(screen.queryByRole('region',{name:'Optional refresher review'})).toBeNull();
    expect(state.calls).not.toContain('rpc_assessor_qualification_state');
  });
  it.each(['en','fil'])('shows personal-study chapter context and real outline links (%s)',async(locale)=>{
    state.locale=locale;render(await page(['m1','l1']));
    const heading=screen.getByRole('heading',{level:1,name:'HEPO'}).closest('header')!;
    expect(heading).toHaveTextContent(locale==='en'?'Chapter 1':'Kabanata 1');
    expect(heading).toHaveTextContent(locale==='en'?'Subchapter: Roles':'Bahagi ng kabanata: Tungkulin');
    expect(heading.querySelector('a[href="/training/manual/assessor/chapter-1"]')).not.toBeNull();
    expect(heading.querySelector('a[href="/training/manual/assessor/chapter-1/m1"]')).not.toBeNull();
    expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);
  });

  const enable=()=>{state.ui=true;state.policy={programInstanceId:'manual',programKey:'bhw-reference-manual',chapterKey:'chapter-1',requirementsVersion:'chapter-1:c1af.draft-1',actorId:'self',cohortId:'group',uiEnabled:true,writesEnabled:false,awardsEnabled:false,authorityCutoverAt:null};};
  it('shows one recommendation, full inventory and subchapter groups for the revised cohort',async()=>{
    enable();render(await page());
    expect(screen.getByRole('region',{name:'My Chapter 1 preparation'})).toBeInTheDocument();
    expect(screen.getByText('Personal study · 0 of 42 lessons')).toBeInTheDocument();
    expect(screen.getByText(/40 of 42 required lessons are not yet available/)).toBeInTheDocument();
    expect(screen.getAllByRole('link',{name:'Continue studying'})).toHaveLength(1);
    expect(screen.getAllByRole('heading',{level:2}).length).toBeGreaterThanOrEqual(10);
    expect(state.calls.filter(c=>c==='rpc_assessor_qualification_state')).toHaveLength(1);
    expect(state.calls).not.toContain('rpc_assessor_qualification_ensure');
  });
  it('retains the saved bookmark and marks completed lessons for review on reload',async()=>{
    enable();state.rows.assessor_lesson_progress=[{assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l1',revision_id:'r1'}];
    state.rows.assessor_lesson_resume=[{assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l2',revision_id:'r2',updated_at:'2026-10-11'}];
    const first=render(await page());
    expect(screen.getByRole('link',{name:'Continue studying'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/m1/l2');
    expect(screen.getByText('Completed · available for review')).toBeInTheDocument();first.unmount();
    state.rows.assessor_lesson_progress[0].revision_id='old';render(await page());
    expect(screen.getByText('Personal study · 0 of 42 lessons')).toBeInTheDocument();
  });
  it('does not add qualification reads to legacy or lesson routes',async()=>{
    render(await page());expect(state.calls).not.toContain('rpc_assessor_qualification_state');cleanup();state.calls=[];
    enable();render(await page(['m1','l1']));expect(state.calls).not.toContain('rpc_assessor_qualification_state');
  });
  it('keeps a qualification read failure distinct from incomplete progress',async()=>{
    enable();state.qualification=null;render(await page());
    expect(screen.getByText(/Orientation and qualification status could not be confirmed/)).toBeInTheDocument();
    expect(screen.getByRole('link',{name:'Continue studying'})).toBeInTheDocument();
  });
  it('guides already qualified staff to their existing status without issuing or converting an award',async()=>{
    enable();state.qualification={status:'active',next_step:'qualified',curriculum_version:manifest.version};render(await page());
    expect(screen.getByRole('link',{name:'Review your existing qualification and status'})).toHaveAttribute('href','/training/manual/assessor/qualifications');
    expect(screen.queryByRole('link',{name:'Continue studying'})).toBeNull();
    expect(screen.getByText('Revised Chapter 1 certification')).toBeInTheDocument();
    expect(state.calls).not.toContain('rpc_assessor_qualification_ensure');
  });
  it('shows the checklist and next action in Filipino',async()=>{
    enable();state.locale='fil';render(await page());
    expect(screen.getByRole('region',{name:'Aking paghahanda sa Kabanata 1'})).toBeInTheDocument();
    expect(screen.getByRole('link',{name:'Magpatuloy sa pag-aaral'})).toBeInTheDocument();
  });

  it.each([[[]],[['exam','pretest']],[['m1','l1']]])('routes a scoped candidate through briefing before study reads: %j',async path=>{
    state.ui=true;state.policy={programInstanceId:'manual',programKey:'bhw-reference-manual',chapterKey:'chapter-1',requirementsVersion:'chapter-1:c1af.draft-1',actorId:'self',cohortId:'group',uiEnabled:true,writesEnabled:false,awardsEnabled:false,authorityCutoverAt:null};
    state.acknowledgement=null;
    await expect(page(path)).rejects.toThrow('REDIRECT /training/manual/assessor/chapter-1/briefing');
    expect(state.calls).not.toContain('assessor_lesson_progress');expect(state.calls).not.toContain('assessor_exam_attempts');
  });
  it('shows the opening briefing link only for the enabled scoped cohort',async()=>{
    const first=render(await page());
    expect(screen.queryByRole('link',{name:'Chapter 1 objectives and responsibilities'})).toBeNull();
    expect(state.calls).not.toContain('rpc_assessor_flow_policy');first.unmount();
    state.ui=true;state.policy={programInstanceId:'manual',programKey:'bhw-reference-manual',chapterKey:'chapter-1',requirementsVersion:'chapter-1:c1af.draft-1',actorId:'self',cohortId:'group',uiEnabled:true,writesEnabled:false,awardsEnabled:false,authorityCutoverAt:null};
    const second=render(await page());
    expect(screen.getByRole('link',{name:'Chapter 1 objectives and responsibilities'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/briefing');second.unmount();
    state.policy=null;render(await page());
    expect(screen.queryByRole('link',{name:'Chapter 1 objectives and responsibilities'})).toBeNull();
  });
  it('shows the full chapter denominator and personal progress only',async()=>{
    render(await page());expect(screen.getByText('0 of 42 required lessons completed')).toBeInTheDocument();
    expect(screen.getByText(/40 required lessons are not yet available/)).toBeInTheDocument();
    expect(screen.getByRole('link',{name:'Continue studying'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/m1/l1');
    expect(state.calls.some(t=>['course_progress','assessments','certificates','course_lesson_facilitator_notes'].includes(t))).toBe(false);
  });
  it('restores a current saved bookmark and renders the writable candidate reader',async()=>{
    state.rows.assessor_lesson_resume=[{assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l2',revision_id:'r2',updated_at:'2026-09-28'}];
    const {unmount}=render(await page());expect(screen.getByRole('link',{name:'Continue studying'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/m1/l2');unmount();
    render(await page(['m1','l1']));expect(screen.getByText('Study reader')).toHaveAttribute('data-chapter','ch1');expect(screen.getByText('Study reader')).toHaveAttribute('data-readonly','false');
    expect(screen.getByText('Study reader')).toHaveAttribute('data-story-handoff','true');
    expect(screen.getByText('Study reader')).toHaveAttribute('data-next','/training/manual/assessor/chapter-1/m1/l2');
  });
  it('keeps continuation visible while reviewing a completed lesson',async()=>{
    state.rows.assessor_lesson_progress=[{assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l1',revision_id:'r1'}];
    render(await page(['m1','l1']));
    expect(screen.getByRole('link',{name:'Continue studying'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/m1/l2');
  });
  it('does not offer continuation to the same unfinished lesson',async()=>{
    render(await page(['m1','l1']));
    expect(screen.queryByRole('link',{name:'Continue studying'})).not.toBeInTheDocument();
  });
  it('does not recommend an already completed bookmark when remaining lessons are unpublished',async()=>{
    state.rows.assessor_lesson_progress=[
      {assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l1',revision_id:'r1'},
      {assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l2',revision_id:'r2'},
    ];
    state.rows.assessor_lesson_resume=[{assessor_user_id:'self',chapter_id:'ch1',lesson_id:'l2',revision_id:'r2',updated_at:'2026-10-23'}];
    render(await page(['m1','l1']));
    expect(screen.queryByRole('link',{name:'Continue studying'})).not.toBeInTheDocument();
    expect(screen.getByText(/40 required lessons are not yet available/)).toBeInTheDocument();
  });
  it('requires the diagnostic pretest before opening lessons',async()=>{
    state.rows.assessor_exam_attempts=[];
    render(await page());
    expect(screen.getByRole('link',{name:'Take the diagnostic pretest'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/exam/pretest');
    expect(screen.queryByRole('link',{name:'Continue studying'})).toBeNull();
    await expect(page(['m1','l1'])).rejects.toThrow('REDIRECT /training/manual/assessor/chapter-1/exam/pretest');
  });
  it('shows personal exam history and does not enter the BHW test route',async()=>{
    state.rows.assessor_exam_attempts.push({id:'a2',assessor_user_id:'self',chapter_id:'ch1',curriculum_version:'2026-09-28.1',phase:'posttest',status:'submitted',score_percent:79,passed:false});
    render(await page());
    expect(screen.getByText(/Post-test: 79%/)).toBeInTheDocument();
    expect(state.calls).not.toContain('course_test_attempts');
  });
  it('opens Chapter I orientation after all current lessons and the chapter exam pass',async()=>{
    const modules=manifest.chapters[0].modules;
    state.rows.course_modules=modules.map((m,i)=>({id:m.module_key,course_id:'course',position:i,title_en:m.title.en,title_fil:m.title.fil}));
    state.rows.course_lessons=modules.flatMap(m=>m.required_lesson_keys.map((key,i)=>({
      id:key,module_id:m.module_key,lesson_key:key,position:i,published_revision_id:`revision-${key}`,title_en:key,title_fil:key,
    })));
    state.rows.assessor_lesson_progress=state.rows.course_lessons.map(l=>({assessor_user_id:'self',chapter_id:'ch1',lesson_id:l.id,revision_id:l.published_revision_id}));
    state.rows.assessor_exam_attempts.push({id:'a2',assessor_user_id:'self',chapter_id:'ch1',curriculum_version:'2026-09-28.1',phase:'posttest',status:'submitted',score_percent:80,passed:true});
    render(await page());
    expect(screen.getByRole('link',{name:'Start scoring orientation'})).toHaveAttribute('href','/training/manual/assessor/chapter-1/orientation');
  });
  it.each(['admin','bhw','designer'])('denies %s before any study query',async role=>{
    state.role=role;state.actualRole=role;await expect(page()).rejects.toThrow('REDIRECT /home');expect(state.calls).toEqual([]);
  });
  it('denies view-as preview, inactive actors and disabled learning',async()=>{
    state.preview=true;await expect(page()).rejects.toThrow('REDIRECT /home');
    state.preview=false;state.active=false;await expect(page()).rejects.toThrow('REDIRECT /login');
    state.active=true;state.enabled=false;await expect(page()).rejects.toThrow('REDIRECT /home');expect(state.calls).toEqual([]);
  });
  it('rejects unavailable chapters, other programs, and lesson/module mismatches',async()=>{
    await expect(page([],'chapter-3')).rejects.toThrow('NOT_FOUND');
    await expect(page(['wrong','l1'])).rejects.toThrow('NOT_FOUND');
    state.rows.training_programs[0].content_key='other';await expect(page()).rejects.toThrow('NOT_FOUND');
  });
  it('reports a progress read failure instead of silently resetting progress',async()=>{
    state.failing='assessor_lesson_progress';await expect(page()).rejects.toThrow('Unable to load your candidate progress');
  });
  it('renders Filipino study guidance',async()=>{
    state.locale='fil';render(await page());expect(screen.getByText('Sariling pag-aaral ng assessor')).toBeInTheDocument();expect(screen.getByRole('link',{name:'Magpatuloy sa pag-aaral'})).toBeInTheDocument();
  });
});

it('loads only approved matching lesson translations for assessor personal study',async()=>{
 render(await page(['m1','l1']));
 expect(translationCalls).toHaveLength(1);
 expect(translationCalls[0]).toMatchObject({preview:false,lesson:{id:'l1',lesson_key:'bhw-roles-hepo',revision:{id:'r1'}}});
 expect(screen.getByText('Study reader')).toHaveAttribute('data-readonly','false');
});

it.each(['en','fil'])('offers a progress shortcut with a real focusable target on the chapter dashboard (%s)',async locale=>{
 state.locale=locale;const{container}=render(await page());
 expect(screen.getByRole('link',{name:locale==='en'?'Study progress and lesson list':'Progreso sa pag-aaral at listahan ng mga aralin'})).toHaveAttribute('href','/training/manual/assessor/chapter-1#assessor-study-progress');
 const target=container.querySelector('#assessor-study-progress');expect(target).not.toBeNull();expect(target).toHaveAttribute('tabindex','-1');
 expect(target).toHaveTextContent(locale==='en'?'0 of 42 required lessons completed':'0 sa 42 kinakailangang aralin ang natapos');
});
it('keeps the progress shortcut on a nested Chapter 2 lesson in its own chapter',async()=>{
 state.rows.training_program_chapters[0]={...state.rows.training_program_chapters[0],chapter_key:'chapter-2',position:1};
 // Chapter 2 requires its own submitted diagnostic record before a lesson opens.
 const curriculum=(await import('@/lib/assessor/curriculum')).referenceManualChapter('chapter-2')!;
 state.rows.assessor_exam_attempts[0].curriculum_version=curriculum.requirements.version;
 state.rows.course_lessons[0].lesson_key=manifest.chapters.find(c=>c.chapter_key==='chapter-2')!.modules[0].required_lesson_keys[0];
 render(await page(['m1','l1'],'chapter-2'));
 expect(screen.getByRole('link',{name:'Study progress and lesson list'})).toHaveAttribute('href','/training/manual/assessor/chapter-2#assessor-study-progress');
 expect(screen.getByRole('link',{name:'Refresher review and study pace'})).toHaveAttribute('href','/training/manual/assessor/chapter-2#assessor-refresher-review');
 expect(screen.getByRole('link',{name:'Facilitator guide for this lesson'})).toHaveAttribute('href','/training/manual/chapter-2/m1/l1');
 expect(screen.queryByRole('link',{name:'Chapter 1 working area'})).toBeNull();
 expect(state.calls).not.toContain('rpc_assessor_qualification_ensure');
});

describe('Chapter 3 private assessor path',()=>{
  const version='c3-assessor-v2';
  const chapter='chapter-3';
  const root='/training/manual/assessor/chapter-3';
  const status={status:'in_progress',curriculum_version:version,rubric_version:version};
  beforeEach(async()=>{
    const {chapter3Modules}=await import('@/lib/assessor/chapter3-study');
    state.rows.training_program_chapters[0]={...state.rows.training_program_chapters[0],chapter_key:chapter,position:2,id:'ch3'};
    state.rows.assessor_exam_attempts=[];
    state.rows.course_modules=chapter3Modules.map((m,position)=>({
      id:'m'+position,course_id:'course',position,title_en:m.title.en,title_fil:m.title.fil,
    }));
    state.rows.course_lessons=chapter3Modules.flatMap((m,i)=>m.required_lesson_keys.map((key,position)=>({
      id:key,module_id:'m'+i,lesson_key:key,position,required:true,published_revision_id:'revision-'+key,title_en:key,title_fil:key,
    })));
    state.rows.course_lesson_revisions=[{id:'revision-services-by-facility',lesson_id:'services-by-facility'}];
    state.qualification={...status,next_step:'pretest'};
  });
  it.each([{status:'unavailable'},{...status,next_step:'study',rubric_version:'old'},
    {...status,next_step:'pretest',curriculum_version:'c3-review-1'},
    {...status,status:'suspended',next_step:'contact_admin'},
    {...status,next_step:'orientation_lessons',orientation_version:'old'}])('rejects unconfigured or incompatible staff rules %j',async value=>{
    state.qualification=value;
    await expect(page(['exam','pretest'],chapter)).rejects.toThrow('NOT_FOUND');
    expect(state.calls).not.toContain('assessor_exam_attempts');
  });
  it.each(['en','fil'])('offers a diagnostic only after the private version is installed (%s)',async locale=>{
    state.locale=locale;
    render(await page([],chapter));
    expect(screen.getByRole('link',{name:locale==='en'?'Take the diagnostic pretest':'Kunin ang diagnostic pretest'})).toHaveAttribute('href',root+'/exam/pretest');
    expect(screen.queryByText('services-by-facility')).toBeNull();
    await expect(page(['m0','services-by-facility'],chapter)).rejects.toThrow('REDIRECT '+root+'/exam/pretest');
    await expect(page(['exam','posttest'],chapter)).rejects.toThrow('REDIRECT '+root);
    render(await page(['exam','pretest'],chapter));
    expect(screen.getByText('Existing exam')).toBeInTheDocument();
  });
  it.each(['unpublished','optional','ambiguous'])('keeps a chapter with an %s lesson closed',async mode=>{
    const lesson=state.rows.course_lessons[64];
    if(mode==='unpublished')lesson.published_revision_id=null;
    if(mode==='optional')lesson.required=false;
    if(mode==='ambiguous')state.rows.course_lessons.push({...lesson,id:'copy'});
    await expect(page(['exam','pretest'],chapter)).rejects.toThrow('NOT_FOUND');
  });
  it('uses personal study and requires all 65 current revisions before the post-test',async()=>{
    const actor={assessor_user_id:'self',chapter_id:'ch3'};
    state.rows.assessor_exam_attempts=[{...actor,id:'diagnostic',curriculum_version:version,phase:'pretest',status:'submitted',passed:false,score_percent:100}];
    state.qualification={...status,next_step:'study'};
    const reader=render(await page(['m0','services-by-facility'],chapter));
    expect(screen.getByText('Study reader')).toHaveAttribute('data-chapter','ch3');
    reader.unmount();
    state.rows.assessor_lesson_progress=state.rows.course_lessons.map(lesson=>({
      ...actor,lesson_id:lesson.id,revision_id:lesson.published_revision_id,
    }));
    state.qualification={...status,next_step:'posttest'};
    state.rows.assessor_lesson_progress[64].revision_id='old';
    const incomplete=render(await page(['exam','posttest'],chapter));
    expect(screen.queryByText('Existing exam')).toBeNull();
    incomplete.unmount();
    state.rows.assessor_lesson_progress[64].revision_id=state.rows.course_lessons[64].published_revision_id;
    render(await page(['exam','posttest'],chapter));
    expect(screen.getByText('Existing exam')).toBeInTheDocument();
    expect(state.calls).not.toContain('course_test_questions');
    expect(state.calls).not.toContain('course_test_attempts');
  });
});
