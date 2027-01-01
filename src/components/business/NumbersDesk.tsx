'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Pick, type Act } from '@/components/leads/shared';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AIMS } from '@/content/business';
import { WHY } from '@/content/care';
import { BOTH, SHORT_NAMES, type Pathway } from '@/content/pathways';
import { POTS, type Pot } from '@/content/ways';
import { SIDE_LOOK, SideTag } from '@/components/side/SideBar';
import { costOn, nextMonth, numbersOf, placesIn, type Numbers, type PlaceLine, type Sum } from '@/lib/leads/business';
import { dateText, money } from '@/lib/leads/deal';
import { monthText } from '@/lib/leads/income';
import { lagosDay } from '@/lib/leads/score';
import { emptySide, together, type Side } from '@/lib/leads/sides';
import { todayOf, type TodaySide } from '@/lib/leads/today';
import { cn } from '@/lib/utils';
import { Empty, Panel, Title, WithBusiness, sumText, sums } from './shared';
import { PotsTable } from './WaysDesk';
import type { Business } from './useBusiness';

/** The front page of the admin: six numbers, what needs him, and what is behind them. "ask" talks to the website, or to the practice copy. */
export const NumbersDesk = ({ ask, banner, foot }: { ask: Act; banner?: string; foot?: ReactNode }) => <WithBusiness ask={ask} banner={banner}>{(b, act) => <Numbers_ b={b} act={act} foot={foot} />}</WithBusiness>;

/** The same page, with its records already loaded. */
export function Numbers_({ b, act, foot, first }: { b: Business; act: Act; foot?: ReactNode; first?: string }) {
  const here = lagosDay(Date.now()).slice(0, 7), [month, setMonth] = useState(first ?? here);
  const n = useMemo(() => numbersOf(b.leads, b.records, { month, rate: b.rate?.value }), [b, month]);
  const day = useMemo(() => todayOf(b.leads, b.records.prospects.list), [b]), places = useMemo(() => Object.fromEntries(BOTH.map((p) => [p, placesIn(b.leads, b.records, (d) => d.startsWith(month), (w) => w.startsWith(month), (c) => (costOn(c, month) ? c.amount : 0), p)])) as Record<Pathway, PlaceLine[]>, [b, month]);
  return (
    <div>
      <Title name="Your numbers" action={<Pick label="Month" className="w-52" value={month} onChange={setMonth} options={Array.from({ length: 12 }, (_, i) => nextMonth(here, -i)).map((m) => [m, monthText(m)])} />}>{n.over ? `${monthText(month)}, the whole month.` : `${monthText(month)}, so far.`} Only money that arrived counts. Dollars and naira are never added together.</Title>
      <Six n={n} />
      <Today list={day} />
      <Panel title="Your two sides" className="mt-6" note={`${n.over ? 'In that month' : 'This month so far'}, except Every month, which is what repeats now. Money is what arrived, before anything that went back. A free audit is never counted as a sale.`}><Sides sides={n.sides} /></Panel>
      <Needs n={n} />
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        {BOTH.map((p) => <Panel key={p} title={p === 'dental' ? 'Where dentists find you' : 'Where everyone else finds you'} note={p === 'dental' ? 'Paid adverts and cold outreach are your two ways here.' : 'Warm outreach and your content are your two ways here.'} action={<More href={`/admin-olaiya/links?side=${p}`}>Links</More>}><Places n={{ places: places[p] }} noViews={p === 'dental'} /></Panel>)}
        <Panel title="What an hour of your work earns" note="Money received for finished work, divided by the hours you wrote down. Before your costs." action={<More href="/admin-olaiya/hours">Hours</More>}><Offers n={n} /></Panel>
        <Panel title="Behind the numbers"><Behind n={n} rate={b.rate} /></Panel>
        <Pots n={n} shares={b.records.ways.shares} act={act} />
        <Panel className="xl:col-span-2" title="Six months" note="Received, and what you kept after costs."><Months n={n} /></Panel>
      </div>
      {foot}
    </div>
  );
}

const More = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className="group inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary">{children}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></a>;

