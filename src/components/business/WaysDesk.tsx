'use client';

import { useState } from 'react';
import { ArrowRight, Check, Pencil, Plus } from 'lucide-react';
import { CopyButton, type Act } from '@/components/leads/shared';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { JOBS, MONEY_HOUR, REVIEW } from '@/content/ways';
import { numbersOf, potsOf } from '@/lib/leads/business';
import { add, nextMonth } from '@/lib/leads/days';
import { dateText } from '@/lib/leads/deal';
import { monthText } from '@/lib/leads/income';
import { lagosDay } from '@/lib/leads/score';
import { isMoneyWeek, reviewWeek, reviewsKept, type WayPage } from '@/lib/leads/ways';
import { cn } from '@/lib/utils';
import { Empty, Panel, Title, WithBusiness, sumText } from './shared';
import type { Business } from './useBusiness';

const TABS = { jobs: 'Jobs', friday: 'Friday review', decisions: 'Decisions' } as const;
export type WaysTab = keyof typeof TABS;
export const isWaysTab = (v: unknown): v is WaysTab => typeof v === 'string' && Object.hasOwn(TABS, v);
/** How each job is done, the Friday review, and what he decided. */
export function WaysDesk({ ask, banner, first = 'jobs' }: { ask: Act; banner?: string; first?: WaysTab }) {
  const [tab, setTab] = useState<WaysTab>(first);
  return <WithBusiness ask={ask} banner={banner}>{(b, act) => <Ways_ b={b} act={act} tab={tab} setTab={setTab} />}</WithBusiness>;
}
/** The same page, with its records already loaded. */
export function Ways_({ b, act, tab, setTab, shown }: { b: Business; act: Act; tab: WaysTab; setTab: (t: WaysTab) => void; shown?: string }) {
  return (
    <div>
      <Title name="How we work">One home for how each job is done and what you decided, so nobody has to ask you twice.</Title>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as WaysTab[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</Button>)}</div>
      {tab === 'jobs' ? <Jobs b={b} act={act} shown={shown} /> : tab === 'friday' ? <FridayTab b={b} act={act} /> : <Decisions b={b} act={act} />}
    </div>
  );
}

// ---------- jobs ----------

