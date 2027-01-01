'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Pick, field, type Act } from '@/components/leads/shared';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CLIENT_WEEK, COSTS, EVERY, LINKED, PLACES, WORK, type CostKind, type Every, type Place, type WorkKey } from '@/content/business';
import { BOTH, SIDE_NAMES } from '@/content/pathways';
import { SideTag } from '@/components/side/SideBar';
import { pathOf } from '@/lib/leads/pathway';
import { pathOfSale } from '@/lib/leads/sides';
import { caresOf, stateOf } from '@/lib/leads/care-plan';
import { hoursText, jobKey, mondayOf, numbersOf, renews, roomOf, type Cost, type Hour, type Records } from '@/lib/leads/business';
import { money } from '@/lib/leads/deal';
import { monthText } from '@/lib/leads/income';
import { lagosDay } from '@/lib/leads/score';
import type { Lead, Money } from '@/lib/leads/types';
import { nameOf } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';
import { Empty, Panel, Title, WithBusiness, sumText } from './shared';
import type { Business } from './useBusiness';

const TABS = { hours: 'Hours', costs: 'Costs' } as const;
export type HoursTab = keyof typeof TABS;
/** Where the time went, and what the business spent. */
export function HoursDesk({ ask, banner, first = 'hours' }: { ask: Act; banner?: string; first?: HoursTab }) {
  const [tab, setTab] = useState<HoursTab>(first);
  return <WithBusiness ask={ask} banner={banner}>{(b, act) => <Hours b={b} act={act} tab={tab} setTab={setTab} />}</WithBusiness>;
}
/** The same page, with its records already loaded. */
export function Hours({ b, act, tab, setTab }: { b: Business; act: Act; tab: HoursTab; setTab: (t: HoursTab) => void }) {
  return (
    <div>
      <Title name="Hours and costs">Your hours decide your prices, your dates and when to get help. Your costs decide what you keep.</Title>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as HoursTab[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</Button>)}</div>
      {tab === 'hours' ? <HoursTab_ b={b} act={act} /> : <CostsTab b={b} act={act} />}
    </div>
  );
}

/** Everything time can go to: open work, clients on care, and his own three jobs. */
function targets(leads: Lead[], r: Records): { value: string; name: string; body: { card: string; sale: number } | { work: WorkKey } }[] {
  const today = lagosDay(Date.now()), jobs = roomOf(leads, r).jobs, cares = leads.flatMap(caresOf).filter((c) => ['on', 'starts', 'ending', 'paused', 'closing'].includes(stateOf(c, today)));
  return [
    ...jobs.map((j) => ({ value: j.key, name: `${nameOf(j.lead)}: ${j.name}`, body: { card: j.lead.id, sale: j.sale.sale } })), ...cares.map((c) => ({ value: jobKey(c.lead.id, c.sale.sale), name: `${nameOf(c.lead)}: ${c.name}`, body: { card: c.lead.id, sale: c.sale.sale } })),
    ...(Object.keys(WORK) as WorkKey[]).map((work) => ({ value: work, name: WORK[work].name, body: { work } })),
  ];
}
const nameOfHour = (h: Hour, leads: Lead[]) => { if (h.work) return WORK[h.work]?.name ?? 'Other work'; const l = leads.find((x) => x.id === h.card); return l ? nameOf(l) : 'A client whose card is gone'; };

