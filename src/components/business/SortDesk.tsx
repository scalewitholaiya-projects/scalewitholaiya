'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Act } from '@/components/leads/shared';
import { SIDE_LOOK } from '@/components/side/SideBar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { BOTH, SIDE_NAMES, type Pathway } from '@/content/pathways';
import { money, saleName } from '@/lib/leads/deal';
import { unsorted } from '@/lib/leads/pathway';
import { unsortedProspects } from '@/lib/leads/prospects';
import { TOOL_NAMES, type Lead, type Tool } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { Empty, Panel, Title, WithBusiness } from './shared';
import type { Business } from './useBusiness';

/** Everyone who is on neither side yet. He says which one it is, and nobody is ever guessed. */
export const SortDesk = ({ ask, banner }: { ask: Act; banner?: string }) => <WithBusiness ask={ask} banner={banner}>{(b, act) => <Sort b={b} act={act} />}</WithBusiness>;

interface One { id: string; name: string; about: string; why: string; open?: string }
/** What the card already says, so he can tell which side they are on without opening it. */
function leadRow(l: Lead): One {
  const tools = Object.keys(l.tools ?? {}).map((t) => TOOL_NAMES[t as Tool] ?? t), paid = (l.deal?.payments ?? []).filter((p) => p.status === 'paid').reduce((n, p) => n + (p.currency === 'USD' ? p.paid?.amount ?? 0 : 0), 0);
  return { id: l.id, name: l.business.name ? `${l.name}, ${l.business.name}` : l.name, about: [l.answers.what, l.business.sector].filter(Boolean).join('. ') || 'They haven’t said what their business does', why: [`Came from: ${l.source.first}`, tools.length && `Used: ${tools.join(', ')}`, l.deal?.service && `Sale: ${saleName(l.deal)}${paid ? `, ${money(paid, 'USD')} paid` : ''}`].filter(Boolean).join('. '), open: `/admin-olaiya/leads?open=${l.id}` };
}

export function Sort({ b, act }: { b: Business; act: Act }) {
  const leads = unsorted(b.leads), prospects = unsortedProspects(b.records.prospects.list), quiet = b.leads.filter((l) => !l.pathway && l.stage === 'stop'), all = leads.length + prospects.length;
  const [done, setDone] = useState<{ n: number; to: Pathway }>();
  const move = (kind: 'lead' | 'prospect') => async (ids: string[], path: Pathway) => {
    let n = 0;
    if (kind === 'prospect') { if (await act('prospectSide', { ids, path })) n = ids.length; } else for (const id of ids) { if (await act('update', { id, change: { pathway: path } })) n++; }
    if (n) setDone({ n, to: path });
  };
  return (
    <div>
      <Title name="To sort">{all ? 'These came in before you had two sides, or never said what they do. Until you choose a side, they stay out of both sides, and no automatic message that speaks to only one side goes to them.' : 'Everyone is on one of your two sides.'}</Title>
      {done && <p role="status" className="mb-6 flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-4 py-3 text-sm"><Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />{done.n === 1 ? 'Moved' : `${done.n} moved`} to {SIDE_NAMES[done.to]}.</p>}
      {all ? <div className="space-y-6">
        {leads.length > 0 && <Group title="Leads" rows={leads.map(leadRow)} move={move('lead')} />}
        {prospects.length > 0 && <Group title="Prospects" rows={prospects.map((p): One => ({ id: p.id, name: p.name, about: [p.trade, p.area].filter(Boolean).join(', ') || 'No trade written down', why: p.saw ?? '' }))} move={move('prospect')} />}
      </div> : <Panel><Empty><Check className="mx-auto mb-3 h-8 w-8 text-primary" aria-hidden />Nothing to sort. New people choose their own side when they do a check or answer your questions, and anyone you add starts on the side you’re on.</Empty></Panel>}
      {quiet.length > 0 && <details className="mt-6 rounded-2xl border bg-card p-5 text-sm"><summary className="cursor-pointer font-medium">{quiet.length} who asked you to stop, with no side</summary><p className="mt-2 text-muted-foreground">You don’t need to sort them, because nothing goes to them anymore. They’re still in your records.</p><ul className="mt-3 divide-y border-t">{quiet.map((l) => <li key={l.id} className="py-2"><a href={`/admin-olaiya/leads?open=${l.id}`} className="font-medium hover:underline">{l.name}{l.business.name ? `, ${l.business.name}` : ''}</a></li>)}</ul></details>}
    </div>
  );
}

function Group({ title, rows, move }: { title: string; rows: One[]; move: (ids: string[], path: Pathway) => Promise<void> }) {
  const [picked, setPicked] = useState<string[]>([]), [busy, setBusy] = useState(false), here = picked.filter((id) => rows.some((r) => r.id === id));
  const go = async (ids: string[], path: Pathway) => { setBusy(true); await move(ids, path); setBusy(false); setPicked([]); };
  const buttons = (ids: string[], who: string) => <div className="flex flex-wrap gap-2">{BOTH.map((p) => <Button key={p} size="sm" variant="outline" disabled={busy || !ids.length} aria-label={`${who}: ${SIDE_NAMES[p]}`} onClick={() => void go(ids, p)}><span aria-hidden className={cn('mr-2 h-2.5 w-2.5 rounded-full', SIDE_LOOK[p].dot)} />{p === 'dental' ? 'Dental' : 'Every other business'}</Button>)}</div>;
  return (
    <Panel title={`${title} (${rows.length})`} note={rows.length > 1 ? 'Choose a side on each line, or tick several and move them together.' : 'Choose a side.'}>
      {rows.length > 1 && <div className="flex flex-wrap items-center justify-between gap-3 border-t py-4"><label className="flex items-center gap-3 text-sm font-medium"><Checkbox checked={here.length === rows.length} onCheckedChange={() => setPicked(here.length === rows.length ? [] : rows.map((r) => r.id))} />{here.length ? `${here.length} ticked` : 'Tick all of them'}</label>{here.length > 0 && buttons(here, `${here.length} ticked`)}</div>}
      <ul className="divide-y border-t">{rows.map((r) => (
        <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
          <label className="flex min-w-0 flex-1 basis-72 cursor-pointer gap-3">{rows.length > 1 && <Checkbox className="mt-1" aria-label={`Tick ${r.name}`} checked={here.includes(r.id)} onCheckedChange={() => setPicked(here.includes(r.id) ? here.filter((x) => x !== r.id) : [...here, r.id])} />}<span className="min-w-0"><span className="block font-semibold">{r.name}</span><span className="block text-sm">{r.about}</span>{r.why && <span className="block text-sm text-muted-foreground">{r.why}</span>}</span></label>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{r.open && <a href={r.open} className="text-sm font-medium text-primary underline underline-offset-4">Open their card</a>}{buttons([r.id], r.name)}</div>
        </li>))}</ul>
    </Panel>
  );
}