function Six({ n }: { n: Numbers }) {
  const full = n.room.booked / n.room.of, top = n.places.filter((p) => p.place && p.leads)[0], care = n.repeats.clients;
  const cards: { name: string; value: string[]; note: ReactNode; bar?: number }[] = [
    { name: 'Received', value: sums(n.received), note: <>{n.received.count === 1 ? '1 payment' : `${n.received.count} payments`}{n.received.back.usd || n.received.back.ngn ? `. ${sumText(n.received.back)} went back, and is taken off` : ''}</> },
    { name: 'Kept, after costs', value: sums(n.kept), note: `Costs were ${sumText(n.spent)}. Before tax and your own pay` },
    { name: 'Comes in every month', value: sums(n.repeats), note: `${care === 1 ? '1 client' : `${care} clients`} on Monthly Care${n.repeats.paused ? `. ${n.repeats.paused} not paid, so not counted` : ''}` },
    { name: 'New leads', value: [String(n.leads.count)], note: n.leads.count ? `${n.leads.hot} hot${top ? `. Most came from ${top.name}, ${top.leads}` : ''}` : 'Nobody new in this month' },
    { name: 'Calls and sales', value: [`${n.won} from ${n.calls}`], note: `${n.won === 1 ? 'Sale' : 'Sales'} and calls in this month. Your aim is 1 sale in ${AIMS.calls} calls` },
    { name: 'Client work booked', value: [`${Math.round(n.room.booked)} of ${n.room.of} hours`], bar: full, note: `${full >= 1 ? 'Full' : full >= 60 / 76 ? 'Nearly full' : 'There’s room'}. First free start: ${short(n.room.free)}` },
  ];
  return (
    <dl className="grid grid-cols-1 overflow-hidden rounded-3xl border bg-card sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <div key={c.name} className="-mb-px -mr-px flex flex-col border-b border-r p-5 sm:p-7">
          <dt className="text-sm font-semibold text-muted-foreground">{c.name}</dt>
          <dd className="mt-2 flex-1"><span className="block space-y-0.5">{c.value.map((v, i) => <span key={v} className={cn('block font-display font-semibold leading-tight lining-nums', i ? 'text-2xl text-foreground/80' : 'text-[2.6rem]')}>{v}</span>)}</span>
            {c.bar !== undefined && <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-muted"><span className={cn('block h-full rounded-full', c.bar >= 1 ? 'bg-destructive' : c.bar >= 60 / 76 ? 'bg-[#C9A227]' : 'bg-primary')} style={{ width: `${Math.min(100, c.bar * 100)}%` }} /></span>}
            <span className="mt-3 block text-sm leading-relaxed text-muted-foreground">{c.note}</span></dd>
        </div>
      ))}
    </dl>
  );
}

const Needs = ({ n }: { n: Numbers }) => (
  <Panel title="What needs you" className="mt-6 border-primary/40">
    {n.needs.length ? <ul className="divide-y border-t">{n.needs.map((x) => <li key={x.text}><a href={x.go} className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5"><span className="min-w-0 flex-1 basis-72 leading-relaxed">{x.text}</span><span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary">{x.label}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span></a></li>)}</ul>
      : <p className="flex items-center gap-2 text-muted-foreground"><Check className="h-5 w-5 text-primary" aria-hidden />Nothing. Your numbers don’t ask for a change this week.</p>}
  </Panel>
);

const num = (v?: number) => (v === undefined ? '–' : new Intl.NumberFormat('en-GB').format(v));
export function Places({ n, wide, noViews }: { n: { places: PlaceLine[] }; wide?: boolean; /** Dentists don’t come from content, so nothing was watched. */ noViews?: boolean }) {
  if (!n.places.length) return <Empty>{noViews ? 'Nothing yet. Use the dental links in your adverts and messages, and every new dental lead shows here.' : 'Nothing yet. Put your own links in your profiles and messages first, and every new lead shows here.'}</Empty>;
  const ads = n.places.some((p) => p.spent.usd || p.spent.ngn), th = 'py-2 pl-3 text-right font-semibold';
  return (
    <div className="-mx-2 overflow-x-auto px-2"><table className="w-full min-w-[26rem] text-left text-sm tabular-nums"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-semibold">Place</th>{!noViews && <th className={th}>Views</th>}<th className={th}>Link opened</th><th className={th}>Leads</th>{wide && <th className={th}>Hot</th>}<th className={th}>Calls</th><th className={th}>Sales</th>{wide && ads && <th className={th}>Spent</th>}</tr></thead>
      <tbody>{n.places.map((p) => <tr key={p.name} className={cn('border-b last:border-0', !p.place && 'text-muted-foreground')}><td className="py-2.5 font-medium">{p.name}</td>{[...(noViews ? [] : [p.views]), p.taps, p.leads, ...(wide ? [p.hot] : []), p.calls, p.won].map((v, i) => <td key={i} className={cn('py-2.5 pl-3 text-right', i === (noViews ? 1 : 2) && 'font-semibold')}>{num(v)}</td>)}{wide && ads && <td className="py-2.5 pl-3 text-right">{p.spent.usd || p.spent.ngn ? sumText(p.spent) : '–'}</td>}</tr>)}</tbody></table></div>
  );
}

