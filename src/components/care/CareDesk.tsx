'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import type { Act, Card as LeadData } from '@/components/leads/shared';
import { useDesk } from '@/components/leads/useDesk';
import { Chip, short } from '@/components/project/ProjectTabs';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import type { Pathway } from '@/content/pathways';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { HEALTH, STATES, careLooks, carePerMonth, caresOf, checkDue, healthOf, monthNow, monthOf, stateOf, type CareClient, type CareState } from '@/lib/leads/care-plan';
import { careAmount, money } from '@/lib/leads/deal';
import { pathOf } from '@/lib/leads/pathway';
import { lagosDay } from '@/lib/leads/score';
import type { Lead } from '@/lib/leads/types';
import { nameOf } from '@/lib/leads/work-plan';
import { CareView, STATE_LOOK, type TABS as PAGES } from './CareView';

const TABS = { now: 'Clients', done: 'Ended' } as const;
const Figure = ({ name, value, note }: { name: string; value: string; note: string }) => <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{name}</p><p className="mt-2 font-display text-4xl font-semibold leading-tight lining-nums">{value}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>;
const ORDER: CareState[] = ['paused', 'closing', 'on', 'ending', 'starts', 'waiting', 'ended'];

/** Every client on Monthly Care: what they need this week, what their month holds, and how it ends. "ask" talks to the website, or to the practice copy. */
export function CareDesk({ ask, banner, first }: { ask: Act; banner?: string; /** Opens straight on one client, from a link. */ first?: { id?: string } }) {
  const { data, problem, load, act } = useDesk(ask, banner), [tab, setTab] = useState<keyof typeof TABS>('now'), [open, setOpen] = useState<{ id: string; sale: number } | null>(null), [, setSide] = useSide();
  useEffect(() => { if (first?.id && data) { const c = caresOf(data.leads.find((l) => l.id === first.id) as Lead ?? {})[0]; if (c) { const path = pathOf(c.lead, c.sale); if (path) setSide(path); } if (c) setOpen((o) => o ?? { id: first.id!, sale: c.sale.sale }); } }, [data === null, first?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;
  return <Desk leads={data.leads} banner={banner} tab={tab} setTab={setTab} open={open} setOpen={setOpen} act={act} />;
}

/** The same page, with its cards already loaded. */
export function Desk({ leads, banner, tab, setTab, open, setOpen, act, start }: { leads: LeadData[]; start?: keyof typeof PAGES; banner?: string; tab: keyof typeof TABS; setTab: (t: keyof typeof TABS) => void; open: { id: string; sale: number } | null; setOpen: (o: { id: string; sale: number } | null) => void; act: Act }) {
  const today = lagosDay(Date.now()), [side] = useSide(), all = (leads as Lead[]).flatMap(caresOf), here = all.filter((c) => pathOf(c.lead, c.sale) === side), live = here.filter((c) => !c.care.ended), done = here.filter((c) => c.care.ended);
  const mine = (c: CareClient) => careLooks(c).filter((l) => l.now), waits = (p: Pathway) => all.filter((c) => pathOf(c.lead, c.sale) === p && !c.care.ended && mine(c).length).length, needs = live.filter((c) => mine(c).length).length, running = live.filter((c) => ['on', 'ending'].includes(stateOf(c, today))).length, month = carePerMonth(live, today);
  live.sort((a, b) => ORDER.indexOf(stateOf(a, today)) - ORDER.indexOf(stateOf(b, today)) || mine(b).length - mine(a).length);
  const warn = banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>;
  const shown = open && all.find((c) => c.lead.id === open.id && c.sale.sale === open.sale);
  if (shown) return <>{warn}<CareView key={`${open.id}${open.sale}`} c={shown} card={leads.find((l) => l.id === open.id)!} act={act} start={start} onBack={() => setOpen(null)} /></>;

  const row = (c: CareClient) => {
    const state = stateOf(c, today), health = healthOf(c, today), list = mine(c), k = Math.max(0, monthNow(c, today)), m = monthOf(c, k), due = checkDue(c, today), price = careAmount(c.sale, k), running = ['on', 'ending'].includes(state);
    return (
      <li key={`${c.lead.id}${c.sale.sale}`}><button onClick={() => { setOpen({ id: c.lead.id, sale: c.sale.sale }); window.scrollTo({ top: 0 }); }} className="group grid w-full gap-x-6 gap-y-3 px-4 py-5 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.7fr)_minmax(0,1.1fr)_1.25rem] md:items-center">
        <span className="min-w-0"><span className="block truncate text-lg font-semibold">{nameOf(c.lead)}</span><span className="block text-sm text-muted-foreground">{c.name}{price !== undefined && <>, <span className="tabular-nums">{money(price, c.sale.currency ?? 'USD')}</span></>}</span></span>
        <span className="block text-sm"><span className="flex flex-wrap gap-2"><Chip look={STATE_LOOK[state]}>{STATES[state]}</Chip>{list.length > 0 && <Chip look="wait">{list.length} for you</Chip>}</span><span className="mt-2 block leading-relaxed text-muted-foreground">{list[0]?.text ?? (state === 'starts' ? `Begins ${short(m?.from)}` : state === 'waiting' ? 'Waits for their first payment' : 'Nothing waits for you')}</span></span>
        <span className="block text-sm">{running ? <><span className="flex items-center gap-2 font-medium"><span aria-hidden className={`h-2.5 w-2.5 rounded-full ${health.is === 'red' ? 'bg-red-600' : health.is === 'amber' ? 'bg-[#C9A227]' : health.is === 'green' ? 'bg-primary' : 'bg-muted-foreground/30'}`} />{health.is ? HEALTH[health.is] : 'Not looked at yet'}</span><span className="mt-1 block text-muted-foreground">Next check {due && due > today ? short(due) : 'now'}</span></> : <span className="text-muted-foreground">{c.care.stop ? `Last day ${short(c.care.stop.last)}` : 'No checks while it isn’t running'}</span>}</span>
        <ArrowRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block" aria-hidden />
      </button></li>);
  };
  const none = (text: string) => <p className="px-6 py-16 text-center text-muted-foreground">{text}</p>;
  return (
    <div>
      {warn}
      <SideBar waits={{ dental: waits('dental'), general: waits('general') }} loose={new Set(all.filter((c) => !pathOf(c.lead, c.sale)).map((c) => c.lead.id)).size} what="client" />
      <div className="mb-6"><h1 className="text-3xl font-bold">Monthly Care</h1><p className="mt-1 text-muted-foreground">{needs ? `${needs} ${needs === 1 ? 'client needs' : 'clients need'} you today.` : live.length ? 'Nobody needs you today.' : 'Nobody on this side is on Monthly Care yet.'}</p></div>
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3"><Figure name="Under care" value={String(running)} note="Paid up, with their month running" /><Figure name="Need you today" value={String(needs)} note="A check, a fix, a report, a payment or a call" /><Figure name="Comes in each month" value={month.map((x) => money(x.sum, x.cur)).join(' and ') || '$0'} note="Only clients who are paid up and staying" /></div>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</Button>)}</div>
      <Card><CardContent className="p-0">{tab === 'now' ? (live.length ? <ul className="divide-y">{live.map(row)}</ul> : none('A client shows here once they say yes to a Monthly Care quotation.')) : done.length ? <ul className="divide-y">{done.map(row)}</ul> : none('A client moves here once their care has ended and the closing list is done.')}</CardContent></Card>
      <p className="mt-4 max-w-3xl text-sm text-muted-foreground">To start someone on care, open their lead card, press “Start another sale”, choose Monthly Care and send the quotation. Each invoice then goes by itself a week before the month begins. If a month isn’t paid, the next invoice waits.</p>
    </div>
  );
}