const asText = (p: WayPage) => [p.name, '', `It starts when: ${p.starts}`, '', ...p.steps.map((s, i) => `${i + 1}. ${s}`), '', `It’s finished when: ${p.done}`, '', `Ask Ismail when: ${p.ask}`].join('\n');
function Jobs({ b, act, shown }: { b: Business; act: Act; shown?: string }) {
  const { pages } = b.records.ways, [open, setOpen] = useState<string | undefined>(shown ?? Object.keys(pages)[0]), [edit, setEdit] = useState<string>(), page = open ? pages[open] : undefined;
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel title="The jobs" note="Start with these seven. They’re the ones a helper would take first." action={<Button size="sm" variant="outline" onClick={() => setEdit('new')}><Plus className="mr-1.5 h-4 w-4" aria-hidden />Add a job</Button>}>
        <ul className="divide-y border-t">{Object.entries(pages).map(([k, p]) => <li key={k}><button type="button" aria-pressed={k === open} onClick={() => { setOpen(k); setEdit(undefined); }} className={cn('w-full py-3.5 text-left leading-snug hover:text-primary', k === open && 'font-semibold text-primary')}>{p.name}<span className="mt-0.5 block text-sm font-normal text-muted-foreground">{p.on ? `Last done by ${p.by}, ${short(p.on)}` : 'Nobody has used this page yet'}</span></button></li>)}</ul>
      </Panel>
      {edit ? <EditJob key={edit} page={edit === 'new' ? undefined : pages[edit]} own={edit in JOBS ? 'came' : edit === 'new' ? 'new' : 'mine'} close={() => setEdit(undefined)}
        save={async (body) => { const ok = await act('pageSave', { ...body, ...(edit !== 'new' && { key: edit }) }); if (ok) setEdit(undefined); }} drop={async () => { if (await act('pageDrop', { key: edit })) { setEdit(undefined); setOpen(undefined); } }} back={async () => { if (await act('pageBack', { key: edit })) setEdit(undefined); }} />
        : page && open ? <Job key={open} page={page} act={act} id={open} change={() => setEdit(open)} /> : <Panel><Empty>Choose a job to read it.</Empty></Panel>}
    </div>
  );
}
function Job({ page: p, id, act, change }: { page: WayPage; id: string; act: Act; change: () => void }) {
  const [by, setBy] = useState(p.by ?? 'Ismail');
  return (
    <Panel title={p.name} action={<div className="flex flex-wrap gap-2"><Button size="sm" variant="ghost" onClick={change}><Pencil className="mr-1.5 h-4 w-4" aria-hidden />Change it</Button><CopyButton text={asText(p)} /></div>}>
      <p className="border-t pt-4 leading-relaxed"><strong>It starts when:</strong> {p.starts}</p>
      <ol className="mt-5 space-y-3">{p.steps.map((s, i) => <li key={i} className="flex gap-3.5 leading-relaxed"><span aria-hidden className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold tabular-nums text-primary">{i + 1}</span><span>{s}</span></li>)}</ol>
      <div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-muted p-4 text-sm leading-relaxed"><p className="font-semibold">It’s finished when</p><p className="mt-1">{p.done}</p></div>{p.ask && <div className="rounded-2xl bg-muted p-4 text-sm leading-relaxed"><p className="font-semibold">Ask Ismail when</p><p className="mt-1">{p.ask}</p></div>}</div>
      <form className="mt-6 flex flex-wrap items-end gap-3 border-t pt-5" onSubmit={(e) => { e.preventDefault(); void act('pageUsed', { key: id, by }); }}>
        <label className="text-sm font-medium">Who did it today?<Input className="mt-1 w-44 font-normal" value={by} maxLength={60} onChange={(e) => setBy(e.target.value)} /></label><Button type="submit" variant="outline" disabled={!by.trim()}><Check className="mr-1.5 h-4 w-4" aria-hidden />Done from this page</Button>
        <p className="basis-full text-sm text-muted-foreground">If a step was wrong or missing, change it now, while you remember.</p>
      </form>
    </Panel>
  );
}
function EditJob({ page, own, save, drop, back, close }: { page?: WayPage; own: 'came' | 'mine' | 'new'; save: (b: Record<string, unknown>) => Promise<void>; drop: () => Promise<void>; back: () => Promise<void>; close: () => void }) {
  const [f, setF] = useState({ name: page?.name ?? '', starts: page?.starts ?? '', steps: page?.steps.join('\n') ?? '', done: page?.done ?? '', ask: page?.ask ?? '' }), [busy, setBusy] = useState(false), label = 'block text-sm font-medium';
  const box = (k: keyof typeof f, name: string, hint: string, rows = 2) => <label className={label}>{name}<Textarea className="mt-1 font-normal" rows={rows} value={f[k]} placeholder={hint} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <Panel title={page ? 'Change this job' : 'Add a job'} note="Write it while you do the job. Someone else should be able to finish it without asking you anything.">
      <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await save(f); setBusy(false); }}>
        <label className={label}>Name, starting with what to do<Input className="mt-1 font-normal" value={f.name} maxLength={100} placeholder="Send the newsletter" onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        {box('starts', 'It starts when', 'Friday morning, once the words are approved')}{box('steps', 'Steps, one on each line', 'Open Newsletter\nPaste the words', 9)}{box('done', 'It’s finished when', 'Something another person could check')}{box('ask', 'Ask Ismail when', 'What is odd enough to stop')}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy}>Save</Button><Button type="button" variant="ghost" onClick={close}>Cancel</Button>
          {page && <span className="ml-auto flex flex-wrap gap-2">{own === 'came' && page.changed && <Button type="button" variant="ghost" onClick={() => { if (window.confirm('Go back to the words this job came with? Yours will be gone.')) void back(); }}>Use the first words</Button>}<Button type="button" variant="ghost" className="text-destructive" onClick={() => { if (window.confirm(`Delete “${page.name}”?`)) void drop(); }}>Delete</Button></span>}</div>
      </form>
    </Panel>
  );
}

// ---------- the Friday review ----------

