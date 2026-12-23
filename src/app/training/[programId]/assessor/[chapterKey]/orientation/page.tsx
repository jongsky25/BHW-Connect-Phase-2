import {chapter3OrientationReady,chapter3Step} from '@/lib/assessor/chapter3-study';
import {notFound,redirect} from 'next/navigation';
import {getLocale} from 'next-intl/server';
import {getViewer} from '@/lib/auth/viewer';
import {getRequestFeatureFlags} from '@/lib/supabase/request';
import {createClient} from '@/lib/supabase/server';
import {AssessorOrientation,type OrientationState} from '@/components/elearning/assessor-orientation';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {chapter1OrientationContext} from '@/lib/assessor/orientation-context';
import {loadAssessorRollout} from '@/lib/assessor/load-rollout';
import {chapter1BriefingIdentity} from '@/lib/assessor/briefing';
import {loadBriefingState} from '@/lib/assessor/load-briefing';

export default async function OrientationPage({params}:{params:Promise<{programId:string;chapterKey:string}>}) {
  const [{programId,chapterKey},viewer,flags,locale]=await Promise.all([params,getViewer(),getRequestFeatureFlags(),getLocale()]);
  if(!viewer.appUser || viewer.appUser.status!=='active')redirect('/login');
  if(!flags.elearning || viewer.role!=='assessor' || viewer.appUser.role!=='assessor' || viewer.isPreview)redirect('/home');
  if(chapterKey!=='chapter-1'&&chapterKey!=='chapter-2'&&chapterKey!=='chapter-3')notFound();
  const db=await createClient();
  const [{data:program,error:programError},{data:chapter,error:chapterError}]=await Promise.all([
    db.from('training_programs').select('id').eq('id',programId).eq('content_key','bhw-reference-manual').eq('status','published').maybeSingle(),
    db.from('training_program_chapters').select('id').eq('program_id',programId).eq('chapter_key',chapterKey).eq('availability','available').maybeSingle(),
  ]);
  if(programError||chapterError)throw new Error('Unable to load assessor orientation');
  if(!program||!chapter)notFound();
  let step=null;
  if(chapterKey==='chapter-3'){
    const check=await db.rpc('rpc_assessor_qualification_state',{p_chapter_id:chapter.id});
    if(check.error)throw new Error('Unable to load Chapter 3 qualification status');
    step=chapter3Step(check.data);
    if(!step)notFound();
    if(['pretest','study','posttest'].includes(step))redirect(`/training/${programId}/assessor/chapter-3`);
  }
  const revised=chapterKey==='chapter-1' && flags.assessor_flow_ui
    ? (await loadAssessorRollout(db,flags,chapter1BriefingIdentity(programId),{actor:{
      id:viewer.appUser.id,role:viewer.appUser.role,active:true,preview:viewer.isPreview,
    }})).uiVisible : false;
  if(revised) {
    const acknowledgement=await loadBriefingState(db,programId,viewer.appUser.id);
    if(!acknowledgement?.acknowledgedAt)redirect(`/training/${programId}/assessor/chapter-1/briefing`);
  }
  const {data,error}=await db.rpc('rpc_assessor_orientation_state',{p_chapter_id:chapter.id});
  if(error)throw new Error('Unable to load assessor orientation');
  const state=data as OrientationState;
  if(chapterKey==='chapter-3'&&!chapter3OrientationReady(step,state))notFound();
  const chapterHref=`/training/${programId}/assessor/${chapterKey}`;
  const chapterLabel=chapterKey==='chapter-1'?{fil:'Kabanata I',en:'Chapter I'}:chapterKey==='chapter-2'?{fil:'Kabanata II',en:'Chapter II'}:{fil:'Kabanata III',en:'Chapter III'};
  return <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
    <Breadcrumbs items={[{label:'BHW Reference Manual',href:`/training/${programId}`},{label:chapterLabel[locale==='en'?'en':'fil'],href:chapterHref},{label:locale==='en'?'Scoring orientation':'Oryentasyon sa pagmamarka'}]}/>
    <AssessorOrientation chapterId={chapter.id} chapterHref={chapterHref} chapterLabel={chapterLabel} locale={locale} initial={state}
      chapter1Context={revised?chapter1OrientationContext(state):undefined}/>
  </main>;
}
