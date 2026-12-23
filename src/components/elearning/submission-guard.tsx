'use client';

import {useEffect, useSyncExternalStore} from 'react';

function subscribe(listener: () => void) {
  window.addEventListener('online',listener);
  window.addEventListener('offline',listener);
  return () => {
    window.removeEventListener('online',listener);
    window.removeEventListener('offline',listener);
  };
}

// These forms submit together. Never store responses on a shared device.
export function SubmissionGuard({locale, answered, total, busy, changed}: {
  locale:string; answered:number; total:number; busy:boolean; changed?:boolean;
}) {
  const en = locale === 'en';
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const pending = (changed ?? answered > 0) || busy;
  useEffect(() => {
    if (!pending) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    const guard = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.hasAttribute('download')) return;
      if (link.href.split('#')[0] === location.href.split('#')[0] && link.hash) return;
      if (!window.confirm(en ? 'Submission is unconfirmed. Leave and lose unsaved answers?' : 'Hindi pa kumpirmado ang pagsusumite. Aalis at mawawala ang mga sagot na hindi pa na-save?')) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener('beforeunload',warn);
    document.addEventListener('click',guard,true);
    return () => {
      window.removeEventListener('beforeunload',warn);
      document.removeEventListener('click',guard,true);
    };
  }, [pending,en]);
  return <div className="rounded-lg border border-ink/20 p-3" role="status">
    <p>{en ? 'Answered' : 'Nasagutan'} {answered}/{total}</p>
    <p>{en ? 'Keep this page open until your score appears. Answers are sent together when you submit.' :
      'Huwag isara ang pahina hanggang lumabas ang iskor. Sabay-sabay ipapadala ang mga sagot kapag isinumite mo.'}</p>
    {!online && <p className="font-semibold">{en ? 'Offline. Reconnect before submitting. Your choices are still on this page.' :
      'Walang koneksyon. Kumonekta muli bago magsumite. Nandito pa ang mga pinili mo.'}</p>}
  </div>;
}
