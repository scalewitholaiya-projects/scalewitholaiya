'use client';

import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import type { Act, Card as LeadData } from '@/components/leads/shared';
import { useDesk } from '@/components/leads/useDesk';
import { short } from '@/components/project/ProjectTabs';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { SIDE_NAMES } from '@/content/pathways';
import { Button } from '@/components/ui/button';
import { money } from '@/lib/leads/deal';
import { AIM, aimOf, incomeOf, monthText, nextBill, type InMonth, type Income } from '@/lib/leads/income';
import { unsorted } from '@/lib/leads/pathway';
import { lagosDay } from '@/lib/leads/score';
import type { Lead, Money } from '@/lib/leads/types';
import { nameOf } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';

const NAME: Record<Money, string> = { USD: 'Dollars', NGN: 'Naira' };
/** Both pairs were checked for people who see colours differently, on the light and the dark card. */
const CARE = 'bg-[#077F67] dark:bg-[#2FB596]', OTHER = 'bg-[#C08A1E] dark:bg-[#B98A2E]';
const tight = (n: number, cur: Money) => `${cur === 'NGN' ? '₦' : '$'}${new Intl.NumberFormat('en-US', n >= 10_000 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: 0 }).format(n)}`;
/** A round number a little above the biggest month, for the top line. */
function top(n: number): number { if (!n) return 0; const p = 10 ** Math.floor(Math.log10(n)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= n)!; }

/** Money that came in, month by month, and money that repeats. "ask" talks to the website, or to the practice copy. */
export function IncomeDesk({ ask, banner }: { ask: Act; banner?: string }) {
  const { data, problem, load } = useDesk(ask, banner);
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;
  return <Desk leads={data.leads} banner={banner} />;
}

/** The same page, with its cards already loaded. */
export function Desk({ leads: cards, banner }: { leads: LeadData[]; banner?: string }) {
  const [side] = useSide(), leads = cards as Lead[], CUR = ['USD', 'NGN'] as Money[], aim = aimOf(leads), loose = unsorted(leads.filter((l) => l.deal?.payments?.length)).length;
  // An empty page of naira helps nobody, so it shows only once there is some.
  const mine = CUR.map((cur) => incomeOf(leads, cur, Date.now(), 12, side)).filter((i) => i.cur === 'USD' || !bareOf(i));
  return (
    <div>
      {banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>}
      <SideBar loose={loose} what="client" />
      <div className="mb-8"><h1 className="text-3xl font-bold">Income</h1><p className="mt-1 max-w-xl text-muted-foreground">Money that arrived from {SIDE_NAMES[side].toLowerCase()}. Both sides together are at the foot of this page.</p></div>
      <div className={cn('grid grid-cols-1 gap-6', mine.length > 1 && 'xl:grid-cols-2')}>{mine.map((i) => <Ledger key={i.cur} i={i} />)}</div>
      <section className="mt-8 rounded-3xl border bg-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-6"><div><h2 className="text-lg font-semibold">Both sides together</h2><p className="mt-1 max-w-xl text-sm text-muted-foreground">Dollars and naira are never added together.</p></div>
          <div className="w-full max-w-sm text-sm"><p className="flex justify-between gap-4"><span className="font-medium">Your aim: {money(AIM.sum, 'USD')} that repeats, by client {AIM.clients}</span><span className="tabular-nums">{money(aim.sum, 'USD')}</span></p><span className="mt-2 block h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${money(aim.sum, 'USD')} of ${money(AIM.sum, 'USD')}`}><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (aim.sum / AIM.sum) * 100)}%` }} /></span><p className="mt-2 text-xs text-muted-foreground">{aim.clients === 1 ? '1 client' : `${aim.clients} clients`} on Monthly Care, from both sides</p></div></div>
        {CUR.map((cur) => incomeOf(leads, cur)).filter((i) => i.cur === 'USD' || !bareOf(i)).map((i) => <Together key={i.cur} leads={leads} all={i} />)}
      </section>
    </div>
  );
}