const KIND: Record<string, string> = { 'Hot leads waiting for you': 'Hot lead', 'Calls today': 'Call today', 'Did these calls happen?': 'Call to mark', 'Due today or late': 'Next step' };
/** Who to contact today, each side in its own column, and the total on top. */
function Today({ list }: { list: TodaySide[] }) {
  const all = list.reduce((n, s) => n + s.count, 0), none = list.find((s) => s.key === 'none')!;
  return (
    <Panel title={all ? `Who to contact today: ${all}` : 'Who to contact today'} className="mt-6" note="The same list as your morning email.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">{BOTH.map((p) => { const s = list.find((x) => x.key === p)!, rows = [...s.people.flatMap((x) => x.items.map((i) => ({ ...i, go: `/admin-olaiya/leads?open=${i.id}`, what: KIND[x.title] ?? x.title }))), ...s.meet.map((i) => ({ ...i, go: `/admin-olaiya/prospects?side=${p}`, what: 'New business' }))]; return (
        <section key={p} className={cn('rounded-2xl border-t-4 bg-muted/30 p-4 sm:p-5', SIDE_LOOK[p].line)}>
          <h3 className="flex items-baseline justify-between gap-4 font-semibold"><span>{s.name}</span><span className="font-display text-3xl lining-nums">{s.count}</span></h3>
          {rows.length ? <ul className="mt-2 divide-y border-t text-sm">{rows.slice(0, 6).map((r, i) => <li key={`${r.id}${i}`}><a href={r.go} className="group flex items-start justify-between gap-4 py-3"><span className="min-w-0"><span className="block font-medium">{r.name}</span><span className="block text-muted-foreground">{r.what}: {r.text}</span></span><ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden /></a></li>)}</ul> : <p className="mt-2 border-t pt-3 text-sm text-muted-foreground">Nobody waits for you on this side today.</p>}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><More href={`/admin-olaiya/leads?side=${p}`}>{rows.length > 6 ? `See all ${rows.length}` : 'Leads'}</More><More href={`/admin-olaiya/prospects?side=${p}`}>Prospects</More></p>
        </section>); })}</div>
      {none.count > 0 && <p className="mt-5 text-sm">{none.count} more {none.count === 1 ? 'waits' : 'wait'} for you, and {none.count === 1 ? 'isn’t' : 'aren’t'} on either side yet. <a href="/admin-olaiya/sort" className="font-semibold text-primary underline underline-offset-4">Sort {none.count === 1 ? 'it' : 'them'}</a></p>}
    </Panel>
  );
}

