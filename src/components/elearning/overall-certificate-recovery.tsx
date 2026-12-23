'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/client';
import {CHAPTERS, CERTIFICATE_ID} from '@/lib/assessor/certifications';
import type {OverallProgress} from '@/lib/assessor/overall-certifications';

// A read never issues. This is only for a missing overall record after three compatible chapters.
export function OverallCertificateRecovery({programId, progress, locale}: {
  programId: string; progress: OverallProgress; locale: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<'idle'|'checking'|'confirmed'|'unknown'>('idle');
  const en = locale === 'en';
  if (!progress.ruleAvailable || progress.nextStep !== null || progress.qualifiedCount !== 3 ||
      progress.requiredCount !== 3 || progress.awards.length !== 0 || progress.chapters.length !== 3 ||
      !CHAPTERS.every(key => progress.chapters.some(c => c.chapterKey === key && c.status === 'qualified'))) return null;

  async function recover() {
    if (state === 'checking' || state === 'confirmed') return;
    setState('checking');
    try {
      const {data,error} = await createClient().rpc('rpc_assessor_overall_award_ensure',{p_program_id:programId});
      if (error || typeof data !== 'string' || !CERTIFICATE_ID.test(data)) throw new Error('Unconfirmed');
      setState('confirmed');
      router.refresh();
    } catch {
      setState('unknown');
    }
  }

  return <div className="mt-3 min-w-0 wrap-anywhere space-y-2 rounded-lg bg-ink/5 p-4">
    <p>{en ? 'All three chapters match, but the overall certificate is missing. Recheck eligibility and issue it if eligible.'
      : 'Tugma ang tatlong kabanata ngunit walang pangkalahatang sertipiko. Suriin muli at ibigay ito kung kwalipikado.'}</p>
    <button type="button" disabled={state==='checking'||state==='confirmed'} onClick={recover}
      className="min-h-11 max-w-full whitespace-normal wrap-anywhere rounded bg-primary px-4 py-3 font-medium text-on-primary disabled:opacity-60">
      {state==='checking' ? (en?'Checking…':'Sinusuri…') : (en?'Recover overall certificate':'Kunin ang pangkalahatang sertipiko')}
    </button>
    {state==='confirmed' && <p role="status">{en?'Record confirmed. Refreshing…':'Nakumpirma ang tala. Nire-refresh…'}</p>}
    {state==='unknown' && <p role="alert">{en?'Unable to confirm the record. Try again or contact an administrator.'
      : 'Hindi makumpirma ang tala. Subukang muli o makipag-ugnayan sa administrator.'}</p>}
  </div>;
}
