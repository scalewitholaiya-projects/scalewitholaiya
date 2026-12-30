'use client';

import { useRef, useState } from 'react';
import { Check, Download, FileCheck2, Loader2 } from 'lucide-react';
import type { Act } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { AIMS } from '@/content/business';
import { LISTS, copyName, copyWriter, readCopy, textOf, type About, type Read, type Rec } from '@/lib/leads/copy';
import { dateText } from '@/lib/leads/deal';
import { DAY, lagosDay } from '@/lib/leads/score';
import { Panel, Title, WithBusiness } from './shared';
import type { Business } from './useBusiness';

/** Fetches one piece of the copy. The website and the practice page each have their own. */
export type Fetch = (body: Record<string, unknown>) => Promise<any>;
export const CopyDesk = ({ ask, fetch, banner }: { ask: Act; fetch: Fetch; banner?: string }) => <WithBusiness ask={ask} banner={banner}>{(b, act) => <Copy b={b} act={act} fetch={fetch} />}</WithBusiness>;

const size = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);
/** Gets every list, builds the file, then reads that file again from the start and checks it, before he is given it. */
export async function makeCopy(fetch: Fetch, tell: (done: number, all: number) => void): Promise<{ file: Blob; read: Read }> {
  const start = await fetch({ step: 'start' }) as { project: string; made: string; lists: { name: string; count: number }[] }, all = start.lists.reduce((n, l) => n + l.count, 0), pieces: string[] = [];
  const about: About = { what: 'scale-with-olaiya-copy', version: 1, made: start.made, project: start.project }, w = copyWriter(about, (text) => { pieces.push(text); });
  let done = 0;
  for (const l of start.lists) {
    let page = '', many = 20, got = 0;
    do {
      const part = await fetch({ step: 'page', list: l.name, page, size: many }) as { records: Rec[]; next: string; size: number };
      await w.add(part.records); got += part.records.length; done += part.records.length; page = part.next; many = part.size; tell(done, Math.max(all, done));
    } while (page);
    if (got < l.count) throw new Error('A list was shorter than it should be, so this copy isn’t whole. Please try again.');
  }
  w.end();
  const file = new Blob(pieces, { type: 'application/json' });
  return { file, read: await readCopy(textOf(file)) };
}

/** The same page, with its records already loaded. */
export function Copy({ b, act, fetch, shown }: { b: Business; act: Act; fetch: Fetch; shown?: { read: Read; size: number } }) {
  const [busy, setBusy] = useState<{ done: number; all: number } | null>(null), [made, setMade] = useState<{ read: Read; size: number } | null>(shown ?? null), [problem, setProblem] = useState(''), [checked, setChecked] = useState<{ read?: Read; why?: string } | null>(null), pick = useRef<HTMLInputElement>(null);
  const last = b.records.copy, age = last && Math.floor((Date.now() - Date.parse(last.at)) / DAY);
  const go = async () => {
    setBusy({ done: 0, all: 0 }); setProblem(''); setMade(null);
    try {
      const { file, read } = await makeCopy(fetch, (done, all) => setBusy({ done, all })), url = URL.createObjectURL(file), a = document.createElement('a');
      a.href = url; a.download = copyName(lagosDay(Date.parse(read.about.made))); a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMade({ read, size: file.size }); await act('copyMade', { records: read.records });
    } catch (e) { setProblem(e instanceof Error ? e.message : 'The copy stopped before it was finished. Please try again.'); } finally { setBusy(null); }
  };
  const check = async (file?: File) => { if (!file) return; setChecked({}); try { setChecked({ read: await readCopy(textOf(file)) }); } catch (e) { setChecked({ why: e instanceof Error ? e.message : 'This file can’t be read.' }); } };
  return (
    <div>
      <Title name="Full copy">Everything your website keeps, in one file on your own computer. If you ever lose the Google account, this is how you get your records back.</Title>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title={last ? `Your newest copy is from ${dateText(lagosDay(last.at))}` : 'You have no copy yet'} note={last ? (age! >= AIMS.copyDays ? `That’s ${age} days ago. Make a new one now.` : `Make the next one on Friday. ${new Intl.NumberFormat('en-GB').format(last.records)} records were in it.`) : 'Make the first one today. It takes about a minute.'}>
            <Button size="lg" disabled={Boolean(busy)} onClick={() => void go()}>{busy ? <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden /> : <Download className="mr-2 h-5 w-5" aria-hidden />}{busy ? 'Making your copy' : 'Make a full copy'}</Button>
            {busy && <p className="mt-3 text-sm text-muted-foreground" role="status">{busy.all ? `${busy.done} of ${busy.all} records. Keep this page open.` : 'Reading your lists.'}</p>}
            {problem && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-4 text-sm">{problem}</p>}
            {made && <div role="status" className="mt-6 rounded-2xl border border-primary/40 p-5"><p className="flex items-center gap-2 font-semibold"><Check className="h-5 w-5 text-primary" aria-hidden />Your copy is whole, and it’s in your Downloads folder.</p><p className="mt-1 text-sm text-muted-foreground">{size(made.size)}. The file was read again from the start, and every record is in it. Now move it to the folder where you keep your copies.</p><What read={made.read} /></div>}
          </Panel>
          <Panel title="Check a copy you saved" note="Choose the file. It’s read on this computer only, and nothing is sent anywhere.">
            <input ref={pick} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void check(e.target.files?.[0]); e.target.value = ''; }} />
            <Button variant="outline" onClick={() => pick.current?.click()}><FileCheck2 className="mr-2 h-4 w-4" aria-hidden />Choose the file</Button>
            {checked && <div role="status" className="mt-4">{checked.why ? <p className="rounded-xl bg-destructive/10 p-4 text-sm">{checked.why}</p> : checked.read ? <><p className="flex items-center gap-2 font-medium"><Check className="h-5 w-5 text-primary" aria-hidden />This copy is whole. It’s from {dateText(lagosDay(checked.read.about.made))}.</p><What read={checked.read} /></> : <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Reading" />}</div>}
          </Panel>
        </div>
        <Panel title="Keep it safe" className="h-fit">
          <p className="leading-relaxed">Anyone who opens this file can read your clients’ details, their signatures and your bank details. Treat it like your bank card.</p>
          <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed">
            <li>Keep it on your own computer, in a folder of its own, with a password on the computer.</li>
            <li>Once a month, put one on a memory stick that stays at home.</li>
            <li>Don’t email it, send it on WhatsApp, or put it in Google Drive. If you lost the Google account, you’d lose the copy with it.</li>
            <li>Keep the last four, and delete the older ones. When you delete a client’s details here, delete the copies that hold them too.</li>
          </ul>
          <h3 className="mt-7 font-semibold">What isn’t in it</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The website itself, which is on GitHub. Pictures kept with other services. The keys and passwords in Vercel. Your emails, your Calendly and your Drive.</p>
          <h3 className="mt-7 font-semibold">Getting your records back</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">The website’s code has a tool for it, in tools/copy. It puts back every record that is missing, and never replaces one that is there. Ask Claude to run it with you.</p>
        </Panel>
      </div>
    </div>
  );
}

const What = ({ read }: { read: Read }) => <ul className="mt-4 divide-y border-y text-sm">{Object.entries(read.end.counts).map(([name, n]) => <li key={name} className="flex justify-between gap-6 py-2"><span>{LISTS[name] ?? name}</span><span className="font-semibold tabular-nums">{new Intl.NumberFormat('en-GB').format(n)}</span></li>)}</ul>;