const PRESETS = [15, 30, 60, 120, 180];
function HoursTab_({ b, act }: { b: Business; act: Act }) {
  const { leads, records: r } = b, today = lagosDay(Date.now()), list = useMemo(() => targets(leads, r), [leads, r]), room = useMemo(() => roomOf(leads, r), [leads, r]);
  const [to, setTo] = useState(list[0]?.value ?? ''), [min, setMin] = useState(60), [own, setOwn] = useState(''), [on, setOn] = useState(today), [what, setWhat] = useState(''), [busy, setBusy] = useState(false);
  const target = list.find((t) => t.value === to) ?? list[0], minutes = own ? Math.round(Number(own.replace(',', '.')) * 60) : min;
  const monday = mondayOf(today), week = r.hours.filter((h) => h.on >= monday), of = (f: (h: Hour) => boolean) => week.filter(f).reduce((n, h) => n + h.min, 0);
  const add = async (body: object, m: number, day = on, words = what) => { setBusy(true); const ok = await act('hourAdd', { ...body, min: m, on: day, what: words }); setBusy(false); return ok; };
  // The ones he used last, for one press on another day.
  const usual = [...new Map(r.hours.slice(0, 40).map((h) => [h.work ?? jobKey(h.card!, h.sale ?? 1), h])).entries()].filter(([k]) => list.some((t) => t.value === k)).slice(0, 4);
  const days = [...new Set(r.hours.map((h) => h.on))].slice(0, 14);
  const halves = [...BOTH, undefined].map((p) => [p, of((h) => { const l = h.card && leads.find((x) => x.id === h.card); return Boolean(l) && pathOfSale(l as Lead, h.sale ?? 1) === p; })] as const).filter(([, m]) => m > 0);
  const bars: [string, number, number][] = [['Client work', of((h) => Boolean(h.card)), CLIENT_WEEK], ...(Object.keys(WORK) as WorkKey[]).map((k): [string, number, number] => [WORK[k].name, of((h) => h.work === k), WORK[k].week])];
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <Panel title="Write down some time">
          {usual.length > 0 && <div className="mb-6"><p className="mb-2 text-sm font-medium">Again, today</p><div className="flex flex-wrap gap-2">{usual.map(([k, h]) => { const t = list.find((x) => x.value === k)!; return <Button key={k} size="sm" variant="outline" disabled={busy} onClick={() => void add(t.body, h.min, today, '')}><Plus className="mr-1 h-4 w-4" aria-hidden />{nameOfHour(h, leads)}, {hoursText(h.min)}</Button>; })}</div></div>}
          <form onSubmit={async (e) => { e.preventDefault(); if (target && await add(target.body, minutes)) { setWhat(''); setOwn(''); } }}>
            <Pick label="What it was for" value={target?.value ?? ''} onChange={setTo} options={list.map((t) => [t.value, t.name])} />
            <fieldset className="mt-4"><legend className="text-sm font-medium">How long</legend><div className="mt-1 flex flex-wrap items-center gap-2">{PRESETS.map((m) => <Button key={m} type="button" size="sm" variant={!own && min === m ? 'default' : 'outline'} aria-pressed={!own && min === m} onClick={() => { setMin(m); setOwn(''); }}>{hoursText(m)}</Button>)}<label className="flex items-center gap-2 text-sm"><Input className="w-20" inputMode="decimal" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="1.5" aria-label="Or type the hours" />hours</label></div></fieldset>
            <div className="mt-4 grid gap-4 sm:grid-cols-[11rem_1fr]"><label className="text-sm font-medium">Day<Input type="date" className="mt-1 font-normal" max={today} value={on} onChange={(e) => setOn(e.target.value)} /></label><label className="text-sm font-medium">What you did, if it helps<Input className="mt-1 font-normal" value={what} maxLength={120} onChange={(e) => setWhat(e.target.value)} placeholder="Set up the lead list" /></label></div>
            <Button type="submit" className="mt-5" disabled={busy || !target || !(minutes >= 5)}>Save {minutes >= 5 ? hoursText(minutes) : 'the time'}</Button>
          </form>
        </Panel>
        <Panel title="Open work" note={room.jobs.length ? `About ${Math.round(room.booked)} hours are promised, and four weeks hold ${room.of}. The first free start is ${short(room.free)}.` : 'Work shows here once someone says yes to it.'}>
          {room.jobs.length ? <ul className="divide-y border-t">{room.jobs.map((j) => <JobRow key={j.key} j={j} act={act} today={today} />)}</ul> : <Empty>Nobody is waiting for your work now.</Empty>}
          {room.care > 0 && <p className="mt-4 text-sm text-muted-foreground">Clients on Monthly Care take about {hoursText(room.care * 60)} a week. That’s counted too.</p>}
        </Panel>
      </div>
      <div className="space-y-6">
        <Panel title="This week" note={`Since ${short(monday)}, beside the week in your plan.`}><ul className="space-y-4">{bars.map(([name, m, most]) => <li key={name}><p className="flex justify-between gap-4 text-sm"><span className="font-medium">{name}</span><span className="tabular-nums text-muted-foreground">{hoursText(m)} of {most}</span></p><span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted"><span className={cn('block h-full rounded-full', m > most * 60 ? 'bg-[#C9A227]' : 'bg-primary')} style={{ width: `${Math.min(100, (m / 60 / most) * 100)}%` }} /></span></li>)}</ul>{halves.length > 0 && <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">Client work, by side: {halves.map(([p, m]) => `${p ? SIDE_NAMES[p].toLowerCase() : 'not sorted yet'} ${hoursText(m)}`).join(', ')}.</p>}</Panel>
        <Panel title="What you wrote down">{days.length ? <ul className="divide-y border-t">{days.map((d) => { const mine = r.hours.filter((h) => h.on === d); return (
          <li key={d} className="py-4"><p className="flex justify-between gap-4 text-sm font-semibold"><span>{short(d)}</span><span className="tabular-nums">{hoursText(mine.reduce((n, h) => n + h.min, 0))}</span></p><ul className="mt-2 space-y-1.5">{mine.map((h) => <li key={h.id} className="flex items-start justify-between gap-3 text-sm"><span className="min-w-0"><span className="font-medium">{nameOfHour(h, leads)}</span>{h.what && <span className="text-muted-foreground">. {h.what}</span>}</span><span className="flex shrink-0 whitespace-nowrap items-center gap-2 tabular-nums text-muted-foreground">{hoursText(h.min)}<button type="button" className="rounded p-1 hover:bg-muted hover:text-foreground" aria-label={`Delete ${hoursText(h.min)} for ${nameOfHour(h, leads)}`} onClick={() => void act('hourDrop', { id: h.id, on: h.on })}><Trash2 className="h-4 w-4" /></button></span></li>)}</ul></li>); })}</ul> : <Empty>Nothing yet. Start with today. Hours you don’t write down can’t be found again.</Empty>}</Panel>
      </div>
    </div>
  );
}

