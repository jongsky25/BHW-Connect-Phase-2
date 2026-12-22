import 'server-only';
import unit1 from '../../../../../content/training/chapter3-core-competencies/drafts/01-primary-care-services-and-navigation/competency.json';
import unit2 from '../../../../../content/training/chapter3-core-competencies/drafts/02-barangay-health-promotion-officer/competency.json';
import unit3 from '../../../../../content/training/chapter3-core-competencies/drafts/03-priority-area-1-move-more-eat-right/competency.json';
import unit4 from '../../../../../content/training/chapter3-core-competencies/drafts/04-priority-area-2-be-clean-live-sustainably/competency.json';
import unit5 from '../../../../../content/training/chapter3-core-competencies/drafts/05-priority-area-3-get-vaccinated/competency.json';
import unit6 from '../../../../../content/training/chapter3-core-competencies/drafts/06-priority-area-4-avoid-tobacco-alcohol-and-drugs/competency.json';
import unit7 from '../../../../../content/training/chapter3-core-competencies/drafts/07-priority-area-5-care-for-yourself-care-for-other/competency.json';
import unit8 from '../../../../../content/training/chapter3-core-competencies/drafts/08-priority-area-6-practice-safe-sex/competency.json';
import unit9 from '../../../../../content/training/chapter3-core-competencies/drafts/09-priority-area-7-do-no-harm-put-safety-first/competency.json';
import unit10 from '../../../../../content/training/chapter3-core-competencies/drafts/10-monitor-health-status/competency.json';
import unit11 from '../../../../../content/training/chapter3-core-competencies/drafts/11-household-profiling-and-target-lists/competency.json';
import unit12 from '../../../../../content/training/chapter3-core-competencies/drafts/12-bhs-equipment-supplies-and-records/competency.json';

// Use the authored observation indicators directly. Only the selected
// unit's rubric is rendered, after the super-admin check.
export const rubrics = {
  '01-primary-care-services-and-navigation': unit1.observation_indicators,
  '02-barangay-health-promotion-officer': unit2.observation_indicators,
  '03-priority-area-1-move-more-eat-right': unit3.observation_indicators,
  '04-priority-area-2-be-clean-live-sustainably': unit4.observation_indicators,
  '05-priority-area-3-get-vaccinated': unit5.observation_indicators,
  '06-priority-area-4-avoid-tobacco-alcohol-and-drugs': unit6.observation_indicators,
  '07-priority-area-5-care-for-yourself-care-for-other': unit7.observation_indicators,
  '08-priority-area-6-practice-safe-sex': unit8.observation_indicators,
  '09-priority-area-7-do-no-harm-put-safety-first': unit9.observation_indicators,
  '10-monitor-health-status': unit10.observation_indicators,
  '11-household-profiling-and-target-lists': unit11.observation_indicators,
  '12-bhs-equipment-supplies-and-records': unit12.observation_indicators,
};
