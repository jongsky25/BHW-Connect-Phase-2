import {isLessonOnlyChapter} from '@/lib/elearning/manual-assessment';
import {Chapter3NextStep} from '@/components/progress/chapter3-next-step';
import {LessonPageHeading,type LessonHeadingContext} from '@/components/elearning/lesson-page-heading';
import {chapter3Step} from '@/lib/assessor/chapter3-study';
import {AssessorGuideAccessNotice} from '@/components/elearning/assessor-guide-access-notice';
import * as Sentry from '@sentry/nextjs';
import Link from 'next/link';
import { lessonActivities } from '@/lib/elearning/activities';
import type { CourseModuleFacilitatorNotes } from '@/lib/elearning/types';
import {getLocale} from 'next-intl/server';
import {notFound,redirect} from 'next/navigation';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {LessonAssetFigure} from '@/components/elearning/lesson-asset-figure';
import {GuidedPractice} from '@/components/elearning/guided-practice';
import {chapter3Practice} from '@/lib/elearning/chapter3-practice';
import {chapter3Reading} from '@/lib/elearning/chapter3-reading';
import {chapter2Reading} from '@/lib/elearning/chapter2-reading';
import {ManualLesson} from '@/components/elearning/manual-lesson';
import {ChapterTestInsights,LessonFacilitatorGuide,SubchapterFacilitatorGuide,type SubchapterGuideView} from '@/components/elearning/facilitator-guide';
import {Chapter1LessonFlow} from '@/components/elearning/chapter1-lesson-flow';
import {CardProgress,subchapterSegments} from '@/components/progress/card-progress';
import {ChapterSteps} from '@/components/progress/chapter-steps';
import {ManualSummary} from '@/components/progress/manual-summary';
import {ProgressBar} from '@/components/progress/progress-bar';
import {LessonStatus,StatusChip} from '@/components/progress/status-chip';
import {loadManualProgress} from '@/lib/progress/load-manual-progress';
import {completionMilestoneOnSave} from '@/lib/progress/completion-milestone';
import {loadChapterTestItems,loadLessonGuide,loadSubchapterGuide} from '@/lib/elearning/load-facilitator-guide';
import {getViewer} from '@/lib/auth/viewer';
import {createClient} from '@/lib/supabase/server';
import {getRequestFeatureFlags} from '@/lib/supabase/request';
import type {CourseLesson,CourseLessonRevision,CourseLessonProgress,CourseLessonResume,CourseModule,TrainingProgramChapter} from '@/lib/elearning/types';
import communication from '../../../../../content/training/day1-basic-competencies/modules/06-komunikasyon/module.json';
import problems from '../../../../../content/training/day1-basic-competencies/modules/07-problema/module.json';
import safety from '../../../../../content/training/day1-basic-competencies/modules/08-osh/module.json';
import practices from '../../../../../content/training/day1-basic-competencies/modules/09-sustainable-practices/module.json';
import chapter1Orientation from '../../../../../content/training/day1-basic-competencies/learner-assessment-v2/orientation.json';
import chapter1Checkpoints from '../../../../../content/training/day1-basic-competencies/learner-assessment-v2/checkpoints.json';
import {Chapter1MajorIntroduction} from '@/components/elearning/chapter1-major-introduction';
import {NotesMarkdown} from '@/components/elearning/notes-markdown';
import narrationManifest from '../../../../../content/training/day1-basic-competencies/narration.json';
import {narrationForLesson,type ReferenceNarrationManifest} from '@/lib/elearning/reference-narration';
import {translationsForLesson} from '@/lib/elearning/lesson-translations';
import {chapter1BriefingIdentity} from '@/lib/assessor/briefing';
import {loadAssessorRollout} from '@/lib/assessor/load-rollout';
import {observationHref,parseLessonPracticeContext,selectedWorkspaceLearner} from '@/lib/assessor/lesson-observation';

const card='block rounded-xl border border-ink/15 p-5 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-primary';