function FridayTab({ b, act }: { b: Business; act: Act }) {
  const w = b.records.ways, [week, setWeek] = useState(() => reviewWeek(w)), was = w.reviews[week], friday = add(week, 4), first = isMoneyWeek(week), month = nextMonth(friday.slice(0, 7), -1);
  const [f, setF] = useState({ ticks: was?.ticks ?? [], jobs: [0, 1, 2].map((i) => was?.jobs[i] ?? ''), learned: was?.learned ?? '' }), kept = reviewsKept(w), now = numbersOf(b.leads, b.records, { rate: b.rate?.value }), needs = now.needs.filter((n) => !n.go.includes('tab=friday'));
  const send = (g: typeof f, done = false) => act('review', { week, ...g, jobs: g.jobs.filter((j) => j.trim()), done });
  const tick = (k: string) => { const g = { ...f, ticks: f.ticks.includes(k) ? f.ticks.filter((x) => x !== k) : [...f.ticks, k] }; setF(g); void send(g); };
  const go = (k: string) => { const r = w.reviews[k]; setWeek(k); setF({ ticks: r?.ticks ?? [], jobs: [0, 1, 2].map((i) => r?.jobs[i] ?? ''), learned: r?.learned ?? '' }); };
  const row = (x: { key: string; text: string; short?: boolean; go?: [string, string] }) => (
    <li key={x.key} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3.5"><label className="flex min-w-0 flex-1 basis-64 cursor-pointer gap-3 leading-relaxed"><input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-[#0E7C66]" checked={f.ticks.includes(x.key)} onChange={() => tick(x.key)} /><span>{x.text}{x.short && <span className="ml-2 whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">20 minutes</span>}</span></label>
      {x.go && <a href={`/admin-olaiya${x.go[0] && `/${x.go[0]}`}`} target="_blank" className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary">{x.go[1]}<ArrowRight className="h-4 w-4" aria-hidden /></a>}</li>);
  const past = Object.entries(w.reviews).filter(([k, r]) => r.at && k !== week).sort(([a], [c]) => c.localeCompare(a)), money = first ? numbersOf(b.leads, b.records, { month, rate: b.rate?.value }) : undefined;
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-6">
        <Panel title={`Friday ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${friday}T12:00:00Z`))}, 9 to 11`} note="No time today? Do only the three marked “20 minutes”. Your ticks are kept as you go." action={was?.at ? <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary"><Check className="h-4 w-4" aria-hidden />Done</span> : undefined}>
          <ul className="divide-y border-y">{REVIEW.map(row)}</ul>
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); void send(f, true); }}>
            <fieldset><legend className="text-sm font-medium">Three jobs for next week</legend><div className="mt-1 space-y-2">{f.jobs.map((j, i) => <Input key={i} aria-label={`Job ${i + 1}`} value={j} maxLength={160} placeholder={['The one that brings money', 'The one a client waits for', 'The one you keep putting off'][i]} onChange={(e) => setF({ ...f, jobs: f.jobs.map((x, n) => (n === i ? e.target.value : x)) })} />)}</div></fieldset>
            <label className="block text-sm font-medium">One line: what did you learn?<Input className="mt-1 font-normal" value={f.learned} maxLength={400} placeholder="Reply before noon on Mondays" onChange={(e) => setF({ ...f, learned: e.target.value })} /></label>
            <Button type="submit">{was?.at ? 'Save the changes' : 'Finish the review'}</Button>
          </form>
        </Panel>
        {money && <Panel title={`Your money hour, for ${monthText(month)}`} note="Once a month, in the first week.">
          <ul className="divide-y border-y">{MONEY_HOUR.map(row)}</ul>
          <PotsTable earned={money.earned} shares={w.shares} /></Panel>}
      </div>
      <div className="space-y-6">
        <Panel title="What needs you" className="border-primary/40">{needs.length ? <ul className="divide-y border-t text-sm">{needs.map((n) => <li key={n.text} className="py-3 leading-relaxed"><a href={n.go} target="_blank" className="hover:text-primary">{n.text}</a></li>)}</ul> : <p className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="h-5 w-5 text-primary" aria-hidden />Nothing in your numbers this week.</p>}</Panel>
        <Panel title="Past Fridays" note={kept.of ? `You kept ${kept.done} of the last ${kept.of}. If that drops, make it shorter, not rarer.` : undefined}>
          {past.length ? <ul className="divide-y border-t text-sm">{past.slice(0, 12).map(([k, r]) => <li key={k} className="py-3"><button type="button" className="text-left hover:text-primary" onClick={() => go(k)}><span className="font-semibold">{short(add(k, 4))}</span><span className="mt-0.5 block leading-relaxed text-muted-foreground">{r.learned}</span></button></li>)}</ul> : <Empty>Your first review shows here, with the line you learned.</Empty>}
          {week !== reviewWeek(w) && <Button size="sm" variant="outline" className="mt-4" onClick={() => go(reviewWeek(w))}>Back to this week</Button>}
        </Panel>
      </div>
    </div>
  );
}
export function PotsTable({ earned, shares }: { earned: { usd: number; ngn: number }; shares: Business['records']['ways']['shares'] }) {
  if (earned.usd <= 0 && earned.ngn <= 0) return <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Nothing to split. Money for work you haven’t finished isn’t yours to spend yet, so it isn’t counted here.</p>;
  return <table className="mt-5 w-full text-left text-sm tabular-nums"><caption className="pb-2 text-left leading-relaxed text-muted-foreground">You earned {sumText(earned)}. Money for work you haven’t finished is left out.</caption><tbody>{potsOf(earned, shares).map((p) => <tr key={p.key} className="border-t"><td className="py-2.5 font-medium">{p.name}</td><td className="py-2.5 pl-3 text-right text-muted-foreground">{p.share}%</td><td className="py-2.5 pl-3 text-right font-semibold">{sumText(p.sum)}</td></tr>)}</tbody></table>;
}

// ---------- decisions ----------

function Decisions({ b, act }: { b: Business; act: Act }) {
  const list = b.records.ways.decisions, today = lagosDay(Date.now()), empty = { chose: '', why: '', again: '', on: today }, [f, setF] = useState(empty), [many, setMany] = useState<string>(), [later, setLater] = useState<{ id: string; on: string }>(), set = (c: Partial<typeof f>) => setF({ ...f, ...c });
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel title="Write one down" note="Only the big ones: money, a promise, a person, or your name. If it’s hard to undo, sleep on it first.">
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (many !== undefined) { if (await act('decide', { many, on: f.on })) setMany(undefined); } else if (await act('decide', f)) setF(empty); }}>
          {many === undefined ? <>
            <label className="block text-sm font-medium">What you chose<Textarea className="mt-1 font-normal" rows={2} value={f.chose} placeholder="Two builds open at once, and never three" onChange={(e) => set({ chose: e.target.value })} /></label>
            <label className="block text-sm font-medium">Why<Textarea className="mt-1 font-normal" rows={2} value={f.why} placeholder="A third one makes all three late" onChange={(e) => set({ why: e.target.value })} /></label>
          </> : <label className="block text-sm font-medium">One on each line<Textarea className="mt-1 font-normal" rows={8} value={many} placeholder={`What you chose | Why | ${add(today, 90)}`} onChange={(e) => setMany(e.target.value)} /><span className="mt-1 block font-normal text-muted-foreground">Put a line like this | between the parts. The day to look again can be left out.</span></label>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Decided on<Input type="date" className="mt-1 font-normal" value={f.on} max={today} onChange={(e) => set({ on: e.target.value })} /></label>{many === undefined && <label className="text-sm font-medium">Look again on<Input type="date" className="mt-1 font-normal" value={f.again} onChange={(e) => set({ again: e.target.value })} /></label>}</div>
          <div className="flex flex-wrap gap-2"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setMany(many === undefined ? '' : undefined)}>{many === undefined ? 'Paste several' : 'Write one'}</Button></div>
        </form>
      </Panel>
      <Panel title="What you decided">{list.length ? <ul className="divide-y border-t">{list.map((d) => {
        const due = d.again && d.again <= today && !d.over;
        return <li key={d.id} className={cn('py-4', d.over && 'text-muted-foreground')}><p className="font-medium leading-relaxed">{d.chose}</p><p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{d.why}</p>
          <p className="mt-1.5 text-sm">{dateText(d.on)}{d.over ? `. Ended ${dateText(d.over)}` : d.again ? <>. <span className={cn(due && 'font-semibold text-destructive')}>{due ? 'Look at it again now' : `Look again on ${dateText(d.again)}`}</span></> : ''}</p>
          {later?.id === d.id ? <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act('decideAgain', { id: d.id, again: later.on })) setLater(undefined); }}><Input type="date" aria-label="Look again on" className="w-44" value={later.on} onChange={(e) => setLater({ id: d.id, on: e.target.value })} /><Button size="sm" type="submit">It stays until then</Button><Button size="sm" type="button" variant="ghost" onClick={() => setLater(undefined)}>Cancel</Button></form>
            : <div className="-ml-3 mt-1 flex flex-wrap">{!d.over && <><Button size="sm" variant="ghost" onClick={() => setLater({ id: d.id, on: add(today, 90) })}>It stays</Button><Button size="sm" variant="ghost" onClick={() => void act('decideAgain', { id: d.id, over: true })}>It’s over</Button></>}<Button size="sm" variant="ghost" onClick={() => { if (window.confirm('Delete this decision? If it only ended, press “It’s over” instead.')) void act('decideDrop', { id: d.id }); }}>Delete</Button></div>}</li>; })}</ul>
        : <Empty>Nothing yet. Start with the ones from your plans, so you never decide them twice.</Empty>}</Panel>
    </div>
  );
}
