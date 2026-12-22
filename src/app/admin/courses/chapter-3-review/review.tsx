import 'server-only';
import Link from 'next/link';
import draft from '../../../../../content/assessor/chapter-3-assessment.draft.json';
import blueprint from '../../../../../content/training/chapter3-core-competencies/chapter-blueprint.json';

type Language = 'en' | 'fil';
const ratings = {
  kaya_na: {en:'Independent', fil:'Kaya na'},
  kailangan_practice: {en:'Needs practice', fil:'Kailangan pa ng pagsasanay'},
  hindi_pa: {en:'Not yet', fil:'Hindi pa'},
};
const card = 'space-y-4 rounded-xl border border-ink/20 bg-surface p-4 sm:p-6';
const toggle = 'min-h-11 cursor-pointer py-3 font-semibold text-primary underline';
const link = 'inline-flex min-h-11 items-center py-2 font-medium text-primary underline';

// This is rendered on the server for a single authorised review request.
export function Chapter3Review({lang, unit}: {lang: Language; unit: number}) {
  const t = (en: string, fil: string) => lang === 'en' ? en : fil;
  const href = (index: number, language = lang) => `/admin/courses/chapter-3-review?unit=${index}&lang=${language}`;
  const current = blueprint.modules[unit-1];
  const items = draft.questions.filter(q => current.lessons.some(l => l.code === q.lesson));
  const orientation = draft.orientation;
  const scene = orientation.cases.find(c => current.lessons.some(l => l.code === c.lesson))!;
  const total = draft.questions.length;
  const minimum = Math.ceil(total * draft.passing_percent / 100);
  const critical = orientation.cases.filter(c => c.critical).length;
  function source(code: string) {
    const lesson = current.lessons.find(l => l.code === code)!;
    return <p className="text-sm leading-relaxed text-ink/80">
      {code} · {lesson[`title_${lang}`]}<br/>
      {t('Manual PDF pages','Mga pahina sa PDF ng manual')} {lesson.source_pages.R.join(', ')}
      {' · '}{t('Facilitator guide PDF pages','Mga pahina sa PDF ng gabay')} {lesson.source_pages.F.join(', ')}
    </p>;
  }
  return <section aria-labelledby="chapter3-draft" lang={lang} className="mx-auto max-w-3xl space-y-5 break-words leading-relaxed">
    <div className="flex flex-wrap justify-between gap-x-4">
      <Link className={link} prefetch={false} href="/admin/courses">← {t('Courses','Mga kurso')}</Link>
      <Link className={link} prefetch={false} href={href(unit, lang==='en' ? 'fil' : 'en')}>{t('Basahin sa Filipino','Read in English')}</Link>
    </div>
    <header className="space-y-3">
      <p className="text-sm font-semibold text-primary">{t('Review examples','Mga halimbawa para sa pagsusuri')} · {draft.version}</p>
      <h1 id="chapter3-draft" className="text-2xl font-bold">{t('Chapter 3 assessment review','Pagsusuri ng pagsusulit sa Kabanata 3')}</h1>
      <p>{t('Check the two questions and the assessor case in each unit. Compare both languages and flag unclear wording, unsafe advice or a scoring mismatch by lesson number.',
        'Suriin ang dalawang tanong at kaso ng assessor sa bawat bahagi. Ihambing ang dalawang wika. Tukuyin ang numero ng aralin kung may malabo, mapanganib o maling pagmamarka.')}</p>
      <p className="border-l-4 border-primary pl-3">{t('These examples and answers are public in the project repository. Use a separate form for qualification. This review has no effect on scores or certificates.',
        'Pampubliko sa repository ng proyekto ang mga halimbawa at sagot. Gumamit ng hiwalay na pagsusulit para sa kwalipikasyon. Walang epekto ang pagsusuring ito sa marka o sertipiko.')}</p>
    </header>
    <details className={card}>
      <summary className={toggle}>{t('Proposed scoring and assessor orientation','Mungkahing pagmamarka at oryentasyon ng assessor')}</summary>
      <p>{t(`The diagnostic pretest has no passing score. After all 65 lessons, the proposed assessor post-test requires ${draft.passing_percent}% (${minimum} of ${total} correct).`,
        `Walang pasadong marka sa paunang pagsusulit. Matapos ang 65 aralin, kailangan sa mungkahing pangwakas na pagsusulit ng assessor ang ${draft.passing_percent}% (${minimum} tamang sagot sa ${total}).`)}</p>
      <p>{t(`Proposed orientation pass requires ${orientation.passing_count} of ${orientation.cases.length} correct ratings, including all ${critical} critical cases. Supervised skills demonstration is separate.`,
        `Sa mungkahing oryentasyon, kailangan ang ${orientation.passing_count} tamang marka sa ${orientation.cases.length}, kasama ang lahat ng ${critical} na kritikal na kaso. Hiwalay ang pagpapakita ng kasanayan sa tagapagsanay.`)}</p>
      {orientation.lessons.map((lesson,i) => <section key={lesson.id}>
        <h2 className="font-semibold">{i+1}. {lesson.title[lang]}</h2>
        {lesson.body.map((p,j) => <p key={j}>{p[lang]}</p>)}
      </section>)}
    </details>
    <nav aria-label={t('Subchapters','Mga bahagi')} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {blueprint.modules.map((m,i) => <Link key={m.code} href={href(i+1)} prefetch={false}
        aria-current={unit===i+1 ? 'page' : undefined}
        className="flex min-h-11 items-center justify-center rounded-lg border border-ink/30 font-medium aria-[current=page]:bg-primary aria-[current=page]:text-on-primary">{m.code}</Link>)}
    </nav>
    <h2 className="text-xl font-semibold">{current.code} · {current[`title_${lang}`]}</h2>
    {items.map((q,i) => <article className={card} key={q.lesson}>
      <h3 className="font-semibold">{t('Question','Tanong')} {i+1} · {q.prompt[lang]}</h3>
      <ol className="list-[upper-alpha] space-y-2 pl-7">{q.options.map((o,j) => <li key={j}>{o[lang]}</li>)}</ol>
      <details>
        <summary className={toggle}>{t('Check answer and reasoning','Suriin ang sagot at dahilan')}</summary>
        <p className="font-semibold">{String.fromCharCode(65+q.correct_option_index)}. {q.options[q.correct_option_index][lang]}</p>
        <p>{q.reason[lang]}</p>
      </details>
      {source(q.lesson)}
    </article>)}
    <article className={card}>
      <h3 className="font-semibold">{t('Assessor case','Kaso ng assessor')} {scene.critical && <span className="text-danger">· {t('Critical','Kritikal')}</span>}</h3>
      <p>{scene.case[lang]}</p>
      <details>
        <summary className={toggle}>{t('Compare the three rating levels','Ihambing ang tatlong antas ng pagmamarka')}</summary>
        <dl className="space-y-3">{(Object.keys(ratings) as (keyof typeof ratings)[]).map(key =>
          <div key={key}><dt className="font-semibold">{ratings[key][lang]}</dt><dd>{scene.anchor.levels[`${key}_${lang}`]}</dd></div>)}</dl>
      </details>
      <details>
        <summary className={toggle}>{t('Check proposed rating','Suriin ang mungkahing marka')}</summary>
        <p className="font-semibold">{ratings[scene.correct as keyof typeof ratings][lang]}</p>
        <p>{scene.reason[lang]}</p>
      </details>
      {source(scene.lesson)}
    </article>
    <nav className="flex flex-wrap justify-between gap-2" aria-label={t('Continue review','Ipagpatuloy ang pagsusuri')}>
      {unit>1 && <Link className={link} prefetch={false} href={href(unit-1)}>← {t('Previous','Nakaraan')} 3.{unit-1}</Link>}
      {unit<blueprint.modules.length && <Link className={link} prefetch={false} href={href(unit+1)}>{t('Next','Susunod')} 3.{unit+1} →</Link>}
    </nav>
  </section>;
}
