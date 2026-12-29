'use client';

import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Paper, label } from '@/components/invoice/InvoiceSheet';
import { SIGNER, type Block } from '@/content/papers';
import { dateText } from '@/lib/leads/deal';
import type { PaperView } from '@/lib/leads/papers';
import { lagosDay } from '@/lib/leads/score';
import type { Signature } from '@/lib/leads/types';
import { cn } from '@/lib/utils';

export type Shown = Extract<PaperView, { blocks: Block[] }>;
export type Ticks = Record<string, boolean>;

/** **Two stars** make words bold, and nothing else in a paper is ever read as code. */
export const rich = (text: string): ReactNode => text.split(/\*\*(.+?)\*\*/g).map((t, i) => (i % 2 ? <strong key={i} className="font-semibold text-[#0F1B2D]">{t}</strong> : t));
export const when = (at: string) => `${dateText(lagosDay(at))} at ${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' }).format(new Date(at))}, Lagos time`;

function Table({ b }: { b: Extract<Block, { t: 'table' }> }) {
  const sum = b.cols.reduce((n, c) => n + c, 0);
  const [head, rows] = b.head ? [b.rows[0], b.rows.slice(1)] : [undefined, b.rows];
  const named = head?.filter(Boolean).length === 1 ? head[0] : undefined;
  return (
    <div className="my-5 overflow-hidden rounded-xl border border-[#E4DFD2] text-[15px] leading-relaxed">
      {/* On a phone each row becomes its own small block, so nothing has to be scrolled sideways. */}
      <table className="block w-full border-collapse sm:table">
        <colgroup className="hidden sm:table-column-group">{b.cols.map((c, i) => <col key={i} style={{ width: `${(c / sum) * 100}%` }} />)}</colgroup>
        {head && <thead className={cn('bg-[#0F1B2D] text-left text-[13px] font-semibold text-[#FAF8F3]', named ? 'block sm:table-header-group' : 'sr-only sm:not-sr-only sm:table-header-group')}><tr className="block sm:table-row">{named ? <th colSpan={b.cols.length} className="block px-4 py-2.5 font-semibold sm:table-cell">{named}</th> : head.map((c, i) => <th key={i} className={cn('px-4 py-2.5 font-semibold', b.right === i && 'text-right')}>{c || <span className="sr-only">Number</span>}</th>)}</tr></thead>}
        <tbody className="block sm:table-row-group">{rows.map((r, n) => { const total = b.total && n === rows.length - 1; return (
          <tr key={n} className={cn('relative block border-b border-[#E4DFD2] px-4 py-3 last:border-0 sm:table-row sm:p-0', total && 'bg-[#F1ECDD] font-semibold')}>{r.map((c, i) => (
            <td key={i} className={cn('block whitespace-pre-line align-top sm:table-cell sm:px-4 sm:py-3', !c && 'hidden sm:table-cell', i === 0 && !b.total && r.length > 1 && 'font-semibold', i === 0 && b.right !== undefined && 'pr-32 sm:pr-4', b.right === i && 'absolute right-4 top-3 text-right tabular-nums sm:static', i > 0 && b.right !== i && !total && 'text-[#33424F]')}>{rich(c)}</td>
          ))}</tr>
        ); })}</tbody>
      </table>
    </div>
  );
}

const Signed = ({ who, name, role, s, byHand = false }: { who: string; name: string; role: string; s?: Signature; byHand?: boolean }) => (
  <div>
    <p className={label}>{who}</p>
    {/* Handwriting is on the paper copy, so the page never draws a typed name in its place. */}
    <p className={cn('mt-3 flex h-14 items-end border-b border-[#0F1B2D] pb-1.5 font-display text-4xl font-medium italic leading-none', s && !byHand ? 'text-[#0E7C66]' : 'text-transparent')} aria-hidden={!s || byHand}>{s && !byHand ? s.name : '.'}</p>
    <p className="mt-2 text-[15px] font-medium">{name}, {role}</p>
    <p className="text-[13px] text-[#5B6B7C]">{!s ? 'Not signed yet' : byHand ? `Signed by hand on the paper copy, dated ${dateText(s.pen!.on)}` : `Signed electronically on ${when(s.at)}${s.pen ? `, and by hand on ${dateText(s.pen.on)}` : ''}`}</p>
  </div>
);

