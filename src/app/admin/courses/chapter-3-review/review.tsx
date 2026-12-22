import 'server-only';
import Link from 'next/link';
import {reviewAnchor, reviewHref, reviewPath} from '@/lib/spot-feedback/chapter3-review';
import draft from './chapter-3-assessment.draft.json';
import blueprint from '../../../../../content/training/chapter3-core-competencies/chapter-blueprint.json';
import {rubrics} from './rubrics';
import examples from './needs-practice.draft.json';

type Language = 'en' | 'fil';
type Props = {lang: Language; unit: number; compare?: boolean; feedback?: boolean};
const ratings = {
  kaya_na: {en:'Independent', fil:'Kaya na'},
  kailangan_practice: {en:'Needs practice', fil:'Kailangan pa ng pagsasanay'},
  hindi_pa: {en:'Not yet', fil:'Hindi pa'},
};
const card = 'scroll-mt-24 space-y-4 rounded-xl border border-ink/20 bg-surface p-4 sm:p-6 target:ring-2 target:ring-primary';
const toggle = 'min-h-11 cursor-pointer py-3 font-semibold text-primary underline';
const link = 'inline-flex min-h-11 items-center py-2 font-medium text-primary underline';
const orientation = draft.orientation;
const covered = new Set([...draft.questions, ...orientation.cases].map(item => item.lesson));
const lessonCount = blueprint.modules.reduce((n, m) => n + m.lessons.length, 0);
const critical = orientation.cases.filter(c => c.critical);
const total = draft.questions.length;
const minimum = Math.ceil(total * draft.passing_percent / 100);
const itemKey = (kind: 'question' | 'case' | 'lesson', code: string) => kind + '-' + code.replaceAll('.', '-');

