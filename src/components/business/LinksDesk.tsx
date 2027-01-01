'use client';

import { useMemo, useState } from 'react';
import { CopyButton, Pick, type Act } from '@/components/leads/shared';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LINKED, PAGES, PLACES, WATCHED, type Place } from '@/content/business';
import { wordsFor } from '@/lib/leads/check';
import type { Pathway } from '@/content/pathways';
import { FAIR, costOn, headlinesIn, mondayOf, placesIn, toolsIn, type Records, type ToolLine } from '@/lib/leads/business';
import { DAY, lagosDay } from '@/lib/leads/score';
import { cn } from '@/lib/utils';
import { Places } from './NumbersDesk';
import { Empty, Panel, Title, WithBusiness } from './shared';
import type { Business } from './useBusiness';

const SITE = 'https://www.scalewitholaiya.com';
export const linkFor = (place: Place, page: string) => `${SITE}/from/${place}${page && `/${page}`}`;
const back = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) - n * DAY).toISOString().slice(0, 10);

/** One link for each place he posts, the week's views, and what came of them. */
export const LinksDesk = ({ ask, banner }: { ask: Act; banner?: string }) => <WithBusiness ask={ask} banner={banner}>{(b, act) => <Links b={b} act={act} />}</WithBusiness>;

/** The same page, with its records already loaded. */
export function Links({ b, act }: { b: Business; act: Act }) {
  const today = lagosDay(Date.now()), [page, setPage] = useState(''), [span, setSpan] = useState('4');
  const from = back(mondayOf(today), (Number(span) - 1) * 7), places = useMemo(() => placesIn(b.leads, b.records, (d) => d >= from, (w) => w >= from, (c) => { const months = new Set(Array.from({ length: Number(span) + 1 }, (_, i) => back(today, i * 7).slice(0, 7))); return [...months].reduce((n, m) => { const on = costOn(c, m); return on && on >= from && on <= today ? n + c.amount : n; }, 0); }), [b, from, span, today]);
  const test = useMemo(() => headlinesIn(b.leads, b.records, (d) => d >= from, (w) => w >= from), [b, from]);
  const others = useMemo(() => headlinesIn(b.leads, b.records, (d) => d >= from, (w) => w >= from, 'general'), [b, from]);
  const tools = useMemo(() => toolsIn(b.leads, (d) => d >= from), [b, from]);
  return (
    <div>
      <Title name="Links and views">Use a different link in each place, and every new lead shows you where they came from.</Title>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel title="Your links" note="Choose the page that should open, then copy the link for the place you’re posting in.">
          <Pick label="Opens" className="max-w-sm" value={page} onChange={setPage} options={PAGES} />
          <ul className="mt-5 divide-y border-y">{LINKED.map((p) => <li key={p} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"><span className="min-w-0"><span className="block font-medium">{PLACES[p]}</span><span className="block break-all text-sm text-muted-foreground">{linkFor(p, page).replace('https://www.', '')}</span></span><CopyButton text={linkFor(p, page)} /></li>)}</ul>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Start with the links in your TikTok, Instagram and YouTube profiles, and in your WhatsApp Business profile. The place is remembered only while someone is on your website. If they leave and come back another day, ask them on the call and pick it on their lead card.</p>
        </Panel>
        <Views key={mondayOf(today)} r={b.records} act={act} today={today} />
      </div>
      <Panel className="mt-6" title="What came of it" action={<Pick label="Look at" className="w-44" value={span} onChange={setSpan} options={[['1', 'This week'], ['4', 'Four weeks'], ['13', 'Three months'], ['52', 'One year']]} />}><Places n={{ places }} wide /></Panel>
      <Panel className="mt-6" title="The Lost Patient Check: your two headlines" note="Half the visitors see each one, and the page behind them is the same. One person counts once, on the phone they use."><Headlines test={test} /></Panel>
      <Panel className="mt-6" title="The Lost Customer Check: its two headlines" note="The same test, for owners of every other business."><Headlines test={others} pathway="general" /></Panel>
      <Panel className="mt-6" title="What each free tool brings" note={`People who opened a tool in ${{ '1': 'this week', '4': 'the last four weeks', '13': 'the last three months', '52': 'the last year' }[span]}, and what they did after. Someone who used two tools counts in both.`}><Tools lines={tools} /></Panel>
    </div>
  );
}

const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '');
export function Headlines({ test, pathway = 'dental' }: { test: ReturnType<typeof headlinesIn>; pathway?: Pathway }) {
  const rows: [string, 'started' | 'number' | 'left' | 'fits' | 'calls'][] = [['Started the check', 'started'], ['Saw their number', 'number'], ['Left their details', 'left'], ['Fit a Growth Call', 'fits'], ['Booked a call', 'calls']];
  return <>
    <div className="grid gap-4 md:grid-cols-2">{test.lines.map((l) => (
      <div key={l.headline} className={cn('rounded-xl border p-4', test.best === l.headline && 'border-2 border-primary')}>
        <p className="text-sm font-semibold text-muted-foreground">Headline {l.headline.toUpperCase()}{test.best === l.headline && ', ahead'}</p>
        <p className="mt-1 font-display text-xl font-semibold leading-snug">{wordsFor(pathway).HEADLINE_WORDS[l.headline].join(' ')}</p>
        <dl className="mt-3 divide-y text-sm tabular-nums"><div className="flex justify-between py-2 font-semibold"><dt>Saw it</dt><dd>{l.seen}</dd></div>{rows.map(([name, key]) => <div key={key} className="flex justify-between py-2"><dt>{name}</dt><dd>{l[key]}<span className="ml-2 inline-block w-10 text-right text-muted-foreground">{share(l[key], l.seen)}</span></dd></div>)}</dl>
      </div>))}</div>
    <p className="mt-4 text-sm font-medium">{test.says}</p>
    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Judge them on who leaves their details and who fits, and not on who presses the button. {FAIR} people each is a fair start.</p>
  </>;
}

/** Wait for about this many finished results before judging a tool. */
const ENOUGH = 30;
function Tools({ lines }: { lines: ToolLine[] }) {
  if (!lines.some((t) => t.opened)) return <Empty>Nobody opened a tool in this time.</Empty>;
  const th = 'py-2 pl-3 text-right font-semibold', num = (n: number, i: number) => <td key={i} className="py-2.5 pl-3 text-right">{n || '–'}</td>;
  return <>
    <div className="-mx-2 overflow-x-auto px-2"><table className="w-full min-w-[36rem] text-left text-sm tabular-nums"><thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2 font-semibold">Tool</th><th className={th}>Opened</th><th className={th}>Finished</th><th className={th}>Answered</th><th className={th}>Booked a call</th><th className={th}>Bought</th><th className="py-2 pl-6 font-semibold">Most came from</th></tr></thead>
      <tbody>{lines.map((t) => <tr key={t.tool} className="border-b last:border-0"><td className="py-2.5 font-medium">{t.name}</td>{[t.opened, t.finished, t.answered, t.calls, t.won].map(num)}<td className="py-2.5 pl-6 text-muted-foreground">{t.from ?? 'Not known'}</td></tr>)}</tbody></table></div>
    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Opened means they gave a name and email. Answered means they filled in the seven questions. Don’t judge a tool before about {ENOUGH} people have finished it.</p>
  </>;
}

function Views({ r, act, today }: { r: Records; act: Act; today: string }) {
  const weeks = Array.from({ length: 8 }, (_, i) => back(mondayOf(today), i * 7)), [week, setWeek] = useState(weeks[0]), [typed, setTyped] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  const value = (p: Place) => typed[p] ?? String(r.views[week]?.[p] ?? ''), choose = (w: string) => { setWeek(w); setTyped({}); };
  return (
    <Panel title="This week’s views" note="From each app’s own numbers page. It takes five minutes on Friday.">
      <Pick label="Week that began" value={week} onChange={choose} options={weeks.map((w) => [w, `${short(w)}${r.views[w] ? ', typed' : ''}`])} />
      <form className="mt-4 space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const ok = await act('weekViews', { week, views: Object.fromEntries(WATCHED.map((p) => [p, value(p)])) }); setBusy(false); if (ok) setTyped({}); }}>
        {WATCHED.map((p) => <label key={p} className="flex items-center justify-between gap-4 text-sm font-medium">{PLACES[p]}<Input className="w-36 text-right font-normal tabular-nums" inputMode="numeric" value={value(p)} onChange={(e) => setTyped({ ...typed, [p]: e.target.value })} placeholder="0" /></label>)}
        <Button type="submit" disabled={busy || !Object.keys(typed).length}>Save the week</Button>
      </form>
    </Panel>
  );
}
