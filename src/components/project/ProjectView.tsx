'use client';

import { useCallback, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import { CopyButton, type Act, type Card } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { SERVICES } from '@/content/sales';
import { lagosDay } from '@/lib/leads/score';
import type { Billing } from '@/lib/leads/types';
import { PHASES, allPassed, approved, clientUpdate, dayCount, looksOf, nameOf, openAccess, phaseOf, planOfWork, testState, testsOf, type Planned, type Project, type Tab } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';
import { Access, Answers, Changes, Dates, Fixes, Tests, short, type TabProps } from './ProjectTabs';

const TABS: Record<Tab, string> = { dates: 'Dates', access: 'Access', answers: 'Answers', changes: 'Changes', tests: 'Tests', fixes: 'Fixes' };
const VIEW: Record<Tab, (props: TabProps) => React.ReactNode> = { dates: Dates, access: Access, answers: Answers, changes: Changes, tests: Tests, fixes: Fixes };

/** The points on the line, in the client's own order. The tests count as one point, from the day they start to the day they end. */
interface Point { name: string; note: string; done: boolean; next: boolean }
function pointsOf(p: Project): Point[] {
  const plan = planOfWork(p.work, p.service), by = (k: string) => plan.find((s) => s.key === k), today = lagosDay(Date.now());
  const day = (s?: Planned) => (s?.done ? short(s.done) : s?.planned ? short(s.planned) : 'Date to agree');
  const list: Omit<Point, 'next'>[] = [
    ...(['one', 'two', 'three'] as const).map((k, i) => ({ name: `Stage ${i + 1}`, note: day(by(k)), done: Boolean(by(k)?.done) })),
    ...(by('tested') ? [{ name: 'Their tests', note: by('testing')!.done || (by('testing')!.planned ?? '9') <= today ? `until ${short(by('tested')!.done ?? by('tested')!.planned)}` : `from ${day(by('testing'))}`, done: Boolean(by('tested')!.done) || allPassed(p.work) }] : []),
    { name: 'Handover', note: day(by('handover')), done: Boolean(by('handover')?.done) }, { name: 'Free fixes end', note: by('closing')?.planned ? day(by('closing')) : 'After handover', done: Boolean(by('closing')?.done) }, { name: 'The number again', note: by('number')?.planned ? day(by('number')) : 'After handover', done: Boolean(by('number')?.done) },
  ];
  const first = list.findIndex((x) => !x.done);
  return list.map((x, i) => ({ ...x, next: i === first }));
}
export const Bar = ({ p }: { p: Project }) => { const list = pointsOf(p); return <span className="flex gap-1" aria-label={`${list.filter((x) => x.done).length} of ${list.length} points passed`}>{list.map((x) => <span key={x.name} className={cn('h-1.5 flex-1 rounded-full', x.done ? 'bg-primary' : x.next ? 'bg-[#C9A227]' : 'bg-muted-foreground/20')} />)}</span>; };

/** One client's build, from the signature to thirty days after handover. */
export function ProjectView({ p, card, act: send, billing, onBack, start = 'dates' }: { p: Project; card: Card; act: Act; billing?: Billing; onBack: () => void; start?: Tab }) {
  // One at a time, so a box he just left is saved before the button he pressed next.
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const act: Act = useCallback((action, body) => { const mine = line.current.then(() => send(action, body)); line.current = mine.catch(() => undefined); return mine; }, [send]);
  const [tab, setTab] = useState<Tab>(start), { work, sale, service, lead } = p;
  const go = (action: string, body?: Record<string, unknown>) => act(action, { id: lead.id, sale: sale.sale, ...body });
  const looks = looksOf(p), phase = phaseOf(p), days = dayCount(p, lagosDay(Date.now())), points = pointsOf(p), View = VIEW[tab];
  const tests = testsOf(work), counts: Partial<Record<Tab, string>> = { answers: `${approved(work)}/${work.answers.length}`, tests: `${tests.filter((t) => testState(t) === 'passed').length}/${tests.length}`, ...(work.changes.length && { changes: String(work.changes.filter((c) => !c.done).length) }), ...(work.fixes.length && { fixes: String(work.fixes.filter((f) => !f.fixed).length) }), access: `${openAccess(work).length} open` };
  const box = (who: 'you' | 'them', title: string, none: string) => { const list = looks.filter((l) => l.who === who); return (
    <div className={cn('rounded-2xl border bg-card p-5', who === 'you' && list.length > 0 && 'border-[#C9A227]/70')}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {list.length ? <ul className="mt-3 divide-y">{list.map((l) => <li key={l.text}><button className="group flex w-full items-start justify-between gap-4 py-2.5 text-left text-sm leading-relaxed" onClick={() => setTab(l.tab)}><span className="flex min-w-0 flex-1 gap-3"><span className={cn('mt-2 h-1.5 w-1.5 shrink-0 rounded-full', l.now ? 'bg-[#C9A227]' : 'bg-muted-foreground/40')} aria-hidden /><span className="flex-1">{l.text}</span></span><ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden /></button></li>)}</ul>
        : <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />{none}</p>}
    </div>); };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><Button size="sm" variant="ghost" onClick={onBack}><ArrowLeft className="mr-1 h-4 w-4" />All projects</Button><CopyButton text={clientUpdate(p)} label="Copy an update for them" /></div>

      <header className="overflow-hidden rounded-3xl bg-[#0F1B2D] px-6 py-7 text-[#FAF8F3] sm:px-9 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="min-w-0"><p className="text-sm font-semibold text-[#C9A227]">{SERVICES[service].name}</p><h1 className="mt-1.5 font-display text-4xl font-semibold leading-none sm:text-5xl">{nameOf(lead)}</h1>
            <p className="mt-3 text-sm text-[#FAF8F3]/75">{[work.decides && `${work.decides} decides`, work.keeper && `${work.keeper} looks after it`].filter(Boolean).join('. ')}{work.decides || work.keeper ? '.' : ''}</p></div>
          <div className="text-left sm:text-right"><p className="font-display text-4xl font-semibold leading-none lining-nums">{phase === 'finished' ? 'Finished' : work.dates.handover?.done ? 'Handed over' : days ? `Day ${days.day}${days.of >= days.day ? ` of ${days.of}` : ''}` : `Starts ${short(work.start)}`}</p><p className="mt-2 text-sm text-[#FAF8F3]/75">{phase === 'finished' ? 'Every step is done' : work.dates.handover?.done ? `On ${short(work.dates.handover.done)}` : PHASES[phase]}</p></div>
        </div>
        <ol className="mt-8 grid gap-x-3 gap-y-4 sm:mt-10 md:grid-flow-col md:auto-cols-fr">{points.map((x, i) => (
          <li key={x.name} className="relative flex items-center gap-4 md:block">
            {i > 0 && <span aria-hidden className={cn('absolute hidden h-0.5 md:block md:-left-[calc(100%-1.75rem+0.25rem)] md:right-[calc(100%+0.25rem)] md:top-[0.8rem]', points[i - 1].done && (x.done || x.next) ? 'bg-[#2FB596]' : 'bg-[#FAF8F3]/20')} />}
            <span className={cn('relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold', x.done ? 'bg-[#0E7C66] text-white' : x.next ? 'bg-[#C9A227] text-[#0F1B2D]' : 'border border-[#FAF8F3]/35 text-[#FAF8F3]/70')}>{x.done ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}</span>
            <span className="md:mt-3 md:block"><span className={cn('block text-sm font-semibold', !x.done && !x.next && 'text-[#FAF8F3]/75')}>{x.name}</span><span className="block text-xs text-[#FAF8F3]/65">{x.note}</span></span>
          </li>))}</ol>
      </header>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">{box('you', 'Waits for you', 'Nothing waits for you on this one.')}{box('them', 'Waits for them', 'You need nothing from them right now.')}</div>

      <div role="group" aria-label="Choose a page of this project" className="mb-6 mt-8 flex flex-wrap gap-2">{(Object.keys(TABS) as Tab[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}{counts[t] && <span className={cn('ml-1 text-xs font-normal', tab === t ? 'opacity-80' : 'text-muted-foreground')}>{counts[t]}</span>}</Button>)}</div>
      <section className="rounded-2xl border bg-card p-5 sm:p-7"><h2 className="sr-only">{TABS[tab]}</h2><View p={p} card={card} act={act} billing={billing} go={go} /></section>
    </div>
  );
}
