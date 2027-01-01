'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Eye, Trash2 } from 'lucide-react';
import { Pick, day, field, type Act } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SHORT_NAMES } from '@/content/pathways';
import { PIECES, SECOND, type Piece } from '@/content/ways';
import { paperWords, secondCheck } from '@/lib/leads/second-check';
import { nameOf } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';
import { Empty, Panel, Title, WithBusiness } from './shared';
import type { Business } from './useBusiness';

/** The second pair of eyes, for anything a client will read. The words stay in this browser, and are never saved. */
export const CheckDesk = ({ ask, banner }: { ask: Act; banner?: string }) => <WithBusiness ask={ask} banner={banner}>{(b, act) => <Second b={b} act={act} />}</WithBusiness>;

export interface Piece_ { text: string; piece: Piece; card: string; what: string; yes: string[] }
export function Second({ b, act, first }: { b: Business; act: Act; first?: Piece_ }) {
  const none: Piece_ = { text: '', piece: 'message', card: '', what: '', yes: [] }, [f, setF] = useState<Piece_>(first ?? none), [missing, setMissing] = useState<string[]>([]), set = (c: Partial<Piece_>) => setF((was) => ({ ...was, ...c }));
  const people = useMemo(() => b.leads.filter((l) => l.stage !== 'closed').sort((a, c) => nameOf(a).localeCompare(nameOf(c))), [b.leads]), client = b.leads.find((l) => l.id === f.card), papers = useMemo(() => b.leads.filter((l) => l.deal?.service && !l.deal.lost), [b.leads]);
  const found = useMemo(() => secondCheck(f.text, { piece: f.piece, client, leads: b.leads }), [f.text, f.piece, client, b.leads]), must = found.filter((x) => x.level === 'fix'), look = found.filter((x) => x.level === 'look'), left = SECOND.length - f.yes.length, ready = Boolean(f.text.trim()) && !must.length && !missing.length && !left;
  const save = async (ok: boolean) => { if (await act('checkSave', { what: f.what, piece: f.piece, ready: ok, yes: f.yes, found: must.length + look.length, must: must.length + missing.length, ...(!ok && { fix: [...must.map((x) => x.title), ...SECOND.filter(([k]) => !f.yes.includes(k)).map(([, q]) => q)].slice(0, 3).join(' ') }) })) { setF(none); setMissing([]); } };
  const Mark = ({ level }: { level: 'fix' | 'look' }) => (level === 'fix' ? <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-label="Fix this" /> : <Eye className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6D12] dark:text-[#E3C35B]" aria-label="Look at this" />);
  return (
    <div>
      <Title name="Second check">Before a client reads it, let something else read it first. The rules below run on this page, so nothing is sent and it costs nothing.</Title>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="1. Put it here">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Pick label="What it is" value={f.piece} onChange={(v) => set({ piece: v as Piece })} options={Object.entries(PIECES)} />
            <Pick label="Who it’s for" value={f.card} onChange={(v) => { set({ card: v }); }} options={[['', 'Nobody on the list'], ...people.map((l): [string, string] => [l.id, l.business.name && l.business.name !== l.name ? `${l.name}, ${l.business.name} (${SHORT_NAMES[l.pathway ?? 'none'].toLowerCase()})` : `${l.name} (${SHORT_NAMES[l.pathway ?? 'none'].toLowerCase()})`])]} />
            {papers.length > 0 && <label className="text-sm font-medium sm:col-span-2">Or check a client’s paper before you send it<select className={cn(field, 'mt-1 font-normal')} value="" onChange={(e) => { const l = papers.find((x) => x.id === e.target.value), p = l && paperWords(l); if (l && p) { setF({ text: p.text, piece: 'paper', card: l.id, what: p.name, yes: [] }); setMissing(p.missing); } }}><option value="">Choose a client</option>{papers.map((l) => <option key={l.id} value={l.id}>{nameOf(l)} ({SHORT_NAMES[l.deal!.path ?? l.pathway ?? 'none'].toLowerCase()})</option>)}</select></label>}
            <label className="text-sm font-medium sm:col-span-2">All its words<textarea className={cn(field, 'mt-1 h-auto min-h-[16rem] py-2.5 font-normal leading-relaxed')} value={f.text} maxLength={200000} placeholder="Copy everything, and paste it here." onChange={(e) => { set({ text: e.target.value }); setMissing([]); }} /></label>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Pictures can’t be checked here. Look at those yourself.</p>
        </Panel>
        <div className="space-y-6">
          <Panel title="2. What the rules found" note={!f.text.trim() ? undefined : must.length || look.length || missing.length ? `${must.length + (missing.length ? 1 : 0)} to fix, and ${look.length} to look at.` : undefined}>
            {!f.text.trim() ? <Empty>Paste something first. The rules look for empty spaces, wrong days, sums, prices, names, promises, private details and links.</Empty>
              : !found.length && !missing.length ? <p className="flex items-center gap-2"><Check className="h-5 w-5 text-primary" aria-hidden />Nothing. Now answer the seven questions.</p>
              : <ul className="divide-y border-t">{[...(missing.length ? [{ level: 'fix' as const, title: 'The card isn’t finished', why: 'Add these on the client’s card before you send it.', bits: missing }] : []), ...must, ...look].map((x) => <li key={x.title} className="flex gap-3 py-4"><Mark level={x.level} /><div className="min-w-0"><p className="font-semibold leading-snug">{x.title}</p><p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{x.why}</p>{x.bits.length > 0 && <ul className="mt-2 space-y-1 text-sm">{x.bits.map((t) => <li key={t} className="break-words rounded-lg bg-muted px-3 py-1.5">{t}</li>)}</ul>}</div></li>)}</ul>}
          </Panel>
          <Panel title="3. What only a person can tell" note="All seven need a yes. If you wrote it, ask someone else, or read it again tomorrow.">
            <ul className="divide-y border-y">{SECOND.map(([k, ask]) => <li key={k}><label className="flex cursor-pointer gap-3 py-3 leading-relaxed"><input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-[#0E7C66]" checked={f.yes.includes(k)} onChange={() => set({ yes: f.yes.includes(k) ? f.yes.filter((x) => x !== k) : [...f.yes, k] })} />{ask}</label></li>)}</ul>
            <label className="mt-5 block text-sm font-medium">What is it called?<Input className="mt-1 font-normal" value={f.what} maxLength={120} placeholder="Audit report for Bright Rooms" onChange={(e) => set({ what: e.target.value })} /></label>
            <div className="mt-4 flex flex-wrap gap-2"><Button disabled={!ready || !f.what.trim()} onClick={() => void save(true)}>It’s ready to go</Button><Button variant="outline" disabled={!f.what.trim() || ready} onClick={() => void save(false)}>It goes back</Button></div>
            {f.text.trim() && !ready && <p className="mt-3 text-sm text-muted-foreground">{must.length || missing.length ? 'Fix the ones in red first.' : `${left} ${left === 1 ? 'question' : 'questions'} left.`}</p>}
          </Panel>
        </div>
      </div>
      <Panel title="What you checked" note="Only the name and the answer are kept, never the words." className="mt-6">
        {b.records.ways.checks.length ? <ul className="divide-y border-t text-sm">{b.records.ways.checks.slice(0, 20).map((c) => <li key={c.id} className="flex items-start justify-between gap-4 py-3"><span className="min-w-0"><span className="font-medium">{c.what}</span><span className="mt-0.5 block text-muted-foreground">{PIECES[c.piece]}. {day(c.at)}{c.fix ? `. ${c.fix}` : ''}</span></span><span className="flex shrink-0 items-center gap-2 whitespace-nowrap"><span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', c.ready ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive')}>{c.ready ? 'Ready' : 'Went back'}</span><button type="button" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Delete ${c.what}`} onClick={() => void act('checkDrop', { id: c.id })}><Trash2 className="h-4 w-4" /></button></span></li>)}</ul> : <Empty>Nothing yet. Check your next proposal here before it goes.</Empty>}
      </Panel>
    </div>
  );
}
