'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import type { Act, Card as LeadData } from '@/components/leads/shared';
import { useDesk } from '@/components/leads/useDesk';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import type { Pathway } from '@/content/pathways';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { dateText, saleName } from '@/lib/leads/deal';
import { pathOf } from '@/lib/leads/pathway';
import { lagosDay } from '@/lib/leads/score';
import type { Lead } from '@/lib/leads/types';
import { PHASES, looksOf, nameOf, nextOf, paidPart, phaseOf, projectsOf, testState, testsOf, toStart, type Project, type Tab } from '@/lib/leads/work-plan';
import { Chip, short } from './ProjectTabs';
import { Bar, ProjectView } from './ProjectView';

const TABS = { now: 'Under way', start: 'To start', done: 'Finished' } as const;
const Figure = ({ name, n, note }: { name: string; n: number; note: string }) => <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{name}</p><p className="mt-2 font-display text-4xl font-semibold leading-tight lining-nums">{n}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>;

/** Every build in one place, from the signed agreement to thirty days after handover. "ask" talks to the website, or to the practice copy. */
export function ProjectsDesk({ ask, banner, first }: { ask: Act; banner?: string; /** Opens straight on one client, from a link. */ first?: { id?: string; tab?: Tab } }) {
  const { data, problem, load, act } = useDesk(ask, banner);
  const [tab, setTab] = useState<keyof typeof TABS>('now');
  const [open, setOpen] = useState<{ id: string; sale: number } | null>(null), [, setSide] = useSide();
  useEffect(() => { if (first?.id && data) { const p = projectsOf(data.leads.find((l) => l.id === first.id) as Lead ?? {})[0]; if (p) { const path = pathOf(p.lead, p.sale); if (path) setSide(path); } if (p) setOpen((o) => o ?? { id: first.id!, sale: p.sale.sale }); } }, [data === null, first?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;
  return <Desk leads={data.leads} banner={banner} tab={tab} setTab={setTab} open={open} setOpen={setOpen} act={act} billing={data.billing} start={first?.tab} />;
}

/** The same page, with its cards already loaded. */
export function Desk({ leads: cards, banner, tab, setTab, open, setOpen, act, billing, start }: { leads: LeadData[]; banner?: string; tab: keyof typeof TABS; setTab: (t: keyof typeof TABS) => void; open: { id: string; sale: number } | null; setOpen: (o: { id: string; sale: number } | null) => void; act: Act; billing?: Parameters<typeof ProjectView>[0]['billing']; start?: Tab }) {
  const leads = cards as Lead[], [side] = useSide(), all = leads.flatMap(projectsOf), everyWait = leads.flatMap((lead) => toStart(lead).map((sale) => ({ lead, sale })));
  const here = all.filter((p) => pathOf(p.lead, p.sale) === side), waiting = everyWait.filter((w) => pathOf(w.lead, w.sale) === side);
  const forYou = (p: Project) => phaseOf(p) !== 'finished' && looksOf(p).some((l) => l.who === 'you' && l.now), waits = (path: Pathway) => all.filter((p) => pathOf(p.lead, p.sale) === path && forYou(p)).length + everyWait.filter((w) => pathOf(w.lead, w.sale) === path).length;
  const loose = new Set([...all, ...everyWait].filter((p) => !pathOf(p.lead, p.sale)).map((p) => p.lead.id)).size;
  const live = here.filter((p) => phaseOf(p) !== 'finished').sort((a, b) => (nextOf(a)?.planned ?? '9').localeCompare(nextOf(b)?.planned ?? '9')), done = here.filter((p) => phaseOf(p) === 'finished');
  const needs = live.filter(forYou).length, tests = live.filter((p) => phaseOf(p) === 'testing').length;
  const warn = banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>;
  const shown = open && all.find((p) => p.lead.id === open.id && p.sale.sale === open.sale);
  if (shown) return <>{warn}<ProjectView key={`${open.id}${open.sale}`} p={shown} card={cards.find((l) => l.id === open.id)!} act={act} billing={billing} onBack={() => setOpen(null)} start={start} /></>;

  const row = (p: Project) => { const next = nextOf(p), t = testsOf(p.work), ok = t.filter((x) => testState(x) === 'passed').length, mine = looksOf(p).filter((l) => l.who === 'you' && l.now), late = next?.planned && next.planned < lagosDay(Date.now()); return (
    <li key={`${p.lead.id}${p.sale.sale}`}><button onClick={() => { setOpen({ id: p.lead.id, sale: p.sale.sale }); window.scrollTo({ top: 0 }); }} className="group grid w-full gap-x-6 gap-y-3 px-4 py-5 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.5fr)_minmax(0,1.2fr)_1.25rem] md:items-center">
      <span className="min-w-0"><span className="block truncate text-lg font-semibold">{nameOf(p.lead)}</span><span className="block truncate text-sm text-muted-foreground">{saleName(p.sale)}</span></span>
      <span className="block"><Bar p={p} /><span className="mt-2 block text-sm"><span className="text-muted-foreground">Next: </span>{next ? <>{next.name.split(':')[0]}, <span className={late ? 'font-semibold text-amber-700 dark:text-amber-400' : ''}>{next.planned ? short(next.planned) : 'date to agree'}</span></> : 'nothing left'}</span></span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm md:block"><Chip look={mine.length ? 'wait' : 'good'}>{mine.length ? `${mine.length} for you` : 'On track'}</Chip><span className="text-muted-foreground md:mt-1.5 md:block">{PHASES[phaseOf(p)]}. {ok} of {t.length} tests passed</span></span>
      <ArrowRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block" aria-hidden />
    </button></li>); };
  const none = (text: string) => <p className="px-6 py-16 text-center text-muted-foreground">{text}</p>;
  return (
    <div>
      {warn}
      <SideBar waits={{ dental: waits('dental'), general: waits('general') }} loose={loose} what="client" />
      <div className="mb-6"><h1 className="text-3xl font-bold">Projects</h1><p className="mt-1 text-muted-foreground">{needs ? `${needs} ${needs === 1 ? 'project needs' : 'projects need'} you today.` : live.length ? 'Nothing needs you today.' : 'No build is under way on this side.'}</p></div>
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3"><Figure name="Under way" n={live.length} note={`${tests} in ${tests === 1 ? 'its' : 'their'} tests`} /><Figure name="Need you today" n={needs} note="A date that has come, a fix, or a message to send" /><Figure name="Signed, to start" n={waiting.length} note="A project starts from a signed agreement" /></div>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}{t === 'start' && waiting.length > 0 ? ` (${waiting.length})` : ''}</Button>)}</div>
      <Card><CardContent className="p-0">
        {tab === 'now' ? (live.length ? <ul className="divide-y">{live.map(row)}</ul> : none('A build shows here once you start its project.'))
          : tab === 'done' ? (done.length ? <ul className="divide-y">{done.map(row)}</ul> : none('A project moves here once every step is done, your access is removed and no fix is open.'))
            : waiting.length ? <ul className="divide-y">{waiting.map(({ lead, sale }) => { const paid = paidPart(lead.deal!, sale.sale, 0); return <li key={`${lead.id}${sale.sale}`} className="flex flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
              <div><p className="text-lg font-semibold">{nameOf(lead)}</p><p className="text-sm text-muted-foreground">{saleName(sale)}. Signed {dateText(lagosDay(sale.signedAt!))}{sale.startOn ? `, starts ${dateText(sale.startOn)}` : ''}</p><p className="mt-2"><Chip look={paid ? 'good' : 'wait'}>{paid ? 'First payment received' : 'First payment not here yet'}</Chip></p></div>
              <Button onClick={async () => { if (await act('workStart', { id: lead.id, sale: sale.sale })) { setOpen({ id: lead.id, sale: sale.sale }); setTab('now'); } }}>Start their project</Button></li>; })}</ul>
              : none('Nobody is waiting to start. A client shows here once they’ve signed their agreement.')}
      </CardContent></Card>
      <p className="mt-4 max-w-3xl text-sm text-muted-foreground">Starting a project fills in what the signed papers already say: the start date, who decides, the number to beat, the tests and the usual questions. You can start it before the first payment arrives, to get ready. The work itself waits for that payment.</p>
    </div>
  );
}
