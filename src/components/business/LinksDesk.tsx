'use client';

import { useMemo, useState } from 'react';
import { CopyButton, Pick, type Act } from '@/components/leads/shared';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PAGES, PLACES, WATCHED, type Place } from '@/content/business';
import { costOn, mondayOf, placesIn, type Records } from '@/lib/leads/business';
import { DAY, lagosDay } from '@/lib/leads/score';
import { Places } from './NumbersDesk';
import { Panel, Title, WithBusiness } from './shared';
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
  return (
    <div>
      <Title name="Links and views">Use a different link in each place, and every new lead shows you where they came from.</Title>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel title="Your links" note="Choose the page that should open, then copy the link for the place you’re posting in.">
          <Pick label="Opens" className="max-w-sm" value={page} onChange={setPage} options={PAGES} />
          <ul className="mt-5 divide-y border-y">{(Object.keys(PLACES) as Place[]).map((p) => <li key={p} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"><span className="min-w-0"><span className="block font-medium">{PLACES[p]}</span><span className="block break-all text-sm text-muted-foreground">{linkFor(p, page).replace('https://www.', '')}</span></span><CopyButton text={linkFor(p, page)} /></li>)}</ul>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Start with the links in your TikTok, Instagram and YouTube profiles, and in your WhatsApp Business profile. The place is remembered only while someone is on your website. If they leave and come back another day, ask them on the call and pick it on their lead card.</p>
        </Panel>
        <Views key={mondayOf(today)} r={b.records} act={act} today={today} />
      </div>
      <Panel className="mt-6" title="What came of it" action={<Pick label="Look at" className="w-44" value={span} onChange={setSpan} options={[['1', 'This week'], ['4', 'Four weeks'], ['13', 'Three months'], ['52', 'One year']]} />}><Places n={{ places }} wide /></Panel>
    </div>
  );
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