function JobRow({ j, act, today }: { j: ReturnType<typeof roomOf>['jobs'][number]; act: Act; today: string }) {
  const [open, setOpen] = useState(false), [hours, setHours] = useState(String(j.guess || '')), over = j.guess > 0 && j.spent > j.guess, body = { card: j.lead.id, sale: j.sale.sale };
  return (
    <li className="py-4"><div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3"><div className="min-w-0 flex-1 basis-56"><p className="flex flex-wrap items-center gap-2 font-medium">{nameOf(j.lead)}<SideTag side={pathOf(j.lead, j.sale)} /></p><p className="text-sm text-muted-foreground">{j.name}</p><p className={cn('mt-1 text-sm tabular-nums', over ? 'font-medium text-destructive' : 'text-muted-foreground')}>{hoursText(j.spent * 60)} of about {j.guess || '?'} hours{over ? '. It’s taking longer than you thought' : ''}</p></div>
      <div className="flex flex-wrap gap-2"><Button size="sm" variant="ghost" onClick={() => setOpen(!open)}>Change the guess</Button>{j.build ? <Button size="sm" variant="outline" asChild><a href="/admin-olaiya/projects">Open the project</a></Button> : <Button size="sm" variant="outline" onClick={() => void act('jobSet', { ...body, done: today })}><Check className="mr-1.5 h-4 w-4" aria-hidden />It’s finished</Button>}</div></div>
      {open && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act('jobSet', { ...body, hours })) setOpen(false); }}><label className="text-sm font-medium">Hours it should take<Input className="mt-1 w-32 font-normal" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} /></label><Button type="submit" size="sm" variant="outline">Save</Button></form>}
    </li>
  );
}