const bareOf = (i: Income) => !i.months.some((m) => m.care || m.other || m.back) && !i.repeats.length && !i.waiting.count && !i.paused.length;
/** Each side on its own line, and then the two of them as one. */
function Together({ leads, all }: { leads: Lead[]; all: Income }) {
  const m = (n: number) => money(n, all.cur), net = (x: InMonth) => sum(x) - x.back;
  const rows = [...(['dental', 'general', 'none'] as const).map((s) => ({ name: SIDE_NAMES[s], i: incomeOf(leads, all.cur, Date.now(), 12, s) })).filter((r, k) => k < 2 || !bareOf(r.i)), { name: 'Together', i: all }];
  const cells = (i: Income): [string, string][] => [['This month', m(net(i.months.at(-1)!))], ['Last month', m(net(i.months.at(-2)!))], ['Twelve months', m(i.months.reduce((n, x) => n + net(x), 0))], ['Repeats each month', m(i.monthly)], ['Waiting to arrive', m(i.waiting.sum)]];
  return (
    <div className="mt-6"><h3 className="text-sm font-semibold text-muted-foreground">{NAME[all.cur]}</h3>
      <table className="mt-2 hidden w-full text-left text-sm tabular-nums md:table"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-semibold">Side</th>{cells(all).map(([k]) => <th key={k} className="py-2 pl-3 text-right font-semibold">{k}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.name} className="border-b last:border-0 last:font-semibold"><td className="py-2.5 font-medium">{r.name}</td>{cells(r.i).map(([k, v]) => <td key={k} className="py-2.5 pl-3 text-right">{v}</td>)}</tr>)}</tbody></table>
      <div className="-mx-2 overflow-x-auto px-2 md:hidden"><table className={cn('mt-2 w-full text-left tabular-nums', all.cur === 'NGN' ? 'text-xs' : 'text-sm')}><thead><tr className="border-b text-xs"><th className="py-2"><span className="sr-only">What</span></th>{rows.map((r) => <th key={r.name} className="py-2 pl-2 text-right align-bottom font-semibold">{{ 'Dental practices': 'Dental', 'Every other business': 'Every other' }[r.name] ?? r.name}</th>)}</tr></thead><tbody>{cells(all).map(([k], n) => <tr key={k} className="border-b last:border-0"><th scope="row" className="py-2.5 pr-1 font-normal text-muted-foreground">{k}</th>{rows.map((r) => <td key={r.name} className="whitespace-nowrap py-2.5 pl-2 text-right last:font-semibold">{cells(r.i)[n][1]}</td>)}</tr>)}</tbody></table></div>
    </div>
  );
}