// Render only this unit on the server. The controls and answer disclosures
// remain shared across both languages, including on narrow screens.
export function Chapter3Review({lang, unit, compare = false, feedback = false}: Props) {
  const t = (en: string, fil: string) => lang === 'en' ? en : fil;
  const other = lang === 'en' ? 'fil' : 'en';
  const href = (index: number, language = lang) => reviewHref(index, language, compare);
  const anchor = (key: string, index = unit) => reviewAnchor(draft.version, index, lang, compare, key);
  const current = blueprint.modules[unit-1];
  const items = draft.questions.filter(q => current.lessons.some(l => l.code === q.lesson));
  const scene = orientation.cases.find(c => current.lessons.some(l => l.code === c.lesson))!;
  const indicators = rubrics[current.module_key as keyof typeof rubrics];
  const spot = (key: string, label: string) => ({
    id: anchor(key), 'data-spot-label': `${draft.version} · ${label}`,
  });

  function languages(render: (language: Language) => React.ReactNode) {
    if (!compare) return render(lang);
    return <div className="grid gap-4 sm:grid-cols-2">
      {[lang, other].map(language => <div key={language} lang={language} className="min-w-0 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-ink/70">{language === 'en' ? 'English' : 'Filipino'}</p>
        {render(language as Language)}
      </div>)}
    </div>;
  }

  function levels(values: typeof scene.anchor.levels, lessonCode: string) {
    const example = examples[lessonCode as keyof typeof examples];
    return <dl className="space-y-4">{(Object.keys(ratings) as (keyof typeof ratings)[]).map(key =>
      <div key={key}>
        <dt className="font-semibold">{ratings[key][lang]}{compare && <span lang={other}> · {ratings[key][other]}</span>}</dt>
        <dd>{languages(language => <>
          <p>{values[`${key}_${language}`]}</p>
          {key==='kailangan_practice' && <p className="mt-2 border-l-2 border-primary/50 pl-3">
            <strong>{language==='en' ? 'Draft example' : 'Mungkahing halimbawa'}</strong>
            {' · '}{example[language]}
          </p>}
        </>)}</dd>
      </div>)}</dl>;
  }

  function source(code: string) {
    const lesson = current.lessons.find(l => l.code === code)!;
    return <p className="text-sm leading-relaxed text-ink/80">
      {code} · {lesson[`title_${lang}`]}{compare && <span lang={other}> · {lesson[`title_${other}`]}</span>}<br/>
      {t('Manual PDF pages','Mga pahina sa PDF ng manual')} {lesson.source_pages.R.join(', ')}
      {' · '}{t('Facilitator guide PDF pages','Mga pahina sa PDF ng gabay')} {lesson.source_pages.F.join(', ')}
    </p>;
  }

  return <section aria-labelledby="chapter3-draft" lang={lang} className="mx-auto max-w-3xl space-y-5 break-words leading-relaxed">
    <div className="flex flex-wrap justify-between gap-x-4">
      <Link className={link} prefetch={false} href="/admin/courses">← {t('Courses','Mga kurso')}</Link>
      <Link className={link} prefetch={false} href={href(unit, other)}>{t('Basahin sa Filipino','Read in English')}</Link>
    </div>
    <header className="space-y-3">
      <p className="text-sm font-semibold text-primary">{t('Review examples','Mga halimbawa para sa pagsusuri')} · {draft.version}</p>
      <h1 id="chapter3-draft" className="text-2xl font-bold">{t('Chapter 3 assessment review','Pagsusuri ng pagsusulit sa Kabanata 3')}</h1>
      <p>{t('Check the two questions and the assessor case in each unit. Compare the wording and ratings with the observation criteria.',
        'Suriin ang dalawang tanong at kaso ng assessor sa bawat bahagi. Ihambing ang pagkakasulat at mga marka sa pamantayan ng obserbasyon.')}</p>
      <p className="border-l-4 border-primary pl-3">{t('These examples and answers are public in the project repository. Use a separate form for qualification. This review has no effect on scores or certificates.',
        'Pampubliko sa repository ng proyekto ang mga halimbawa at sagot. Gumamit ng hiwalay na pagsusulit para sa kwalipikasyon. Walang epekto ang pagsusuring ito sa marka o sertipiko.')}</p>
      <div className="flex flex-wrap items-center gap-x-5">
        <Link className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 font-semibold text-on-primary"
          prefetch={false} href={reviewHref(unit,lang,!compare)}>
          {compare ? t('English only','Filipino lamang') : t('Compare both languages','Ihambing ang dalawang wika')}
        </Link>
        {feedback && <Link className={link} prefetch={false} href={`/admin/feedback?path=${encodeURIComponent(reviewPath)}`}>
          {t('Review comments','Mga komento sa pagsusuri')}
        </Link>}
      </div>
      {feedback && <p className="text-sm text-ink/80">{t(
        'Use the page comment tool and tap the item to flag a concern. Admins can read comments. Omit personal details and private exam content.',
        'Gamitin ang komento sa pahina at pindutin ang bahaging may problema. Mababasa ng mga admin ang puna. Huwag isama ang personal na detalye o pribadong tanong sa pagsusulit.')}</p>}
    </header>
    <details className={card} {...spot('scoring',t('Scoring and orientation','Pagmamarka at oryentasyon'))}>
      <summary className={toggle}>{t('Proposed scoring and assessor orientation','Mungkahing pagmamarka at oryentasyon ng assessor')}</summary>
      {languages(language => <>
        <p>{language === 'en'
          ? `The diagnostic pretest has no passing score. After all ${lessonCount} lessons, the proposed assessor post-test requires ${draft.passing_percent}% (${minimum} of ${total} correct).`
          : `Walang pasadong marka sa paunang pagsusulit. Matapos ang ${lessonCount} aralin, kailangan sa mungkahing pangwakas na pagsusulit ng assessor ang ${draft.passing_percent}% (${minimum} tamang sagot sa ${total}).`}</p>
        <p>{language === 'en'
          ? `Proposed orientation pass requires ${orientation.passing_count} of ${orientation.cases.length} correct ratings, including all ${critical.length} critical cases. Supervised skills demonstration is separate.`
          : `Sa mungkahing oryentasyon, kailangan ang ${orientation.passing_count} tamang marka sa ${orientation.cases.length}, kasama ang lahat ng ${critical.length} na kritikal na kaso. Hiwalay ang pagpapakita ng kasanayan sa tagapagsanay.`}</p>
        {orientation.guide.map((p,i) => <p key={i}>{p[language]}</p>)}
      </>)}
      {orientation.lessons.map((lesson,i) => <section key={lesson.id}>
        {languages(language => <>
          <h2 className="font-semibold">{i+1}. {lesson.title[language]}</h2>
          {lesson.body.map((p,j) => <p key={j}>{p[language]}</p>)}
        </>)}
      </section>)}
    </details>
    <nav aria-label={t('Subchapters','Mga bahagi')} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {blueprint.modules.map((m,i) => <Link key={m.code} href={href(i+1)} prefetch={false}
        aria-current={unit===i+1 ? 'page' : undefined}
        className="flex min-h-11 items-center justify-center rounded-lg border border-ink/30 font-medium aria-[current=page]:bg-primary aria-[current=page]:text-on-primary">{m.code}</Link>)}
    </nav>
    <nav aria-labelledby="critical-cases" className="flex flex-wrap items-center gap-x-4">
      <h2 id="critical-cases" className="font-semibold">{t('Critical cases','Mga kritikal na kaso')}</h2>
      {critical.map(c => {
        const index = Number(c.lesson.split('.')[1]);
        return <Link className={link} prefetch={false} key={c.id}
          href={href(index)+'#'+anchor(itemKey('case',c.lesson),index)}>{c.lesson}</Link>;
      })}
    </nav>
    <h2 className="text-xl font-semibold">{current.code} · {current[`title_${lang}`]}</h2>
    <a className={link} href="#coverage">{t('Check lesson coverage and criteria','Suriin ang saklaw at pamantayan ng mga aralin')} ↓</a>
    {items.map((q,i) => <article className={card} key={q.lesson}
      {...spot(itemKey('question',q.lesson),t('Question','Tanong')+' '+q.lesson)}>
      <h3 className="font-semibold">{t('Question','Tanong')} {i+1} · {q.lesson}</h3>
      {languages(language => <>
        <p className="font-medium">{q.prompt[language]}</p>
        <ol className="list-[upper-alpha] space-y-2 pl-7">{q.options.map((o,j) => <li key={j}>{o[language]}</li>)}</ol>
      </>)}
      <details>
        <summary className={toggle}>{t('Check answer and reasoning','Suriin ang sagot at dahilan')}</summary>
        {languages(language => <>
          <p className="font-semibold">{String.fromCharCode(65+q.correct_option_index)}. {q.options[q.correct_option_index][language]}</p>
          <p>{q.reason[language]}</p>
        </>)}
      </details>
      {source(q.lesson)}
    </article>)}
    <article key={scene.id} className={card} {...spot(itemKey('case',scene.lesson),t('Assessor case','Kaso ng assessor')+' '+scene.lesson)}>
      <h3 className="font-semibold">{t('Assessor case','Kaso ng assessor')} · {scene.lesson} {scene.critical && <span className="text-danger">· {t('Critical','Kritikal')}</span>}</h3>
      {languages(language => <p>{scene.case[language]}</p>)}
      <details>
        <summary className={toggle}>{t('Compare the three rating levels','Ihambing ang tatlong antas ng pagmamarka')}</summary>
        {levels(scene.anchor.levels, scene.lesson)}
      </details>
      <details>
        <summary className={toggle}>{t('Check proposed rating','Suriin ang mungkahing marka')}</summary>
        {languages(language => <>
          <p className="font-semibold">{ratings[scene.correct as keyof typeof ratings][language]}</p>
          <p>{scene.reason[language]}</p>
        </>)}
      </details>
      {source(scene.lesson)}
    </article>
    <section id="coverage" className="scroll-mt-24 space-y-3">
      <h2 className="text-xl font-semibold">{t('Lesson coverage and criteria','Saklaw at pamantayan ng mga aralin')}</h2>
      <p>{t(
        `Questions and scoring cases cover ${covered.size} of ${lessonCount} lessons. Each lesson has three draft rating levels and an example of a follow-up that needed a reminder.`,
        `Saklaw ng mga tanong at kaso ang ${covered.size} sa ${lessonCount} aralin. May tatlong mungkahing antas ng marka at halimbawa ng pagsubaybay na nangailangan ng paalala sa bawat aralin.`)}</p>
      <div className="rounded-lg bg-ink/5 p-3">
        {languages(language => <p>{language==='en'
          ? 'Check safety first. Stop if safety or privacy is at risk. A missed critical step means “Not yet” in this draft. If you lack evidence, observe again before rating.'
          : 'Unahin ang kaligtasan. Itigil ang gawain kung nanganganib ang kaligtasan o pribadong impormasyon. Sa panukalang ito, “Hindi pa” ang marka kung may nakaligtaang kritikal na hakbang. Kung kulang ang ebidensiya, magmasid muli bago magbigay ng marka.'}</p>)}
      </div>
      {current.lessons.map((lesson,i) => {
        const question = items.some(q => q.lesson === lesson.code);
        const hasCase = scene.lesson === lesson.code;
        const badges = [question && t('Question','Tanong'), hasCase && t('Assessor case','Kaso ng assessor')].filter(Boolean);
        return <details key={lesson.code} className={card} {...spot(itemKey('lesson',lesson.code),t('Criteria','Pamantayan')+' '+lesson.code)}>
          <summary className="min-h-11 cursor-pointer font-semibold">
            {lesson.code} · {lesson[`title_${lang}`]}
            <span className="block pt-1 text-sm font-normal text-ink/80">
              {badges.join(' · ') || t('Criteria only','Pamantayan lamang')}
            </span>
          </summary>
          {source(lesson.code)}
          {levels(indicators[i].levels, lesson.code)}
          <div className="flex flex-wrap gap-x-5">
            {question && <a className={link} href={'#'+anchor(itemKey('question',lesson.code))}>{t('Go to question','Pumunta sa tanong')}</a>}
            {hasCase && <a className={link} href={'#'+anchor(itemKey('case',lesson.code))}>{t('Go to case','Pumunta sa kaso')}</a>}
          </div>
        </details>;
      })}
    </section>
    <nav className="flex flex-wrap justify-between gap-2" aria-label={t('Continue review','Ipagpatuloy ang pagsusuri')}>
      {unit>1 && <Link className={link} prefetch={false} href={href(unit-1)}>← {t('Previous','Nakaraan')} 3.{unit-1}</Link>}
      {unit<blueprint.modules.length && <Link className={link} prefetch={false} href={href(unit+1)}>{t('Next','Susunod')} 3.{unit+1} →</Link>}
    </nav>
  </section>;
}
