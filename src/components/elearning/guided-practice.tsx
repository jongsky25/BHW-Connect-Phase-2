'use client';

import {useState} from 'react';

type Pair = [string, string];
export type PracticeCase = {scene: Pair; options: [Pair, Pair]; correct: 0 | 1; why: Pair};

export function GuidedPractice({locale, chapter, first = 1, cases}: {
  locale: string; chapter: 2 | 3; first?: number; cases: PracticeCase[];
}) {
  const [choices, setChoices] = useState<Record<number, number>>({});
  const t = (pair: Pair) => pair[locale === 'en' ? 0 : 1];
  const done = cases.filter((scene, i) => scene.correct === choices[i]).length;
  return <details className="min-w-0 break-words rounded-xl border border-ink/20 p-4">
    <summary className="cursor-pointer py-3 font-semibold">{t([`Chapter ${chapter} guided practice`, `Gabay sa pagsasanay sa Kabanata ${chapter}`])}</summary>
    <p>{t(['Try each fictional scene. Answers stay on this page only. This gives no training or qualification credit.', 'Subukan ang bawat kathang-isip na sitwasyon. Dito lang mananatili ang mga sagot. Walang puntos sa pagsasanay o kwalipikasyon.'])}</p>
    <p className="my-3 font-semibold" aria-live="polite">{t(['Reviewed','Nasuri'])} {done}/{cases.length}</p>
    {cases.map((scene, i) => <fieldset key={i} className="my-5 min-w-0 border-t border-ink/20">
      <legend className="max-w-full font-medium">{chapter}.{first+i} · {t(scene.scene)}</legend>
      {scene.options.map((choice, j) => <label key={j} className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
        <input type="radio" name={`practice-${chapter}-${first+i}`} checked={choices[i] === j} onChange={() => setChoices({...choices,[i]:j})}/>
        {t(choice)}
      </label>)}
      {choices[i] !== undefined && <p role="status" className="rounded-lg bg-ink/5 p-3">
        <strong>{choices[i] === scene.correct ? t(['Correct.','Tama.']) : t(['Try again.','Subukan muli.'])}</strong> {t(scene.why)}
      </p>}
    </fieldset>)}
    <button type="button" className="min-h-11 underline" onClick={() => setChoices({})}>{t(['Start over','Ulitin'])}</button>
  </details>;
}
