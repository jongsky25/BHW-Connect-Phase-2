"use client";

import {useRouter} from 'next/navigation';
import {TrainingConnectionNotice} from './training-connection-notice';
import type {ManualSection} from '@/lib/elearning/chapter1-manual-reference';
import {manualSource} from '@/lib/elearning/chapter1-manual-reference';
import {Chapter1ManualReference, ManualReference} from './chapter1-manual-reference';
import {Chapter1ReadingSupport, ReadingSupport} from './chapter1-reading-support';
import {LessonReadingTools} from './lesson-reading-tools';
import {LessonCompletionGuide} from './lesson-completion-guide';
import {ReferenceLessons, type ReferenceData} from './reference-lessons';
import type {CourseModule,LessonModality} from '@/lib/elearning/types';
import type {LessonNarration} from '@/lib/elearning/reference-narration';
import type {LessonTranslation} from '@/lib/elearning/lesson-translation';
import {createClient} from '@/lib/supabase/client';

export function ManualLesson({data,modules,lessonId,baseHref,returnHref,locale,readOnly,lessonNumber,lessonCount,narration,translations,nextLessonHref,initialMode,assessorChapterId,completionMilestone,storyQuestionHandoff,reading,showManualReference=false}:{
  reading?: {term: {label: string; en: string; fil: string}; sections: ManualSection[]; topicPages?: number[]};
  showManualReference?:boolean;
  assessorChapterId?:string;
  storyQuestionHandoff?:boolean;
  data:ReferenceData; modules:CourseModule[]; lessonId:string; baseHref:string; locale:string; readOnly:boolean;
  lessonNumber:number; lessonCount:number; narration?:LessonNarration; nextLessonHref?:string; initialMode?:LessonModality; returnHref?:string;
  completionMilestone?:{scope:'subchapter'|'chapter';number:string};
  translations?:LessonTranslation[];
}) {
  const router=useRouter();
  const referenceLesson = showManualReference ? data.lessons.find(lesson => lesson.id === lessonId) : undefined;
  return <><TrainingConnectionNotice locale={locale} readOnly={readOnly}/>{reading && <>
    <ReadingSupport key={lessonId} locale={locale} entries={[reading.term]}/>
    <ManualReference key={lessonId} locale={locale} reference={{source:manualSource, partialSupport:false, sections:reading.sections}} topicPages={reading.topicPages}/>
  </>}{referenceLesson&&<>
    <Chapter1ReadingSupport key={`words-${lessonId}`} lessonKey={referenceLesson.lesson_key} locale={locale}/>
    <Chapter1ManualReference key={lessonId} lessonKey={referenceLesson.lesson_key} locale={locale}/>
  </>}{!readOnly&&<LessonCompletionGuide locale={locale}/>}<LessonReadingTools key={lessonId} locale={locale}><ReferenceLessons key={lessonId} {...data} modules={modules} initialLessonId={lessonId}
    lessonBaseHref={baseHref} returnHref={returnHref} locale={locale} readOnly={readOnly} lessonNumber={lessonNumber} lessonCount={lessonCount} initialMode={initialMode}
    nextLessonHref={nextLessonHref} completionMilestone={completionMilestone} storyQuestionHandoff={storyQuestionHandoff}
    narration={narration?{[lessonId]:narration}:undefined}
    translations={translations}
    onResume={async value=>{
      if(readOnly)return;
      const {error}=await createClient().rpc(assessorChapterId?'rpc_assessor_lesson_resume':'rpc_course_lesson_resume',{
        ...(assessorChapterId?{p_chapter_id:assessorChapterId}:{}),
        p_lesson_id:value.lesson_id,p_revision_id:value.revision_id,p_modality:value.modality,
        p_language:value.language,p_position_key:value.position_key,p_concept_id:value.concept_id,
      });
      if(error)throw error;
    }}
    onComplete={async lesson=>{
      if(readOnly)return;
      const {error}=await createClient().rpc(assessorChapterId?'rpc_assessor_lesson_complete':'rpc_course_lesson_complete',{...(assessorChapterId?{p_chapter_id:assessorChapterId}:{}),p_lesson_id:lesson.id,p_revision_id:lesson.revision.id});
      if(error)throw error;
      router.refresh();
    }}/></LessonReadingTools></>
}
