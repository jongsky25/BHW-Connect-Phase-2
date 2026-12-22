import passages from './chapter2-passages.json';
import {type ManualSection} from './chapter1-manual-reference';

// Resolve one lesson on the server. Never send the chapter inventory to the reader.
type Entry = [section: string, label: string, fil: string, en: string];
const lessons: Record<string, Entry> = {
  'prepare-a-response': ['2.1', 'Permission', 'Pahintulot. Magtanong muna kung puwedeng makipag-usap at igalang ang sagot.', 'Ask whether the person is willing to talk and respect their answer.'],
  'listen-and-clarify': ['2.1', 'Summarize', 'Ibuod. Sabihin sa sarili mong salita ang pangunahing narinig mo at itanong kung tama ito.', 'Repeat the main concern in your own words and check that you understood.'],
  'agree-the-next-step': ['2.1', 'Follow-up', 'Balikan ang napag-usapan. Linawin kung sino ang kikilos at kailan kayo muling mag-uusap.', 'Agree on who will act and when you will check back together.'],
  'report-and-reflect': ['2.1', 'Handover', 'Pagpasa ng mahahalagang detalye sa tamang kasamahan para maituloy ang tulong.', 'Share the necessary facts with the appropriate colleague so support can continue.'],
};

export function chapter2Reading(key: string) {
  if (!Object.hasOwn(lessons, key)) return undefined;
  const [section, label, fil, en] = lessons[key];
  return {term: {label, fil, en}, section: (passages as Record<string, ManualSection>)[section]};
}