export function Blocks({ view, ticks, onTick }: { view: Shown; ticks: Ticks; onTick?: (key: string, on: boolean) => void }) {
  return <>{view.blocks.map((b, i) => {
    switch (b.t) {
      case 'h1': return <h2 key={i} className={cn('font-display text-[34px] font-semibold leading-tight', b.page ? '-mx-6 mt-14 border-t border-[#E4DFD2] px-6 pt-12 sm:-mx-12 sm:px-12' : 'mt-10')}>{b.text}</h2>;
      case 'h2': return <h3 key={i} className="mt-9 font-display text-[27px] font-semibold leading-tight first:mt-0">{b.text}</h3>;
      case 'h3': return <h4 key={i} className="mt-6 text-[15px] font-semibold text-[#0E7C66]">{b.text}</h4>;
      case 'p': return <p key={i} className="mt-3 leading-[1.7] text-[#33424F]">{rich(b.text)}</p>;
      case 'cl': return <p key={i} className="mt-3 grid grid-cols-[2.75rem_1fr] leading-[1.7] text-[#33424F]"><span className="font-semibold tabular-nums text-[#0E7C66]">{b.n}</span><span>{rich(b.text)}</span></p>;
      case 'ul': case 'ol': return b.t === 'ol'
        ? <ol key={i} className="mt-4 space-y-2.5 leading-relaxed text-[#33424F]">{b.items.map((x, n) => <li key={n} className="grid grid-cols-[2rem_1fr]"><span className="font-semibold tabular-nums text-[#0E7C66]">{n + 1}.</span><span>{rich(x)}</span></li>)}</ol>
        : <ul key={i} className="mt-4 space-y-2.5 leading-relaxed text-[#33424F]">{b.items.map((x, n) => <li key={n} className="relative pl-6 before:absolute before:left-1 before:top-[0.62em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[#C9A227]">{rich(x)}</li>)}</ul>;
      case 'table': return <Table key={i} b={b} />;
      case 'box': return <section key={i} className="mt-9 rounded-2xl border-l-[3px] border-[#C9A227] bg-[#FAF8F3] p-5 sm:p-7"><h3 className="font-display text-2xl font-semibold">{b.title}</h3>{b.lines.map((l, n) => <p key={n} className={cn('mt-3 leading-relaxed', n === b.lines.length - 1 && 'text-sm text-[#5B6B7C]')}>{rich(l)}</p>)}</section>;
      case 'ticks': return <div key={i} className="mt-3 space-y-1 sm:pl-11">{b.items.map((x) => <TickBox key={x.key} on={Boolean(ticks[x.key])} onChange={onTick && ((on) => onTick(x.key, on))}>{x.text}</TickBox>)}</div>;
      case 'sign': return <div key={i} id="signatures" className="mt-6 grid scroll-mt-8 gap-8 sm:grid-cols-2"><Signed who="For Scale with Olaiya Limited" name={SIGNER.name} role={SIGNER.role} s={view.ours} /><Signed who={`For ${view.to.legal}`} name={view.to.name} role={view.to.role} s={view.theirs} byHand={Boolean(view.theirs?.pen)} /></div>;
    }
  })}</>;
}

/** A box the client ticks themselves. Without "onChange" it only shows what was chosen. */
export function TickBox({ on, onChange, children }: { on: boolean; onChange?: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className={cn('flex min-h-11 items-center gap-3 rounded-lg py-1.5 leading-relaxed', onChange && 'cursor-pointer hover:bg-[#FAF8F3]')}>
      <input type="checkbox" className="peer sr-only" checked={on} disabled={!onChange} onChange={(e) => onChange?.(e.target.checked)} />
      <span aria-hidden className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-[#0E7C66] peer-focus-visible:ring-offset-2', on ? 'border-[#0E7C66] bg-[#0E7C66] text-white' : 'border-[#8A97A8] bg-white')}>{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>
      <span>{children}</span>
    </label>
  );
}

/** What the coloured line under the band says. */
function markOf(v: Shown): { text: string; tone: 'good' | 'wait' | 'off' } | undefined {
  const agree = v.kind === 'agreement', until = v.until && dateText(v.until);
  switch (v.state) {
    case 'draft': return { text: 'A preview. It gets its number when it goes.', tone: 'wait' };
    case 'signed': return { text: `Signed by both of us on ${dateText(lagosDay(v.theirs!.at))}. Thank you.`, tone: 'good' };
    case 'agreed': return { text: `You said yes on ${dateText(lagosDay(v.yes!.at))}. Thank you.`, tone: 'good' };
    case 'open': if (v.pen?.sent) return { text: 'We have your signed copy, and Ismail is checking it.', tone: 'wait' }; return { text: agree ? `Ismail has signed. It’s ready for your signature until ${until}.` : `This price holds until ${until}.`, tone: 'wait' };
    case 'late': return { text: `The last day was ${until}. Message Ismail, and he’ll send you a new one.`, tone: 'off' };
    case 'replaced': return { text: 'There’s a newer version of this. Please use the new one.', tone: 'off' };
    case 'stopped': return { text: `This ${v.kind} is closed, so it can’t be ${agree ? 'signed' : 'answered'} any more.`, tone: 'off' };
    default: return undefined;
  }
}
export function PaperSheet({ view, ticks, onTick }: { view: Shown; ticks?: Ticks; onTick?: (key: string, on: boolean) => void }) {
  return (
    <Paper title={view.title} no={view.no} mark={markOf(view)}>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DFD2] pb-6">
        <div><p className={label}>For</p><p className="mt-1.5 text-lg font-semibold leading-snug">{view.to.legal}</p>{view.to.name !== view.to.legal && <p className="text-[15px] text-[#4C5A6A]">{view.to.name}{view.to.role && `, ${view.to.role}`}</p>}</div>
        <div className="sm:text-right"><p className={label}>Date</p><p className="mt-1.5 text-[15px]">{dateText(view.date)}</p></div>
      </div>
      <div className="[&>*:nth-child(1)]:mt-0"><Blocks view={view} ticks={view.ticks ?? ticks ?? {}} onTick={view.state === 'open' ? onTick : undefined} /></div>
    </Paper>
  );
}