/** The two sides, each on its own line, and then the two of them as one. People on neither side yet get a line too, so nothing is hidden. */
export function Sides({ sides }: { sides: Side[] }) {
  const th = 'py-2 pl-3 text-right align-bottom font-semibold', list = [...sides.filter((s) => s.path || !emptySide(s)), together(sides)], last = (s: Side) => s.name === 'Together';
  const cells = (s: Side): [string, string][] => [...(s.met === undefined ? [] : [['Contacted first', num(s.met)] as [string, string]]), ['New leads', num(s.leads)], ['Hot', num(s.hot)], ['Growth Calls', num(s.calls)], ['Paid audits', num(s.audits)], ['Free audits', s.path === 'general' ? '–' : num(s.free)], ['Sales', num(s.won)], ['Received', sumText(s.received)], ...(s.every ? [['Every month', sumText(s.every)] as [string, string]] : [])];
  const name = (s: Side) => <span className="flex items-center gap-2.5">{s.path && <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', SIDE_LOOK[s.path].dot)} />}{s.path ? SHORT_NAMES[s.path] : last(s) ? 'Together' : 'Not sorted yet'}</span>;
  return (
    <>
      <table className="hidden w-full text-left text-sm tabular-nums lg:table"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 align-bottom font-semibold">Side</th>{cells(list[0]).map(([h]) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{list.map((s) => <tr key={s.name} className={cn('border-b last:border-0', last(s) ? 'font-semibold' : !s.path && 'text-muted-foreground')}><td className="py-2.5 font-medium">{name(s)}</td>{cells(s).map(([h, v]) => <td key={h} className={cn('py-2.5 pl-3 text-right', h === 'Received' && 'font-semibold')}>{v}</td>)}</tr>)}</tbody></table>
      <table className="w-full text-left text-sm tabular-nums lg:hidden"><thead><tr className="border-b text-xs"><th className="py-2"><span className="sr-only">What</span></th>{list.map((s) => <th key={s.name} className="py-2 pl-2 text-right align-bottom font-semibold">{s.path && <span aria-hidden className={cn('mr-1.5 inline-block h-2 w-2 rounded-full', SIDE_LOOK[s.path].dot)} />}{s.path ? (s.path === 'dental' ? 'Dental' : 'Every other') : last(s) ? 'Together' : 'Not sorted'}</th>)}</tr></thead>
        <tbody>{cells(list[0]).map(([h], i) => <tr key={h} className="border-b last:border-0"><th scope="row" className="py-2.5 pr-1 font-normal text-muted-foreground">{h}</th>{list.map((s) => <td key={s.name} className={cn('py-2.5 pl-2 text-right align-top', (last(s) || h === 'Received') && 'font-semibold')}>{cells(s)[i][1].split(' and ').map((v) => <span key={v} className="block whitespace-nowrap">{v}</span>)}</td>)}</tr>)}</tbody></table>
    </>
  );
}

const Offers = ({ n }: { n: Numbers }) => (!n.offers.length ? <Empty>No finished work has hours yet. Write down your hours from your first client, and this tells you which offer pays you best.</Empty> : (
  <table className="w-full text-left text-sm tabular-nums"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-semibold">Offer</th><th className="py-2 pl-3 text-right font-semibold">Finished</th><th className="py-2 pl-3 text-right font-semibold">Hours</th><th className="py-2 pl-3 text-right font-semibold">An hour earns</th></tr></thead>
    <tbody>{n.offers.map((o) => <tr key={`${o.path}${o.name}`} className="border-b last:border-0"><td className="py-2.5 font-medium">{o.name}{o.path && <SideTag side={o.path} className="ml-2" />}</td><td className="py-2.5 pl-3 text-right">{o.jobs}</td><td className="py-2.5 pl-3 text-right">{Math.round(o.hours)}</td><td className="whitespace-nowrap py-2.5 pl-3 text-right font-semibold">{o.hour === undefined ? 'No rate' : `About ${money(Math.round(o.hour), 'USD')}`}</td></tr>)}</tbody></table>));

function Behind({ n, rate }: { n: Numbers; rate?: Business['rate'] }) {
  const each = (s: Sum, by: number): Sum => ({ usd: Math.round((s.usd / by) * 100) / 100, ngn: Math.round(s.ngn / by) }), win = Boolean(n.winning.usd || n.winning.ngn), r = n.retention, ai = Boolean(n.ai.usd || n.ai.ngn);
  const keep = n.gotAbout && n.gotAbout > 0 && n.keptAbout !== undefined ? Math.round((n.keptAbout / n.gotAbout) * 100) : undefined, why = [...new Set(r.why)].map((w) => WHY[w].toLowerCase());
  const rows: [string, string, string][] = [
    ['Kept from each dollar', keep === undefined ? 'Nothing received yet' : keep < 0 ? 'You spent more than came in' : `${keep} cents`, `Your aim is ${AIMS.keep} cents or more, before your own pay`],
    ['Paid, but not finished yet', sumText(n.unearned), 'Money for work you still have to do. Don’t spend it yet'],
    ['New clients', String(n.newClients), !win ? 'You spent nothing on adverts or events this month' : n.newClients ? `${sumText(each(n.winning, n.newClients))} spent to win each one` : `${sumText(n.winning)} spent on winning clients`],
    ['A client has paid you, on average', n.lifetime.each === undefined ? 'Nobody has paid yet' : `About ${money(Math.round(n.lifetime.each), 'USD')}`, n.lifetime.clients < AIMS.lifetime ? `From ${n.lifetime.clients === 1 ? '1 client' : `${n.lifetime.clients} clients`}. Read it after ${AIMS.lifetime}` : `From ${n.lifetime.clients} clients`],
    ['Care clients who stayed', r.on + r.stopped ? `${r.on} of ${r.on + r.stopped}` : 'Nobody on care yet', why.length ? `The others said: ${why.join(', ')}` : 'Everyone who ever started, and who is still with you'],
    ['AI tools this month', ai ? sumText(n.ai) : '$0', n.ai.limit.usd || n.ai.limit.ngn ? `Your limits add up to ${sumText(n.ai.limit)}` : 'No limit written down yet'],
  ];
  return <><dl className="divide-y border-y text-sm">{rows.map(([name, value, note]) => <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-3"><dt className="font-medium">{name}<span className="mt-0.5 block font-normal text-muted-foreground">{note}</span></dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl>
    <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{rate ? `Lines that say “about” count naira at the official rate, ${money(rate.value, 'NGN')} to a dollar on ${dateText(rate.date)}.` : 'The official rate isn’t available now, so lines that need it wait for it.'}</p></>;
}

/** The four pots, and his own shares for them. */
function Pots({ n, shares, act }: { n: Numbers; shares: Record<Pot, number>; act: Act }) {
  const [f, setF] = useState<Record<Pot, string>>(), keys = Object.keys(POTS) as Pot[];
  return (
    <Panel title="Split what you earned" note={n.over ? 'Do this once a month, in the first week.' : 'This month so far. Split it in the first week of next month.'} action={<Button size="sm" variant="ghost" onClick={() => setF(f ? undefined : (Object.fromEntries(keys.map((k) => [k, String(shares[k])])) as Record<Pot, string>))}>{f ? 'Cancel' : 'Change the shares'}</Button>}>
      {f && <form className="mb-2 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4" onSubmit={async (e) => { e.preventDefault(); if (await act('potsSet', f)) setF(undefined); }}>{keys.map((k) => <label key={k} className="flex flex-col justify-end text-sm font-medium">{POTS[k].name}<Input inputMode="numeric" className="mt-1 font-normal" aria-label={`${POTS[k].name}, percent`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}<Button type="submit" size="sm" className="col-span-2 w-fit">Save the shares</Button></form>}
      <PotsTable earned={n.earned} shares={shares} />
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">These shares stand until your accountant tells you otherwise.</p>
    </Panel>
  );
}

const Months = ({ n }: { n: Numbers }) => {
  const of = (p: Pathway, month: string) => n.sideMonths[p].find((x) => x.month === month)!.received, money_ = (s: Sum) => sums(s).map((v) => <span key={v} className="block">{v}</span>), th = 'py-2 pl-3 text-right align-bottom font-semibold';
  return (
    <table className="w-full text-left text-sm tabular-nums"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 align-bottom font-semibold">Month</th>{BOTH.map((p) => <th key={p} className={cn(th, 'max-sm:hidden')}>{SHORT_NAMES[p]}</th>)}<th className={th}>Received, together</th><th className={th}>Kept</th></tr></thead>
      <tbody>{[...n.before].reverse().map((m) => <tr key={m.month} className={cn('border-b align-top last:border-0', m.month === n.month && 'font-semibold')}><td className="py-2.5">{monthText(m.month)}<span className="mt-0.5 block text-xs font-normal text-muted-foreground sm:hidden">{BOTH.map((p) => `${p === 'dental' ? 'Dental' : 'Other'} ${sumText(of(p, m.month))}`).join(', ')}</span></td>{BOTH.map((p) => <td key={p} className="py-2.5 pl-3 text-right max-sm:hidden">{money_(of(p, m.month))}</td>)}<td className="py-2.5 pl-3 text-right">{money_(m.received)}</td><td className="py-2.5 pl-3 text-right">{money_(m.kept)}</td></tr>)}</tbody></table>
  );
};