const EMPTY = (today: string) => ({ what: '', amount: '', cur: 'USD' as Money, kind: 'tools' as CostKind, every: 'month' as Every, from: today, place: '' as Place | '', side: '', limit: '' });
function CostsTab({ b, act }: { b: Business; act: Act }) {
  const { records: r } = b, today = lagosDay(Date.now()), month = today.slice(0, 7), [f, setF] = useState(() => EMPTY(today)), [busy, setBusy] = useState(false), n = useMemo(() => numbersOf(b.leads, r, { rate: b.rate?.value }), [b, r]);
  const set = (x: Partial<typeof f>) => setF({ ...f, ...x }), back = f.kind === 'back';
  const live = r.costs.filter((c) => c.every !== 'once' && (!c.until || c.until >= today)).sort((x, y) => (renews(x, today) ?? '9').localeCompare(renews(y, today) ?? '9')), stopped = r.costs.filter((c) => c.every !== 'once' && c.until && c.until < today), once = r.costs.filter((c) => c.every === 'once').sort((x, y) => y.from.localeCompare(x.from));
  const drop = (c: Cost) => <button type="button" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Delete ${c.what}`} onClick={() => { if (window.confirm(`Delete ${c.what} from every month? If you only stopped paying for it, press Stop it instead.`)) void act('costDrop', { id: c.id }); }}><Trash2 className="h-4 w-4" /></button>;
  const row = (c: Cost, extra: ReactNode, says: string) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5"><div className="min-w-0 flex-1 basis-48"><p className="font-medium">{c.what}</p><p className="text-sm text-muted-foreground">{COSTS[c.kind]}{c.place ? `, ${PLACES[c.place]}` : ''}{c.side ? `, for ${SIDE_NAMES[c.side].toLowerCase()}` : ''}. {says}{c.limit ? `. Limit ${money(c.limit, c.cur)} a month` : ''}</p></div><div className="flex items-center gap-3 whitespace-nowrap"><span className="font-semibold tabular-nums">{money(c.amount, c.cur)}{c.every === 'once' ? '' : c.every === 'month' ? ' a month' : ' a year'}</span>{extra}{drop(c)}</div></li>;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <Panel title="Add a cost" note="Never type a card number, a password or an account number here.">
        <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); const ok = await act('costAdd', { ...f }); setBusy(false); if (ok) setF(EMPTY(today)); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Pick className="sm:col-span-2" label="What kind" value={f.kind} onChange={(v) => set({ kind: v as CostKind, ...(v === 'back' && { every: 'once' }) })} options={Object.entries(COSTS)} />
            <label className="text-sm font-medium sm:col-span-2">{back ? 'Who it went back to' : 'What it is'}<Input className="mt-1 font-normal" value={f.what} maxLength={120} onChange={(e) => set({ what: e.target.value })} placeholder={back ? 'Bright Rooms Cleaning, workshop' : 'Video editing app'} /></label>
            <div><label className="text-sm font-medium" htmlFor="cost-amount">How much</label><div className="mt-1 flex gap-2"><select aria-label="Currency" className={cn(field, 'w-24')} value={f.cur} onChange={(e) => set({ cur: e.target.value as Money })}><option value="USD">$</option><option value="NGN">₦</option></select><Input id="cost-amount" inputMode="decimal" value={f.amount} onChange={(e) => set({ amount: e.target.value })} placeholder="12.99" /></div></div>
            <Pick label="How often" value={f.every} onChange={(v) => set({ every: v as Every })} options={(Object.entries(EVERY) as [string, string][]).filter(([k]) => !back || k === 'once')} />
            <label className="text-sm font-medium">{f.every === 'once' ? 'Day' : 'Day it’s taken'}<Input type="date" className="mt-1 font-normal" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label>
            {f.kind === 'winning' && <Pick label="Where it ran, for an advert" value={f.place} onChange={(v) => set({ place: v as Place })} options={[['', 'Nowhere, or many places'], ...LINKED.map((p): [string, string] => [p, PLACES[p]])]} />}
            {f.kind === 'winning' && <Pick label="Which side is it for?" value={f.side} onChange={(side) => set({ side })} options={[['', 'Both of them'], ...BOTH.map((p): [string, string] => [p, SIDE_NAMES[p]])]} />}
            {f.kind === 'ai' && <label className="text-sm font-medium">The most it may cost a month<Input className="mt-1 font-normal" inputMode="decimal" value={f.limit} onChange={(e) => set({ limit: e.target.value })} placeholder="10" /></label>}
          </div>
          <Button type="submit" className="mt-5" disabled={busy || !f.what.trim() || !f.amount}>Save</Button>
        </form>
      </Panel>
      <div className="space-y-6">
        <Panel title={`${monthText(month)} so far`}><dl className="space-y-1.5 text-sm">{[['Costs this month', sumText(n.spent)], ['Of that, AI tools', sumText(n.ai)], ['Of that, winning clients', sumText(n.winning)]].map(([k, v]) => <div key={k} className="flex justify-between gap-6"><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl><p className="mt-3 text-xs text-muted-foreground">A cost that comes later this month is counted already.</p></Panel>
        <Panel title="What repeats">{live.length ? <ul className="divide-y border-t">{live.map((c) => row(c, c.until ? <Button size="sm" variant="ghost" onClick={() => void act('costGo', { id: c.id })}>Keep it</Button> : <Button size="sm" variant="outline" onClick={() => void act('costStop', { id: c.id, until: today })}>Stop it</Button>, c.until ? `Stopped. Last day ${short(c.until)}` : `Next on ${short(renews(c, today))}`))}</ul> : <Empty>Nothing repeats yet. Add each tool you pay for, and this page tells you a week before it renews.</Empty>}
          {live.length > 0 && <p className="mt-4 text-sm text-muted-foreground">“Stop it” only changes this list. Cancel the tool itself on its own website first.</p>}</Panel>
        {(once.length > 0 || stopped.length > 0) && <Panel title="One time, and stopped"><ul className="divide-y border-t">{[...once.slice(0, 30).map((c) => row(c, null, short(c.from))), ...stopped.map((c) => row(c, null, `Stopped on ${short(c.until)}`))]}</ul></Panel>}
      </div>
    </div>
  );
}
