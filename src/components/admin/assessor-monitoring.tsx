import Link from 'next/link';
import type {AssessorMonitoring} from '@/lib/progress/training-dashboard';

export function AssessorMonitoringPanel({counts,locale}:{counts:AssessorMonitoring;locale:string}) {
  const en=locale==='en';
  const metrics=[
    [counts.exam_retry,en?'Post-test retry':'Ulit sa pangwakas na pagsusulit'],
    [counts.scoring_retry,en?'Scoring retry':'Ulit sa pagmamarka'],
    [counts.overall_active,en?'Active three-chapter certificate':'Aktibong sertipiko sa tatlong kabanata'],
  ] as const;
  return <section aria-labelledby="assessor-follow-up" className="rounded-xl border border-ink/15 bg-canvas p-4 sm:p-5">
    <h2 id="assessor-follow-up" className="text-lg font-semibold">{en?'Assessor follow-up':'Pagsubaybay sa mga assessor'}</h2>
    <p className="mt-1 text-sm text-ink/75">{en?
      'Each count covers the selected area and chapter before name and role filters. An assessor can appear in more than one group.':
      'Bawat bilang ay para sa napiling lugar at kabanata bago salain ayon sa pangalan at tungkulin. Maaaring kabilang ang isang assessor sa higit sa isang grupo.'}</p>
    <dl className="mt-4 grid gap-2 sm:grid-cols-3">
      {metrics.map(([count,label])=><div key={label} className="flex items-center justify-between gap-3 rounded-lg bg-ink/5 px-3 py-2">
        <dt className="min-w-0 wrap-anywhere text-sm">{label}</dt>
        <dd className="text-xl font-semibold tabular-nums">{count}</dd>
      </div>)}
    </dl>
    <p className="mt-3 text-sm">{en?
      'A retry means the latest submitted attempt did not pass. A missed safety case can require a retry even with a high score. Expand a person below to see the chapter.':
      'Kailangang umulit kung hindi pumasa sa huling isinumiteng pagsubok. Kahit mataas ang iskor, kailangang umulit kung mali ang pasya sa kasong pangkaligtasan. Buksan ang tala ng tao sa ibaba upang makita ang kabanata.'}</p>
    <Link href="/admin/assessor-qualifications" prefetch={false} className="mt-1 inline-flex min-h-11 items-center text-sm font-medium underline">
      {en?'Review qualifications and certificate status':'Suriin ang mga kwalipikasyon at katayuan ng sertipiko'}
    </Link>
  </section>;
}
