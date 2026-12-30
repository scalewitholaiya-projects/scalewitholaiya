'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2 } from 'lucide-react';
import type { CareNote } from '@/lib/leads/care-plan';
import { dateText } from '@/lib/leads/deal';
import { lagosDay } from '@/lib/leads/score';

const text = 'mt-3 leading-relaxed text-[#33424F]';
const line = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#0F1B2D]/30 px-7 text-[15px] font-semibold text-[#0F1B2D] transition-colors hover:bg-[#0F1B2D]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C66] focus-visible:ring-offset-2 disabled:opacity-45';
type Send = (last: string) => Promise<string>;
const send = (here: string): Send => async (last) => {
  const [, , card, key] = here.split('/');
  try {
    const r = await fetch('/api/care', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ card, key, last }) }), got = await r.json().catch(() => ({}));
    return r.ok ? '' : got.problem ?? 'Something went wrong, so nothing changed. Please try again, or message Ismail.';
  } catch { return 'You seem to be offline, so nothing changed. Please try again.'; }
};

/** What comes after this month, and the way out. It is on every invoice for Monthly Care, so stopping is as easy as saying yes was. */
export function CarePanel({ care, here, practice }: { care: CareNote; here: string; practice?: boolean }) {
  const router = useRouter(), [open, setOpen] = useState(false), [last, setLast] = useState(care.ends[0]?.last ?? ''), [busy, setBusy] = useState(false), [problem, setProblem] = useState(''), [gone, setGone] = useState('');
  const stop = care.stop ?? (gone ? { last: gone, back: undefined } : undefined), end = care.ends.find((x) => x.last === last);
  const go = async () => { setBusy(true); const wrong = practice ? '' : await send(here)(last); setProblem(wrong); setBusy(false); if (!wrong) { setGone(last); if (!practice) router.refresh(); } };
  return (
    <section id="care" className="mx-auto mt-7 max-w-[820px] scroll-mt-6 bg-white px-6 py-8 text-[#0F1B2D] shadow-[0_30px_80px_-40px_rgba(15,27,45,0.55)] sm:rounded-2xl sm:px-12 sm:py-10 print:hidden">
      {stop ? <div aria-live="polite">
        <h2 className="flex items-center gap-3 font-display text-3xl font-semibold leading-tight"><Check className="h-6 w-6 shrink-0 text-[#0E7C66]" aria-hidden />{stop.last < lagosDay(Date.now()) ? 'Your Monthly Care has stopped' : `Your Monthly Care ends on ${dateText(stop.last)}`}</h2>
        <p className={text}>No invoice comes after that. Your system keeps running, and it stays yours.{stop.back ? ` We’ll send back ${stop.back}.` : ''}</p>
        <p className="mt-3 text-sm text-[#5B6B7C]">Changed your mind? Message Ismail before the last day and he’ll put it back.</p>
      </div> : <>
        <h2 className="font-display text-3xl font-semibold leading-tight">Your Monthly Care</h2>
        <p className={text}>{care.next ? `${care.plan} carries on month by month. The next month begins on ${dateText(care.next.from)}, at ${care.next.price}, and its invoice comes about a week before.` : `${care.plan} carries on month by month.`} You can stop on any day before a new month begins, with no fee.</p>
        {!care.ends.length ? <p className="mt-4 text-sm text-[#5B6B7C]">To stop, message Ismail. He’ll confirm it in writing.</p>
          : !open ? <button type="button" className={`${line} mt-5`} onClick={() => setOpen(true)}>Stop Monthly Care</button>
            : <div className="mt-6 rounded-2xl border border-[#E4DFD2] bg-[#FAF8F3] p-5 sm:p-6">
              {care.ends.length > 1 ? <fieldset><legend className="font-semibold">When should it stop?</legend><div className="mt-3 space-y-3">{care.ends.map((x) => <label key={x.last} className="flex cursor-pointer items-start gap-3"><input type="radio" name="last" className="mt-1.5 h-4 w-4 accent-[#0E7C66]" checked={last === x.last} onChange={() => setLast(x.last)} /><span><span className="block font-medium">{x.name}</span><span className="block text-sm leading-relaxed text-[#4C5A6A]">{x.words}</span></span></label>)}</div></fieldset>
                : <><p className="font-semibold">{end?.name === 'Before it starts' ? 'Stop before it starts?' : end?.name === 'Now' ? 'Stop now?' : `Stop ${end?.name.replace('On', 'on')}?`}</p><p className="mt-1 leading-relaxed text-[#4C5A6A]">{end?.words}</p></>}
              <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0F1B2D] px-7 text-[15px] font-semibold text-[#FAF8F3] transition-colors hover:bg-[#1c2c44] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C66] focus-visible:ring-offset-2 disabled:opacity-45" disabled={busy} onClick={() => void go()}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Yes, stop it</button><button type="button" className={line} disabled={busy} onClick={() => setOpen(false)}>Keep it</button></div>
              <p className="mt-4 text-sm text-[#5B6B7C]">You get an email that confirms it.</p>
            </div>}
      </>}
      {problem && <p role="alert" className="mt-4 rounded-xl bg-[#F8E6E3] px-4 py-3 text-[15px] text-[#8A2A1C]">{problem}</p>}
    </section>
  );
}
