import {createRoot} from 'react-dom/client';
import {ManualReference} from '@/components/elearning/chapter1-manual-reference';
import {ReadingSupport} from '@/components/elearning/chapter1-reading-support';
import {manualSource} from '@/lib/elearning/chapter1-manual-reference';
import {chapter2Reading} from '@/lib/elearning/chapter2-reading';
import {chapter3Reading} from '@/lib/elearning/chapter3-reading';
import '@/app/globals.css';
const params = new URLSearchParams(location.search);
const locale = params.get('locale') ?? 'en';
document.documentElement.lang = locale;
const chapter3 = params.get('chapter') === '3';
const reading = (chapter3 ? chapter3Reading : chapter2Reading)(params.get('lesson')!)!;
createRoot(document.getElementById('app')!).render(<main className="mx-auto max-w-3xl p-4">
  <h1>Chapter {chapter3 ? 3 : 2}</h1>
  <ReadingSupport locale={locale} entries={[reading.term]}/>
  <ManualReference locale={locale} reference={{source:manualSource, sections:reading.sections,partialSupport:false}} topicPages={reading.topicPages}/>
</main>);