export default async function TrainingPage({params,searchParams}:{params:Promise<{programId:string;path?:string[]}>;searchParams?:Promise<{view?:string;mode?:string;returnTo?:string}>}) {
  const [{programId,path=[]},{view,mode,returnTo}]=await Promise.all([params,searchParams??Promise.resolve({view:undefined,mode:undefined,returnTo:undefined})]);
  if(path.length>3)notFound();
  const db=await createClient();
  // Independent reads run together; checks keep their original order.
  const [flags,viewer]=await Promise.all([getRequestFeatureFlags(),getViewer()]);
  if(!flags.elearning)redirect('/home');
  const actor=viewer.appUser;
  if(!actor || actor.status!=='active')redirect('/login');
  const role=viewer.role;
  const readOnly=viewer.isPreview || role!=='bhw';
  // Facilitator guide: private notes, competency and the area's BHWs. RLS
  // limits every guide read to these two roles; designers keep the preview.
  const facilitator=role==='assessor'||role==='admin';
  // Personal progress is for BHWs on the manual, chapter and subchapter pages;
  // admins get a preview. Started now so it overlaps the reads below. A
  // failure only hides the progress view — the manual itself still renders.
  const myProgress=!readOnly && path.length<3?loadManualProgress(db,actor.id,programId)
    .then(all=>all[0]??null,error=>{Sentry.captureException(error);return null;}):Promise.resolve(null);
  const [locale,{data:program,error:programError},{data:chapters,error:chapterError}]=await Promise.all([
    getLocale(),
    db.from('training_programs').select('id,content_key,title_fil,title_en').eq('id',programId).eq('status','published').maybeSingle(),
    db.from('training_program_chapters').select('*').eq('program_id',programId).order('position').returns<TrainingProgramChapter[]>(),
  ]);
  const en=locale==='en';
  const loc=en?'en':'fil';
  const text=(fil:string,eng:string)=>en?eng:fil;
  const title=(r:{title_fil:string;title_en:string})=>en?r.title_en:r.title_fil;
  if(programError)throw new Error('Unable to load training program');
  if(!program)notFound();
  if(chapterError)throw new Error('Unable to load training chapters');
  const manualTitle=program.content_key==='bhw-reference-manual'?'BHW Reference Manual':title(program);
  const base=`/training/${programId}`;
  const crumbs:Array<{label:string;href?:string}>=[{label:'Home',href:'/home'},{label:text('Mga Kurso','Courses'),href:'/courses'},
    {label:manualTitle,...(path.length?{href:base}:{})}];
  const chapter=path.length?chapters?.find(c=>c.chapter_key===path[0]):null;
  if(path.length && (!chapter || chapter.availability!=='available' || !chapter.course_id))notFound();
  let content:React.ReactNode;
  let heading=manualTitle;
  let headingContext:LessonHeadingContext|undefined;
  let intro=text('Piliin ang kabanatang nais mong pag-aralan.','Choose a chapter to explore.');
  if(!chapter) {
    const mine=await myProgress;
    content=<>
      {mine && mine.counts.total>0 && <ManualSummary progress={mine} title={manualTitle} locale={loc}/>}
      {program.content_key==='bhw-reference-manual' && <section className="rounded-xl border border-ink/15 p-5" aria-labelledby="manual-offline-heading">
        <h2 id="manual-offline-heading" className="font-semibold">{text('May offline na bersyon ba?','Is there an offline version?')}</h2>
        <p className="mt-2 text-sm">{flags.offline_pwa
          ? text('Wala pang kumpletong offline na bersyon. Buksan muna online ang mga araling nais basahin; maaaring mabasa pa sa device na ito ang mga pahinang nabuksan na. Kailangan pa rin ng internet para sa mga bagong pahina o media, at para ma-save ang progreso at mga sagot sa pagtatasa. Tiyaking kumpirmado ang pag-save bago umalis.',
            'There is no complete offline version yet. Open the lessons you want to read while online; pages already opened may remain readable on this device. New pages or media, and saving progress or assessment answers, still need internet. Confirm that saves have completed before leaving.')
          : text('Wala pang offline na bersyon. Kailangan ng internet para magbukas ng mga aralin at mag-save ng progreso at mga sagot sa pagtatasa.',
            'There is no offline version yet. You need internet to open lessons and save progress or assessment answers.')}</p>
      </section>}
      {/* List links skip prefetch: each one is a full server render with its own
          database reads, and a chapter view used to fire one per link at once. */}
      <div className="grid gap-4">{chapters?.map(c=>{
        const p=mine?.chapters.find(x=>x.id===c.id);
        return <div key={c.id}>
          {c.availability==='available' && c.course_id ? <Link className={card} prefetch={false} href={`${base}/${c.chapter_key}`}>
            <span className="text-sm text-ink/70">{text('Kabanata','Chapter')} {c.position+1}</span>
            <h2 className="mt-1 text-xl font-semibold">{title(c)}</h2>
            {p && <CardProgress state={p.state} counts={p.counts} locale={loc} segments={subchapterSegments(p,loc)}
              label={text(`Progreso sa Kabanata ${c.position+1}`,`Chapter ${c.position+1} progress`)}/>}
            <p className="mt-3 text-sm">{text('Tingnan ang mga subchapter →','Explore subchapters →')}</p>
          </Link>:<div className="rounded-xl border border-ink/15 p-5">
            <span className="text-sm text-ink/70">{text('Kabanata','Chapter')} {c.position+1}</span>
            <h2 className="mt-1 text-xl font-semibold">{title(c)}</h2>
            <div className="mt-3"><StatusChip state="unavailable" locale={loc}/></div>
          </div>}
        </div>;
      })}</div>
    </>;
  } else {
    const chapterHref=`${base}/${chapter.chapter_key}`;
    const chapterTitle=`${text('Kabanata','Chapter')} ${chapter.position+1}: ${title(chapter)}`;
    crumbs.push({label:chapterTitle,...(path.length>1?{href:chapterHref}:{})});
    heading=chapterTitle;
    intro=text('Piliin ang isang subchapter. Bawat aralin ay isang maikling bahagi lamang.','Choose a subchapter. Each lesson covers one short part.');
    const courseId=chapter.course_id!;
    // Course, subchapters and progress all key off the chapter's course id,
    // so they load together; lessons and completions follow in one more batch.
    const [{data:course,error:courseError},{data:modules,error:moduleError},{data:progress,error:progressError}]=await Promise.all([
      db.from('courses').select('id').eq('id',courseId).eq('status','published').maybeSingle(),
      // Do not fetch or serialize old long bodies in the manual experience.
      db.from('course_modules').select('id,course_id,position,type,title_fil,title_en,objectives_fil,objectives_en').eq('course_id',courseId).order('position'),
      db.from('course_progress').select('id,status').eq('course_id',courseId).eq('bhw_user_id',actor.id).maybeSingle(),
    ]);
    if(courseError)throw new Error('Unable to load chapter');
    if(!course)notFound();
    if(moduleError)throw new Error('Unable to load subchapters');
    if(progressError)throw new Error('Unable to load your progress');
    const [{data:lessons,error:lessonError},{data:completed,error:completedError}]=await Promise.all([
      modules?.length?db.from('course_lessons').select('*')
        .in('module_id',modules.map(m=>m.id)).not('published_revision_id','is',null).order('position').returns<CourseLesson[]>():Promise.resolve({data:[] as CourseLesson[],error:null}),
      progress?db.from('course_lesson_progress').select('*').eq('course_progress_id',progress.id)
        .returns<CourseLessonProgress[]>():Promise.resolve({data:[] as CourseLessonProgress[],error:null}),
    ]);
    if(lessonError)throw new Error('Unable to load lessons');
    if(completedError)throw new Error('Unable to load completed lessons');
    const done=new Set(completed?.map(p=>p.lesson_id));
    const subchapter=path[1]?modules?.find(m=>m.id===path[1]):null;
    if(path[1] && !subchapter)notFound();
    // rpc_learner_assessment_state is one of the costliest calls on the pilot
    // (~130 ms each). Only the chapter page shows its results; subchapter and
    // lesson pages need it at most for the pretest redirect target, so load it
    // on demand instead of on every lesson view.
    type AssessmentState={attempts?:Array<{phase:string;state:string;legacy_attempt_id:string|null}>;final_attempts?:Array<{id:string;phase:string}>};
    const lessonOnly=isLessonOnlyChapter(program.content_key,chapter.chapter_key);
    const chapter1Manual=program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1';
    let assessmentStateLoad:Promise<AssessmentState|null>|undefined;
    const loadAssessmentState=()=>assessmentStateLoad??=!readOnly && chapter1Manual
      ? Promise.resolve(db.rpc('rpc_learner_assessment_state',{p_course_id:course.id})).then(({data,error})=>{
        if(error)throw new Error('Unable to load assessment state');
        return data as AssessmentState|null;
      }) : Promise.resolve(null);
    const assessmentHrefFor=(state:AssessmentState|null)=>(flags.chapter1_assessment_v2 || (state?.attempts?.length??0)>0) && chapter1Manual
      ? `/courses/${course.id}/assessment` : `/courses/${course.id}?assessment=1`;
    // With the v2 flag on, the target does not depend on the learner's attempts.
    const loadAssessmentHref=async()=>assessmentHrefFor(flags.chapter1_assessment_v2 || !chapter1Manual ? null : await loadAssessmentState());
    const previewChapter1=viewer.isPreview && role==='bhw' && flags.chapter1_assessment_v2
      && chapter1Orientation.editorial_status==='approved' && program.content_key==='bhw-reference-manual'
      && chapter.chapter_key==='chapter-1';
    if(!subchapter) {
      const assessmentState=await loadAssessmentState();
      const v2Attempts=assessmentState?.attempts??[];
      const v2Post=v2Attempts.find(a=>a.phase==='posttest' && a.state==='submitted' && a.legacy_attempt_id);
      const legacyPost=assessmentState?.final_attempts?.find(a=>a.phase==='posttest');
      const assessmentHref=assessmentHrefFor(assessmentState);
      const {data:certificate,error:certificateError}=progress?.status==='certified'?await db.from('certificates').select('verification_code')
        .eq('course_id',course.id).eq('bhw_user_id',actor.id).maybeSingle():{data:null,error:null};
      if(certificateError)throw new Error('Unable to load your certificate');
      const mine=(await myProgress)?.chapters.find(x=>x.id===chapter.id);
      const testItems=facilitator && !lessonOnly?await loadChapterTestItems(db,course.id):null;
      content=<>
        {mine && <section className="flex flex-col gap-4 rounded-xl border border-ink/15 p-5" aria-labelledby="chapter-progress">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="chapter-progress" className="font-semibold">{text('Ang iyong progreso','Your progress')}</h2>
            <StatusChip state={mine.state} locale={loc}/>
          </div>
          {mine.counts.total>0 && <ProgressBar counts={mine.counts} state={mine.state} label={chapterTitle} locale={loc} segments={subchapterSegments(mine,loc)}/>}
          {lessonOnly ? <Chapter3NextStep chapter={mine} locale={loc}/> : <ChapterSteps steps={mine.steps} locale={loc}/>}
        </section>}
        <div className="grid gap-3">{modules?.filter(m=>m.type!=='quiz').map((m,i)=>{
          const own=lessons?.filter(l=>l.module_id===m.id)??[];
          const sub=mine?.subchapters.find(x=>x.id===m.id);
          return <Link key={m.id} className={card} prefetch={false} href={`${chapterHref}/${m.id}`}>
            <h2 className="text-lg font-semibold">{chapter.position+1}.{i+1} {title(m)}</h2>
            {sub && own.length ? <CardProgress state={sub.state} counts={sub.counts} locale={loc} label={text(`Progreso sa ${sub.number}`,`${sub.number} progress`)}/>:
              <p className="mt-2 text-sm text-ink/70">{own.length ? `${own.length} ${text('maiikling aralin','short lessons')}`:text('Inihahanda ang maiikling aralin','Short lessons are being prepared')}</p>}
          </Link>;
        })}
        {program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1' && [communication,problems,safety,practices].filter(m=>!modules?.some(row=>row.position===m.position)).map(m=><div key={m.id} className="rounded-xl border border-ink/15 p-5">
          <h2 className="text-lg font-semibold">1.{m.position+1} {title(m)}</h2><div className="mt-2"><StatusChip state="unavailable" locale={loc}/></div>
        </div>)}</div>
        {!readOnly && flags.chapter1_assessment_v2 && chapter1Orientation.editorial_status==='approved' && program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1' &&
          <section className="space-y-3 rounded-xl border border-ink/15 p-5"><h2 className="font-semibold">{text('Opsyonal na pagsasanay','Optional practice')}</h2>
            <ul className="grid gap-2">{chapter1Checkpoints.filter(group=>{
              const boundary=lessons?.find(l=>l.lesson_key===group.after_lesson_key);
              return boundary && done.has(boundary.id);
            }).map(group=><li key={group.key}><Link className="underline" href={`/courses/${course.id}/practice/${group.key}`}>
              {group.key} · {group.title_en}</Link> · <Link className="underline" href={`/courses/${course.id}/learning-notes?scope=group:${group.key}`}>
                {text('Tala sa pagkatuto','Learning note')}</Link></li>)}</ul>
          </section>}
        {testItems && <ChapterTestInsights lang={loc} {...testItems}/>}
        {!readOnly && program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1' &&
          <nav className="flex flex-wrap gap-4" aria-label={text('Aking mga susunod na hakbang','My next steps')}>
            <Link prefetch={false} className="inline-block min-h-11 content-center underline" href={`/training/${programId}/practice-feedback`}>
              {text('Aking feedback at susunod na hakbang','My feedback and next step')}
            </Link>
            <Link prefetch={false} className="inline-block min-h-11 content-center underline" href={`/training/${programId}/assessment-requests`}>
              {text('Aking mga kahilingan sa pagtatasa','My assessment requests')}
            </Link>
          </nav>}
        {previewChapter1 && <section className="space-y-3 rounded-xl border border-primary/30 p-5" aria-labelledby="chapter1-preview-heading">
          <h2 id="chapter1-preview-heading" className="text-lg font-semibold">{text('Bagong daloy ng Kabanata 1','New Chapter 1 learning flow')}</h2>
          <p>{text('Basahin ang pambungad, pre-test, post-test at mga pagsasanay sa read-only preview. Walang sagot o progreso ang ise-save.','Review the introduction, pre-test, post-test and practice questions in a read-only preview. No answers or progress are saved.')}</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label={text('Mga bagong bahagi','New sections')}>
            <Link className="underline" href={`/courses/${course.id}/assessment/preview`}>{text('Panimula at paglalagom','Introduction and recap')}</Link>
            <Link className="underline" href={`/courses/${course.id}/assessment/preview?phase=pretest`}>{text('Pre-test','Pre-test')}</Link>
            <Link className="underline" href={`/courses/${course.id}/assessment/preview?phase=posttest`}>{text('Post-test','Post-test')}</Link>
            <Link className="underline" href={`/courses/${course.id}/assessment/preview?phase=practice`}>{text('Mga pagsasanay','Practice checkpoints')}</Link>
            <Link className="underline" href={`/courses/${course.id}/assessment/preview?phase=notes`}>{text('Mga tala sa pagkatuto','Learning notes')}</Link>
          </nav>
        </section>}
        {program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1' && role==='assessor' &&
          <Link className="underline" href={`/courses/${course.id}/learning-notes/reviewer`}>
            {text('Mga ibinahaging tala ng nakatalagang mag-aaral','Assigned learners’ shared notes')}</Link>}
        {program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1' && role==='admin' &&
          <Link className="underline" href={`/courses/${course.id}/learning-notes/assignments`}>
            {text('Magtalaga ng reviewer sa tala','Assign learning note reviewers')}</Link>}
        {readOnly?<p>{text('Preview lamang. Hindi binabago ang progreso ng mga mag-aaral.','Preview only. Learner progress is not changed.')}</p>:chapter.chapter_key==='chapter-3'?null:
          <section className="rounded-xl border border-ink/15 p-5" aria-label={text('Pagtatasa at sertipiko','Assessment and certificate')}>
            <h2 className="font-semibold">{text('Pagtatasa at sertipiko ng kabanatang ito','This chapter’s assessment and certificate')}</h2>
            {certificate?<><p className="my-2">{text('Sertipikado ka na. Maaari mong balikan ang mga aralin nang hindi nawawala ang iyong sertipiko.','You are certified. You can review lessons without losing your certificate.')}</p><Link prefetch={false} className="underline" href={`/certificates/${certificate.verification_code}`}>{text('Tingnan ang sertipiko','View certificate')}</Link>
              {v2Post && <Link prefetch={false} className="ml-4 underline" href={`/courses/${course.id}/assessment/review/${v2Post.legacy_attempt_id}`}>{text('Balikan ang aking post-test','Review my post-test')}</Link>}
              {legacyPost && !v2Post && <Link prefetch={false} className="ml-4 underline" href={`/courses/${course.id}/assessment/review/${legacyPost.id}`}>{text('Balikan ang dating post-test','Review historical post-test')}</Link>}</>:
              <Link prefetch={false} className="mt-3 inline-block underline" href={assessmentHref}>{text('Tingnan ang pagtatasa','View assessment')}</Link>}
            {!certificate && legacyPost && !v2Post && <Link prefetch={false} className="ml-4 underline" href={`/courses/${course.id}/assessment/review/${legacyPost.id}`}>{text('Balikan ang dating post-test','Review historical post-test')}</Link>}
            {chapter1Manual && flags.chapter1_assessment_v2 && chapter1Orientation.editorial_status==='approved' && <Link className="ml-4 underline" href={`/courses/${course.id}/learning-notes`}>
              {text('Aking mga tala sa pagkatuto','My learning notes')}</Link>}
          </section>}
      </>;
    } else {
      const moduleHref=`${chapterHref}/${subchapter.id}`;
      crumbs.push({label:title(subchapter),...(path.length>2?{href:facilitator?`${moduleHref}?view=slides`:moduleHref}:{})});
      heading=title(subchapter);
      headingContext={chapterNumber:chapter.position+1,chapterTitle:title(chapter),chapterHref,
        subchapterTitle:title(subchapter),subchapterHref:moduleHref};
      const own=lessons?.filter(l=>l.module_id===subchapter.id)??[];
      intro=own.length?text('Piliin ang isang maikling aralin.','Choose a short lesson.'):text('Inihahanda pa ang mga aralin para sa subchapter na ito.','Lessons for this subchapter are being prepared.');
      const lesson=path[2]?own.find(l=>l.id===path[2]):null;
      if(path[2] && !lesson)notFound();
      const chapter1Intro=(!readOnly || viewer.isPreview && role==='bhw') && flags.chapter1_assessment_v2 && chapter1Orientation.editorial_status==='approved'
        && program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1'
        ? chapter1Orientation.introductions.find(item=>item.major_lesson===subchapter.position+1) : null;
      if(!lesson) {
        const mine=(await myProgress)?.chapters.find(x=>x.id===chapter.id)?.subchapters.find(x=>x.id===subchapter.id);
        const started=new Map(mine?.lessons.map(l=>[l.id,l.state]));
        const guideView:SubchapterGuideView=view==='competency'||view==='activities'||view==='run'||view==='bhws'||view==='slides'?view:'learning';
        const guide=facilitator?await loadSubchapterGuide(db,{courseId:course.id,moduleId:subchapter.id,lessons:own,lang:loc,
          lessonHref:id=>`${moduleHref}/${id}`,includeRoster:guideView==='bhws',
          includeVisuals:guideView==='competency' && subchapter.id==='5a915215-7237-4211-a189-8d75664d05b6'}):null;
        if(guide)intro=text('Pumili ng bahagi ng gabay o buksan ang BHW Slides.','Choose a guide section or open BHW Slides.');
        const monitoring = program.content_key==='bhw-reference-manual' &&
          (chapter.chapter_key==='chapter-2' || chapter.chapter_key==='chapter-3') ? chapter.chapter_key : undefined;
        const scene = guide && guideView==='learning' && monitoring==='chapter-3' && own.length
          ? chapter3Practice(own[0].lesson_key) : undefined;
        const lessonCards=<ol className="grid gap-3">{own.map((l,i)=><li key={l.id}><Link className={card} prefetch={false} href={guide?`${moduleHref}/${l.id}?view=lesson&mode=slides`:`${moduleHref}/${l.id}`}>
          <h2 className="font-semibold">{i+1}. {title(l)}</h2>
          <p className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
            <span className="text-ink/70">{text(`Aralin ${i+1} sa ${own.length}`,`Lesson ${i+1} of ${own.length}`)} · {text('Basahin / Slides','Read / Slides')}</span>
            {!readOnly && <LessonStatus state={started.get(l.id)??(done.has(l.id)?'completed':'not_started')} locale={loc}/>}
          </p>
        </Link></li>)}</ol>;
        const hasBaseline=!chapter1Intro || readOnly || ['certified','content_completed','failed_assessment'].includes(progress?.status??'')
          || Boolean((await db.from('course_test_attempts').select('id').eq('course_id',course.id)
            .eq('bhw_user_id',actor.id).eq('phase','pretest').limit(1)).data?.length);
        content=<>
          {guide ? <>
            {scene && <GuidedPractice key={subchapter.id} locale={loc} chapter={3} first={subchapter.position+1} cases={[scene]}/>}
            <SubchapterFacilitatorGuide monitoring={monitoring} lang={loc} moduleId={subchapter.id} objectives={en?subchapter.objectives_en??[]:subchapter.objectives_fil??[]}
            view={guideView} href={moduleHref} slidesContent={lessonCards} {...guide}/>
          </> : <>
            {mine && mine.counts.total>0 && <ProgressBar counts={mine.counts} state={mine.state} locale={loc} label={text(`Progreso sa ${title(subchapter)}`,`Progress in ${title(subchapter)}`)}/>}
            {chapter1Intro && hasBaseline && (viewer.isPreview
              ? <section className="rounded-xl border border-ink/15 p-5"><h2 className="mb-3 text-xl font-semibold">{text(`Panimula sa Aralin ${chapter1Intro.major_lesson}`,`Introduction to Major Lesson ${chapter1Intro.major_lesson}`)}</h2><NotesMarkdown markdown={en?chapter1Intro.body_en:chapter1Intro.body_fil}/></section>
              : <Chapter1MajorIntroduction intro={chapter1Intro} courseId={course.id} learnerId={actor.id} language={en?'en':'fil'}/>) }
            {lessonCards}
          </>}
        </>;
      } else {
        // Keep the existing pretest gate. Certified learners can review without retaking tests.
        const achieved=['certified','content_completed','failed_assessment'].includes(progress?.status??'');
        const pretestGate=!lessonOnly && !readOnly && (flags.course_sessions || (flags.chapter1_assessment_v2 &&
          program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1')) && !achieved;
        const chapter1Flow=facilitator && role==='assessor' && !viewer.isPreview && program.content_key==='bhw-reference-manual'
          && chapter.chapter_key==='chapter-1' && lesson.lesson_key==='communication-clarify';
        const flowView=chapter1Flow && view!=='lesson' ? (view==='run'?'run':'prepare') : null;
        const workspaceBase=`${base}/assessor/workspace`;
        const returnHref=chapter1Flow && returnTo && (()=>{try {
          const url=new URL(returnTo,'https://training.local');
          return url.origin==='https://training.local' && url.pathname===workspaceBase ? `${url.pathname}${url.search}` : undefined;
        } catch { return undefined; }})() || undefined;
        const context=returnHref?`&returnTo=${encodeURIComponent(returnHref)}`:'';
        const selectedLearner=selectedWorkspaceLearner(returnHref,programId);
        const observationUi=flowView && flags.assessor_flow_ui
          ?(await loadAssessorRollout(db,flags,chapter1BriefingIdentity(programId),{actor:{
            id:actor.id,role:actor.role,active:actor.status==='active',preview:viewer.isPreview,
          }})).uiVisible:false;
        const observationData=observationUi?await db.rpc('rpc_assessor_lesson_practice_context',{
          p_program_id:programId,p_lesson_id:lesson.id,p_bhw_user_id:selectedLearner,
        }):null;
        const observationContext=observationData&&!observationData.error
          ?parseLessonPracticeContext(observationData.data,programId,lesson.id,selectedLearner??undefined):null;
        const showGuide=facilitator && view!=='lesson';
        // The pretest check and the lesson content are independent reads, so
        // they share one round trip; the redirect still wins if it applies.
        // The learner's own pretest attempt is a cheap indexed read and settles
        // the gate for almost every lesson view, so the costly question-bank
        // RPC (~100 ms) runs only for learners who have not taken the pretest.
        const pretestRedirect=async():Promise<string|null>=>{
          if(!pretestGate)return null;
          const attempt=await db.from('course_test_attempts').select('id').eq('course_id',course.id)
            .eq('bhw_user_id',actor.id).eq('phase','pretest').maybeSingle();
          if(attempt.error)throw new Error('Unable to check assessment eligibility');
          if(attempt.data)return null;
          const bank=await db.rpc('rpc_course_test_bank_available',{p_course_ids:[course.id]});
          if(bank.error)throw new Error('Unable to check assessment eligibility');
          return bank.data?.length?loadAssessmentHref():null;
        };
        const [redirectTo,revisionResult,resumeResult,notes,activityNotes]=await Promise.all([
          pretestRedirect(),
          db.from('course_lesson_revisions').select('id,lesson_id,revision_key,content_hash,read_sections,slides,coverage,sources,assets,featured_asset_id,created_by,created_at')
            .eq('id',lesson.published_revision_id!).single<CourseLessonRevision>(),
          progress?db.from('course_lesson_resume').select('*').eq('course_progress_id',progress.id).eq('lesson_id',lesson.id).returns<CourseLessonResume[]>():Promise.resolve({data:[],error:null}),
          facilitator?loadLessonGuide(db,lesson.published_revision_id!):Promise.resolve(null),
          showGuide?db.from('course_module_facilitator_notes').select('activities').eq('module_id',subchapter.id).maybeSingle<Pick<CourseModuleFacilitatorNotes,'activities'>>():Promise.resolve({data:null,error:null}),
        ]);
        if(activityNotes.error)throw new Error('Unable to load activities');
        const {data:planSessions,error:planSessionsError}=flowView && flags.course_sessions
          ?await db.from('course_sessions').select('id,status,scheduled_at,plan_lesson_id')
            .eq('course_id',course.id).eq('facilitator_user_id',actor.id)
            .in('status',['draft','scheduled']).order('created_at',{ascending:false}).limit(40)
          :{data:[],error:null};
        if(planSessionsError)throw new Error('Unable to load session plans');
        if(redirectTo)redirect(redirectTo);
        crumbs.push({label:title(lesson)});
        heading=title(lesson); intro=readOnly&&!showGuide?text('Preview lamang — hindi sine-save ang progreso.','Preview only — progress is not saved.'):'';
        if(revisionResult.error || resumeResult.error || !revisionResult.data)throw new Error('Unable to load lesson');
        const revision=revisionResult.data;
        const featured=revision.featured_asset_id?revision.assets.find(a=>a.id===revision.featured_asset_id):undefined;
        const lessonIndex=own.findIndex(l=>l.id===lesson.id);
        const orderedLessons=(modules??[]).filter(m=>m.type!=='quiz')
          .flatMap(m=>(lessons??[]).filter(l=>l.module_id===m.id));
        const chapterLessonIndex=orderedLessons.findIndex(l=>l.id===lesson.id);
        const nextLesson=chapterLessonIndex<0?undefined:orderedLessons[chapterLessonIndex+1];
        const completionScope=readOnly?null:completionMilestoneOnSave(lesson,lessons??[],modules??[],done);
        const subchapterNumber=(modules??[]).filter(m=>m.type!=='quiz').findIndex(m=>m.id===subchapter.id)+1;
        const completionMilestone=completionScope?{
          scope:completionScope,
          number:completionScope==='chapter'?String(chapter.position+1):`${chapter.position+1}.${subchapterNumber}`,
        }:undefined;
        const adjacentHref=(id:string)=>`${moduleHref}/${id}${facilitator&&!showGuide?`?view=lesson${mode==='slides'?'&mode=slides':''}`:''}`;
        const lessonHref=(target:CourseLesson)=>`${chapterHref}/${target.module_id}/${target.id}${facilitator&&!showGuide?`?view=lesson${mode==='slides'?'&mode=slides':''}`:''}`;
        const tab=(active:boolean)=>`min-h-[44px] rounded-md px-4 py-2 font-medium ${active?'bg-primary text-on-primary':'border border-ink/20'}`;
        const checkpoint=chapter1Manual ? chapter1Checkpoints.find(group=>group.after_lesson_key===lesson.lesson_key) : undefined;
        content=<>
          {chapter1Intro && (viewer.isPreview
            ? <section className="rounded-xl border border-ink/15 p-5"><h2 className="mb-3 text-xl font-semibold">{text(`Panimula sa Aralin ${chapter1Intro.major_lesson}`,`Introduction to Major Lesson ${chapter1Intro.major_lesson}`)}</h2><NotesMarkdown markdown={en?chapter1Intro.body_en:chapter1Intro.body_fil}/></section>
            : <Chapter1MajorIntroduction intro={chapter1Intro} courseId={course.id} learnerId={actor.id} language={en?'en':'fil'}/>) }
          {facilitator && !chapter1Flow && <nav className="flex flex-wrap gap-2" aria-label={text('Paraan ng pagtingin','View')}>
            <Link prefetch={false} className={tab(showGuide)} aria-current={showGuide?'page':undefined} href={`${moduleHref}/${lesson.id}`}>{text('Gabay ng facilitator','Facilitator guide')}</Link>
            <Link prefetch={false} className={tab(!showGuide)} aria-current={!showGuide?'page':undefined} href={`${moduleHref}/${lesson.id}?view=lesson`}>{text('Nakikita ng BHW','As the BHW sees it')}</Link>
          </nav>}
          {flowView ? <Chapter1LessonFlow lang={loc} view={flowView} baseHref={`${moduleHref}/${lesson.id}`} returnHref={returnHref}
            lessonId={lesson.id} moduleId={subchapter.id}
            reviewedCriteria={observationContext?.criteria??[]}
            observeHref={observationContext?.learner&&observationContext.criteria.length>0&&selectedLearner
              ?observationHref(programId,lesson.id,selectedLearner,`${moduleHref}/${lesson.id}?view=${flowView}${context}`):undefined}
            sessions={(planSessions??[]).filter(s=>s.status==='scheduled'||s.plan_lesson_id===lesson.id)} planningEnabled={flags.course_sessions}
            notesMarkdown={notes?(en?notes.notes_en:notes.notes_fil):null} objectives={(en?lesson.objectives_en:lesson.objectives_fil)??[]}
            indicators={notes?.observation_indicators??[]} activities={lessonActivities(activityNotes.data?.activities??[],lesson.lesson_key)}/>
          : showGuide ? <>
            {featured && <section className="rounded-xl border border-ink/15 p-4 sm:p-6" aria-label={text('Panoorin','Watch')}>
              <p className="mb-1 text-sm font-semibold">{text('Panoorin','Watch')}</p>
              <LessonAssetFigure asset={featured} en={en}/>
            </section>}
            <LessonFacilitatorGuide lang={loc} activities={lessonActivities(activityNotes.data?.activities??[],lesson.lesson_key)} notesMarkdown={notes?(en?notes.notes_en:notes.notes_fil):null}
              indicators={notes?.observation_indicators??[]} objectives={(en?lesson.objectives_en:lesson.objectives_fil)??[]}/>
          </> : <ManualLesson reading={program.content_key!=='bhw-reference-manual' ? undefined
            : chapter.chapter_key==='chapter-2' ? chapter2Reading(lesson.lesson_key)
            : chapter.chapter_key==='chapter-3' ? chapter3Reading(lesson.lesson_key) : undefined} showManualReference={program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1'} storyQuestionHandoff={program.content_key==='bhw-reference-manual' && chapter.chapter_key==='chapter-1'} data={{title_fil:program.title_fil,title_en:program.title_en,chapters:[],lessons:[{...lesson,revision}],completed:completed??[],resumes:resumeResult.data??[]}}
          modules={[subchapter as CourseModule]} lessonId={lesson.id} baseHref={moduleHref} locale={en?'en':'fil'} readOnly={readOnly} lessonNumber={lessonIndex+1} lessonCount={own.length}
          returnHref={chapter1Flow?`${moduleHref}/${lesson.id}?view=run${context}`:facilitator?`${moduleHref}?view=slides`:undefined}
          initialMode={facilitator && mode==='slides'?'slides':undefined}
          nextLessonHref={nextLesson?lessonHref(nextLesson):undefined}
          completionMilestone={completionMilestone}
          translations={program.content_key==='bhw-reference-manual'?translationsForLesson({...lesson,revision},readOnly):undefined}
          narration={program.content_key==='bhw-reference-manual'?narrationForLesson(narrationManifest as ReferenceNarrationManifest,lesson.lesson_key,en?'en':'fil',revision.read_sections):undefined}/>}
          {!readOnly && flags.chapter1_assessment_v2 && chapter1Orientation.editorial_status==='approved' && checkpoint && done.has(lesson.id) &&
            <Link className="block rounded-md border border-ink/20 p-4 underline" href={`/courses/${course.id}/practice/${checkpoint.key}`}>
              {text('Opsyonal na maikling pagsasanay','Optional checkpoint practice')} · {checkpoint.key}</Link>}
          {previewChapter1 && checkpoint && <Link className="block rounded-md border border-ink/20 p-4 underline" href={`/courses/${course.id}/assessment/preview?phase=practice&group=${checkpoint.key}`}>
            {text('Silipin ang maikling pagsasanay','Preview checkpoint practice')} · {checkpoint.key}</Link>}
          {!readOnly && chapter1Manual && flags.chapter1_assessment_v2 && chapter1Orientation.editorial_status==='approved' &&
            <Link className="block underline" href={`/courses/${course.id}/learning-notes?scope=lesson:${lesson.lesson_key}`}>
              {text('Opsyonal na tala sa araling ito','Optional note for this lesson')}</Link>}
          <nav className="flex flex-wrap justify-between gap-4" aria-label={text('Paglipat ng aralin','Lesson navigation')}>
            {own[lessonIndex-1] && <Link prefetch={false} className="rounded border p-3" href={adjacentHref(own[lessonIndex-1].id)}>{text('← Nakaraang aralin','← Previous lesson')}</Link>}
            {nextLesson && <Link prefetch={false} className="rounded border p-3" href={lessonHref(nextLesson)}>{text('Susunod na aralin →','Next lesson →')}</Link>}
          </nav></>;
      }
    }
  }
  // Only the manual outline and Chapter 3 guide need its private study link.
  const staffChapter=role==='assessor' && actor.role==='assessor' && !viewer.isPreview &&
    program.content_key==='bhw-reference-manual' && (!chapter || chapter.chapter_key==='chapter-3')
    ? chapters?.find(c=>c.chapter_key==='chapter-3' && c.availability==='available' && c.course_id) : null;
  let chapter3Released=false;
  if(staffChapter){
    const {data,error}=await db.rpc('rpc_assessor_qualification_state',{p_chapter_id:staffChapter.id});
    chapter3Released=!error && !!chapter3Step(data);
  }
  return <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
    <Breadcrumbs items={crumbs}/>{headingContext
      ?<LessonPageHeading title={heading} context={headingContext} locale={loc} intro={intro}/>
      :<header><h1 className="text-2xl font-semibold sm:text-3xl">{heading}</h1>{intro&&<p className="mt-2 text-ink/70">{intro}</p>}</header>}
    {role==='assessor' && !viewer.isPreview && program.content_key==='bhw-reference-manual' && <aside className="rounded-xl border border-primary/30 p-4">
      <h2 className="font-semibold">{text('Pag-aaral para maging assessor','Study to become an assessor')}</h2>
      <p className="mt-1 text-sm">{text('Aralin ang buong kabanata at i-save ang sarili mong progreso. Hindi kailangan ng praktikal na pagtatasa ng ibang assessor.','Study the full chapter and save your own progress. No practical assessment by another assessor is required.')}</p>
      {chapter && <AssessorGuideAccessNotice chapter3Released={chapter3Released} programId={programId} chapterKey={chapter.chapter_key} locale={loc}/>}
      <div className="mt-3 flex flex-wrap gap-3">{chapters?.filter(c=>c.availability==='available' && c.course_id && (['chapter-1','chapter-2'].includes(c.chapter_key) || (c.chapter_key==='chapter-3' && chapter3Released))).map(c=><Link key={c.id} prefetch={false} className="rounded border px-4 py-3 underline" href={`${base}/assessor/${c.chapter_key}`}>{text('Pag-aralan: ','Study: ')}{title(c)}</Link>)}</div>
      {chapters?.some(c=>c.chapter_key==='chapter-1' && c.availability==='available' && c.course_id) &&
        <Link prefetch={false} className="mt-3 inline-block rounded border border-primary px-4 py-3 underline" href={`${base}/assessor/workspace`}>{text('Working area ng Kabanata 1','Chapter 1 working area')}</Link>}
    </aside>}
    {content}
  </div>;
}
