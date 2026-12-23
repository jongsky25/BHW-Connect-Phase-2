import blueprint from '../../../content/training/chapter3-core-competencies/chapter-blueprint.json';
import type {ChapterRequirements} from './readiness';
import type {OrientationState} from '@/components/elearning/assessor-orientation';

// This version must be installed separately with both private forms and the
// matching orientation. Publishing a learner course does not grant access.
export const chapter3Version = 'c3-assessor-v2';
export const chapter3Modules = blueprint.modules.map(m => ({
  module_key: m.module_key,
  title: {en: m.title_en, fil: m.title_fil},
  required_lesson_keys: m.lessons.map(l => l.lesson_key),
}));
const requirements: ChapterRequirements = {
  programKey: 'bhw-reference-manual', chapterKey: 'chapter-3', version: chapter3Version,
  requiredLessonIds: chapter3Modules.flatMap(m => m.required_lesson_keys.map(key => m.module_key+':'+key)),
  exams: [{id:'chapter-3:posttest', passingPercent:80}],
};
export const chapter3Study = {requirements, orientationAvailable:true};

// The existing qualification RPC omits orientation_version before the post-test.
export function chapter3Step(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null;
  const state = value as Record<string,unknown>;
  if (state.curriculum_version !== chapter3Version || state.rubric_version !== chapter3Version ||
      (state.orientation_version !== undefined && state.orientation_version !== chapter3Version)) return null;
  const step = state.next_step;
  if (typeof step !== 'string') return null;
  if (state.status === 'in_progress' && ['pretest','study','posttest'].includes(step)) return step;
  if (state.orientation_version !== chapter3Version) return null;
  if (state.status === 'active' && step === 'qualified') return step;
  return state.status === 'in_progress' && ['orientation_lessons','scoring_exercise','issue'].includes(step) ? step : null;
}

export function chapter3OrientationReady(step: string | null, state: OrientationState | null) {
  return !!step && ['orientation_lessons','scoring_exercise','issue','qualified'].includes(step) &&
    state?.ready === true && state.orientation_version === chapter3Version &&
    state.passing_count === 10 && state.lessons?.length === 6 && state.cases?.length === 12 &&
    state.cases.filter(c => c.critical === true).length === 6 &&
    state.cases.every((c,i) => c.id==='c3v2-case-'+String(i+1).padStart(2,'0') &&
      !('correct' in c) && !('reason' in c));
}
