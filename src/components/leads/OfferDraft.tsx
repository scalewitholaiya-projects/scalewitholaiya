'use client';

import { draftOffer, askText, offerText, type From, type Line, type Score } from '@/lib/brand/offer';
import type { BrandAnswers } from '@/content/brand-brief';
import { greeted } from '@/content/lead-messages';
import { cn } from '@/lib/utils';
import { CopyButton } from './shared';

const TAGS: Record<From, [string, string]> = {
  theirs: ['Their words', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'],
  idea: ['Idea, check with them', 'bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100'],
  gap: ['Still missing', 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100'],
};
const Tag = ({ from }: { from: From }) => <span className={cn('inline-flex w-fit shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', TAGS[from][1])}>{TAGS[from][0]}</span>;
/** Lines of the same kind stand together, so each label is read once. */
const grouped = (lines: Line[]) => (['theirs', 'gap', 'idea'] as From[]).map((from) => ({ from, lines: lines.filter((l) => l.from === from) })).filter((g) => g.lines.length);
const LEVEL = ['Missing', 'Getting there', 'Strong'];
const Scores = ({ title, rows }: { title: string; rows: Score[] }) => (
  <div>
    <h5 className="font-sans text-sm font-semibold">{title}</h5>
    <ul className="mt-2 space-y-3">{rows.map((s) => (
      <li key={s.name} className="text-sm">
        <p className="flex items-center justify-between gap-3"><span className="font-medium">{s.name}</span><span className="text-xs text-muted-foreground">{LEVEL[s.level]}</span></p>
        <span className="mt-1 flex gap-1" aria-hidden="true">{[1, 2].map((n) => <span key={n} className={cn('h-1.5 flex-1 rounded-full', s.level >= n ? 'bg-primary' : 'bg-muted')} />)}</span>
        <p className="mt-1 break-words text-muted-foreground">{s.say}</p>
      </li>
    ))}</ul>
  </div>
);

/** A first draft of the client's offer, from what they said about their brand. It is for Ismail, and never goes to the client by itself. */
export function OfferDraft({ answers, name, greet }: { answers: BrandAnswers; name: string; greet?: 'hello' }) {
  const d = draftOffer(answers);
  return (
    <section aria-label="Draft offer" className="rounded-lg border-2 border-primary/50 bg-primary/5 p-4">
      <h4 className="font-sans text-base font-semibold">Draft offer</h4>
      <p className="mt-1 text-sm text-muted-foreground">Only you see this. {d.ready} of {d.parts.length} parts are ready. Kind of business: {d.kind}.</p>
      <div className="mt-3 flex flex-wrap gap-2"><CopyButton text={offerText(answers, d)} label="Copy the draft offer" />{d.asks.length > 0 && <CopyButton text={greeted(askText(name, d.asks), greet)} label={`Copy the ${d.asks.length} missing ${d.asks.length === 1 ? 'question' : 'questions'}`} />}</div>

      <div className="mt-5"><h5 className="font-sans text-sm font-semibold">Name ideas</h5><ul className="mt-2 flex flex-wrap gap-2">{d.names.map((n) => <li key={n} className="rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium">{n}</li>)}</ul></div>

      <dl className="mt-5 divide-y divide-border border-y border-border">{d.parts.map((p) => (
        <div key={p.id} className="py-3 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="text-sm font-semibold">{p.name}</dt>
          <dd className="mt-1.5 space-y-3 sm:mt-0">{grouped(p.lines).map((g) => (
            <div key={g.from}><Tag from={g.from} /><ul className="mt-1 space-y-1 text-sm">{g.lines.map((l) => <li key={l.text} className={cn('break-words', p.id === 'promise' && l === p.lines[0] && l.from === 'theirs' && 'text-base font-semibold')}>{l.text}</li>)}</ul></div>
          ))}</dd>
        </div>
      ))}</dl>

      <div className="mt-5 grid gap-6 sm:grid-cols-2"><Scores title="How strong the offer is" rows={d.value} /><Scores title="The people it’s for" rows={d.market} /></div>

      {(d.fixes.length > 0 || d.stall) && <div className="mt-6"><h5 className="font-sans text-sm font-semibold">What to fix, and how</h5>
        <ul className="mt-2 space-y-3 text-sm">{d.fixes.map((f) => <li key={f.say}><p className="font-medium">{f.say}</p><ul className="ml-4 mt-1 list-disc space-y-0.5 text-muted-foreground">{f.ways.map((w) => <li key={w}>{w}</li>)}</ul></li>)}
          {d.stall && <li><p className="font-medium">Where sales stop</p><p className="mt-1 text-muted-foreground">{d.stall}</p></li>}</ul></div>}
      {d.watch.length > 0 && <div className="mt-6 rounded-md bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"><p className="font-semibold">Check before you use these lines</p><ul className="mt-1 space-y-2">{d.watch.map((w) => <li key={w.line}><span className="font-medium">{w.line}</span> {w.why}</li>)}</ul></div>}
      {d.asks.length > 0 && <div className="mt-6"><h5 className="font-sans text-sm font-semibold">Ask them on the call</h5><ol className="ml-5 mt-2 list-decimal space-y-1 text-sm">{d.asks.map((q) => <li key={q}>{q}</li>)}</ol></div>}
    </section>
  );
}