const sum = (m: InMonth) => m.care + m.other;
function Ledger({ i }: { i: Income }) {
  const { cur, months } = i, m = (n: number) => money(n, cur), here = months.at(-1)!, last = months.at(-2)!, today = lagosDay(Date.now());
  const bare = bareOf(i);
  return (
    <section className="rounded-3xl border bg-card p-5 sm:p-7" aria-label={NAME[cur]}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-5">
        <div className="min-w-44 flex-1"><h2 className="text-sm font-semibold text-muted-foreground">{NAME[cur]}</h2><p className="mt-2 font-display text-5xl font-semibold leading-none lining-nums">{m(i.monthly)}</p><p className="mt-2 text-sm text-muted-foreground">repeats each month{i.ending ? `. Another ${m(i.ending)} is ending` : ''}</p></div>
        <dl className="w-full space-y-1.5 text-sm sm:w-60">{([['This month so far', m(sum(here) - here.back)], ['Last month', m(sum(last) - last.back)], ['Waiting to arrive', i.waiting.count ? m(i.waiting.sum) : 'Nothing'], ...(i.waiting.late ? [['Late', m(i.waiting.lateSum)]] : [])] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-6"><dt className="whitespace-nowrap text-muted-foreground">{k}</dt><dd className="text-right font-semibold tabular-nums">{v}</dd></div>)}</dl>
      </div>
      {bare ? <p className="py-16 text-center text-sm text-muted-foreground">No money from this side yet.</p> : <>
        <Bars months={months} cur={cur} />
        <h3 className="mt-8 font-semibold">What repeats</h3>
        {i.repeats.length || i.paused.length ? <ul className="mt-2 divide-y border-y text-sm">{[...i.repeats.map((r) => ({ ...r, off: false })), ...i.paused.map((r) => ({ ...r, off: true }))].map((r) => { const next = nextBill(r.c, today); return (
          <li key={`${r.c.lead.id}${r.c.sale.sale}`}><a className="group flex items-center justify-between gap-4 py-3" href={`/admin-olaiya/care?open=${r.c.lead.id}`}><span className="min-w-0"><span className="block truncate font-medium">{nameOf(r.c.lead)}</span><span className="block text-muted-foreground">{r.c.name}. {r.off ? 'This month isn’t paid, so it isn’t counted' : r.until ? `Ends ${short(r.until)}` : next ? `Next month begins ${short(next)}` : ''}</span></span><span className="flex shrink-0 items-center gap-3"><span className={cn('font-semibold tabular-nums', (r.off || r.until) && 'text-muted-foreground')}>{m(r.amount)}</span><ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden /></span></a></li>); })}</ul> : <p className="mt-2 text-sm text-muted-foreground">Nobody pays {NAME[cur].toLowerCase()} each month yet.</p>}
      </>}
    </section>
  );
}

/** Twelve months, each one bar: care at the foot, everything else on top. */
function Bars({ months, cur }: { months: InMonth[]; cur: Money }) {
  const [on, setOn] = useState<number | null>(null), most = top(Math.max(...months.map(sum))), m = (n: number) => money(n, cur), best = months.reduce((b, x, i) => (sum(x) > sum(months[b]) ? i : b), 0), shown = on === null ? undefined : months[on];
  if (!most) return <p className="py-12 text-center text-sm text-muted-foreground">No money has arrived in {NAME[cur].toLowerCase()} in the last twelve months.</p>;
  return (
    <figure className="mt-8">
      <figcaption className="flex min-h-10 flex-wrap items-start justify-between gap-x-6 gap-y-1 text-sm"><span className="flex flex-wrap gap-x-5 gap-y-1">{[[CARE, 'Monthly Care'], [OTHER, 'Everything else']].map(([look, name]) => <span key={name} className="flex items-center gap-2 whitespace-nowrap"><span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-[3px]', look)} />{name}</span>)}</span>
        <span className="text-muted-foreground" aria-live="polite">{shown ? `${monthText(shown.month)}: ${m(shown.care)} care, ${m(shown.other)} other${shown.back ? `, ${m(shown.back)} sent back` : ''}` : 'Point at a month to see it'}</span></figcaption>
      <div className="mt-4 flex gap-3">
        <div className="relative w-11 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden><span className="absolute right-0 top-5 -translate-y-1/2">{tight(most, cur)}</span><span className="absolute right-0 top-[6.25rem] -translate-y-1/2">{tight(most / 2, cur)}</span><span className="absolute right-0 top-[11.25rem] -translate-y-1/2">0</span></div>
        <div className="relative min-w-0 flex-1">
          {['top-5', 'top-[6.25rem]', 'top-[11.25rem]'].map((t) => <span key={t} aria-hidden className={cn('absolute inset-x-0 h-px bg-border', t)} />)}
          <ol className="relative flex h-[11.25rem] items-end">{months.map((x, i) => { const h = (n: number) => `${(n / most) * 10}rem`, label = i === best || i === months.length - 1; return (
            <li key={x.month} className="flex h-full flex-1 justify-center"><button type="button" aria-label={`${monthText(x.month)}: ${m(sum(x))}. ${m(x.care)} from Monthly Care, ${m(x.other)} from everything else`} onMouseEnter={() => setOn(i)} onMouseLeave={() => setOn(null)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)} className={cn('flex h-full w-full flex-col items-center justify-end rounded-t-md outline-offset-2 transition-opacity', on !== null && on !== i && 'opacity-45')}>
              {label && sum(x) > 0 && <span className="mb-1 whitespace-nowrap text-[11px] font-semibold tabular-nums" aria-hidden>{tight(sum(x), cur)}</span>}
              {x.other > 0 && <span aria-hidden className={cn('block w-full max-w-6 rounded-t-[4px]', OTHER)} style={{ height: h(x.other) }} />}{x.other > 0 && x.care > 0 && <span aria-hidden className="block h-0.5" />}
              {x.care > 0 && <span aria-hidden className={cn('block w-full max-w-6', CARE, !x.other && 'rounded-t-[4px]')} style={{ height: h(x.care) }} />}
            </button></li>); })}</ol>
          <ol className="mt-2 flex text-xs text-muted-foreground" aria-hidden>{months.map((x, i) => <li key={x.month} className={cn('flex-1 text-center', i % 2 === 0 && 'max-sm:invisible', i === months.length - 1 && 'font-semibold text-foreground')}>{monthText(x.month, 'short')}</li>)}</ol>
        </div>
      </div>
      <details className="mt-4 text-sm"><summary className="cursor-pointer font-medium">The same as a list</summary><table className="mt-3 w-full text-left tabular-nums"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-semibold">Month</th><th className="py-2 text-right font-semibold">Monthly Care</th><th className="py-2 text-right font-semibold">Everything else</th><th className="py-2 text-right font-semibold">Total</th></tr></thead><tbody>{[...months].reverse().map((x) => <tr key={x.month} className="border-b last:border-0"><td className="py-2">{monthText(x.month)}</td><td className="py-2 text-right">{m(x.care)}</td><td className="py-2 text-right">{m(x.other)}</td><td className="py-2 text-right font-semibold">{m(sum(x) - x.back)}{x.back > 0 && <span className="block text-xs font-normal text-muted-foreground">{m(x.back)} sent back</span>}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
