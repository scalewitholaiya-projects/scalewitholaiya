'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, X } from 'lucide-react';
import { Sure } from '@/components/invoice/InvoicePanel';
import { MessageBox } from '@/components/leads/MessageBox';
import { Box, Pick, dayTime, type Act, type Card } from '@/components/leads/shared';
import { PaperOver } from '@/components/paper/PaperOver';
import { Chip, short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CLOSING, KINDS, NOTICE_DAYS, SIGNS, WHY, checklistFor, type CareKind, type Colour, type SignKey } from '@/content/care';
import { HEALTH, STATES, careLooks, checkDue, endChoices, healthOf, lookDue, messagesOf, monthName, monthNow, monthOf, openFixes, paidMonths, priceDue, priceFrom, reportBlocks, reportDue, reportMissing, signsOf, stateOf, usedIn, type CareClient, type CareState, type CareTab, type Month } from '@/lib/leads/care-plan';
import { careAmount, dateText, money } from '@/lib/leads/deal';
import { lagosDay } from '@/lib/leads/score';
import type { CareEntry } from '@/lib/leads/types';
import { nameOf } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';

export const STATE_LOOK: Record<CareState, 'good' | 'wait' | 'bad' | 'calm'> = { waiting: 'calm', starts: 'calm', on: 'good', paused: 'bad', ending: 'wait', closing: 'bad', ended: 'calm' };
const DOT: Record<Colour, string> = { green: 'bg-primary', amber: 'bg-[#C9A227]', red: 'bg-red-600' };
const today = () => lagosDay(Date.now());
const DAYMS = 86_400_000, dayPlus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAYMS).toISOString().slice(0, 10);
const H = ({ children }: { children: ReactNode }) => <h3 className="text-lg font-semibold">{children}</h3>;
const Note = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn('max-w-3xl text-sm leading-relaxed text-muted-foreground', className)}>{children}</p>;
type Go = (action: string, body?: Record<string, unknown>) => Promise<any>;
interface TabProps { c: CareClient; card: Card; act: Act; go: Go; month?: Month }

/** The month as a row of days: what was done on which day, and where the next invoice goes. */
function Strip({ c, month }: { c: CareClient; month: Month }) {
  const n = Math.round((Date.parse(month.to) - Date.parse(month.from)) / DAYMS) + 1, now = today(), goes = c.care.stop || !month.paid ? undefined : dayPlus(month.to, -6);
  const on = (d: string) => c.care.log.filter((e) => e.on === d);
  return (
    <div className="mt-8 sm:mt-10">
      <ol className="flex h-9 items-end gap-[3px]" aria-label="Days of this month">{Array.from({ length: n }, (_, i) => { const d = dayPlus(month.from, i), list = on(d), check = list.find((e) => e.kind === 'check'), bad = check?.ok === false || list.some((e) => e.kind === 'fix'); return (
        <li key={d} title={list.map((e) => `${KINDS[e.kind]}: ${e.what}`).join('. ') || undefined} className={cn('flex-1 rounded-[3px]', list.length ? 'h-9' : 'h-3', d === goes ? 'bg-[#C9A227]' : list.length ? (bad ? 'bg-[#E08A5B]' : 'bg-[#2FB596]') : d <= now ? 'bg-[#FAF8F3]/45' : 'bg-[#FAF8F3]/15', d === now && 'ring-2 ring-[#FAF8F3] ring-offset-2 ring-offset-[#0F1B2D]')}><span className="sr-only">{short(d)}{list.length ? `: ${list.length} done` : ''}</span></li>); })}</ol>
      <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs text-[#FAF8F3]/75"><span>{short(month.from)}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-1">{([['bg-[#2FB596]', 'Something done'], ['bg-[#E08A5B]', 'A problem'], ...(goes ? [['bg-[#C9A227]', 'Next invoice goes']] : [])] as [string, string][]).map(([dot, name]) => <span key={name} className="flex items-center gap-1.5 whitespace-nowrap"><span aria-hidden className={cn('h-2 w-2 rounded-[2px]', dot)} />{name}</span>)}</span><span>{short(month.to)}</span></div>
    </div>
  );
}

// ---------- this month ----------

/** Writes down one thing he did, or a problem they told him about. */
function Add({ c, go }: { c: CareClient; go: Go }) {
  const [kind, setKind] = useState<CareKind>('check'), [ok, setOk] = useState(true), [what, setWhat] = useState(''), [n, setN] = useState(''), [on, setOn] = useState(today());
  const count = kind === 'answers' ? 'How many answers' : kind === 'help' ? 'How many minutes' : '';
  const hint: Record<CareKind, string> = { check: ok ? 'Everything passed' : 'The alert arrived 3 hours late', fix: 'The booking page shows the wrong hours', answers: 'New prices for the spring', help: 'How to export the lead list', improve: 'The assistant now asks for the area first', tidy: 'Counted your enquiries. Three had no reply, so I told your team', call: 'We went through the report' };
  return (
    <form className="rounded-2xl border bg-muted/40 p-5" onSubmit={async (e) => { e.preventDefault(); if (await go('careLog', { kind, what, on, ...(kind === 'check' && { ok }), ...(count && { n }) })) { setWhat(''); setN(''); setOk(true); } }}>
      <H>Write down what you did</H>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_9.75rem]">
        <Pick label="What was it?" value={kind} onChange={(v) => setKind(v as CareKind)} options={Object.entries(KINDS).filter(([k]) => ['check', 'fix'].includes(k) || c.limit[k as 'help'] > 0).map(([k, v]): [string, string] => [k, k === 'fix' ? 'Something to fix' : v])} />
        <label className="block text-sm font-medium">{kind === 'fix' ? 'They told you on' : 'On'}<Input type="date" className="mt-1 font-normal" value={on} max={today()} onChange={(e) => setOn(e.target.value)} /></label>
      </div>
      {kind === 'check' && <>
        <ul className="mt-4 grid gap-x-8 gap-y-1.5 text-sm text-muted-foreground sm:grid-cols-2">{checklistFor(c.sale.path ?? c.lead.pathway).map((x) => <li key={x} className="relative pl-5 before:absolute before:left-1 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[#C9A227]">{x}</li>)}</ul>
        <div role="group" aria-label="How the check went" className="mt-4 flex flex-wrap gap-2"><Button type="button" size="sm" variant={ok ? 'default' : 'outline'} aria-pressed={ok} onClick={() => setOk(true)}>It all passed</Button><Button type="button" size="sm" variant={ok ? 'outline' : 'default'} aria-pressed={!ok} onClick={() => setOk(false)}>I found a problem</Button></div></>}
      <div className={cn('mt-4 grid gap-3', count && 'sm:grid-cols-[1fr_9.75rem]')}><label className="block text-sm font-medium">{kind === 'check' && ok ? 'Anything to remember' : 'In a few words'}<Input className="mt-1 font-normal" value={what} onChange={(e) => setWhat(e.target.value)} placeholder={hint[kind]} /></label>
        {count && <label className="block text-sm font-medium">{count}<Input inputMode="numeric" className="mt-1 font-normal" value={n} onChange={(e) => setN(e.target.value)} /></label>}</div>
      <Button type="submit" className="mt-4" disabled={!on || (!what.trim() && !(kind === 'check' && ok))}>{kind === 'fix' ? 'Add this fix' : 'Save it'}</Button>
      {kind === 'check' && !ok && <p className="mt-3 text-sm text-muted-foreground">Add what needs mending as a fix too, so it stays on your list until it’s done.</p>}
    </form>
  );
}
/** Their own page, opened every morning the way a visitor would. */
function PageCard({ c, go }: { c: CareClient; go: Go }) {
  const page = c.care.page, [edit, setEdit] = useState(false), [form, setForm] = useState({ url: '', form: true, words: '' }), [busy, setBusy] = useState(false), falls = [...(page?.falls ?? [])].reverse().slice(0, 3), closed = Boolean(c.care.ended);
  const open = () => { setForm({ url: page?.url ?? c.lead.business.website ?? '', form: page ? Boolean(page.form) : true, words: page?.words ?? '' }); setEdit(true); };
  const look = async () => { setBusy(true); await go('carePageNow'); setBusy(false); };
  return (
    <section><H>Their page</H>
      {page && !edit ? <div className={cn('mt-3 rounded-xl border p-4 text-sm', page.down && 'border-red-600/50')}>
        <p className="flex items-center gap-2 font-medium"><span aria-hidden className={cn('h-2.5 w-2.5 rounded-full', page.down ? 'bg-red-600' : page.last ? 'bg-primary' : 'bg-muted-foreground/30')} />{page.down ? page.down.why : page.last ? `Fine${page.form ? ', with its form' : ''}` : 'Not looked at yet'}</p>
        <p className="mt-1 break-words text-muted-foreground"><a className="underline underline-offset-2" href={page.url} target="_blank" rel="noopener noreferrer">{page.url.replace(/^https?:\/\/|\/$/g, '')}</a>{page.down ? `. Since ${short(lagosDay(Date.parse(page.down.since)))}` : page.last ? `. Opened ${dayTime(page.last.at)}` : ''}</p>
        {falls.length > 0 && <ul className="mt-3 space-y-1 border-t pt-3 text-muted-foreground">{falls.map((f) => <li key={f.from}>{short(lagosDay(Date.parse(f.from)))}: {f.why}. Back {short(lagosDay(Date.parse(f.to)))}</li>)}</ul>}
        {!closed && <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant={page.down ? 'default' : 'outline'} disabled={busy} onClick={() => void look()}>{busy ? 'Opening it…' : 'Look now'}</Button><Button size="sm" variant="ghost" onClick={open}>Change</Button></div>}</div>
        : !closed && (edit ? <form className="mt-3 space-y-3 rounded-xl border bg-muted/40 p-4" onSubmit={async (e) => { e.preventDefault(); if (await go('carePage', form)) { setEdit(false); await look(); } }}>
          <label className="block text-sm font-medium">The address<Input className="mt-1 bg-background font-normal" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="brightrooms.com" /></label>
          <label className="flex items-center gap-3 text-sm"><Checkbox checked={form.form} onCheckedChange={(v) => setForm({ ...form, form: v === true })} />It has an enquiry form</label>
          <label className="block text-sm font-medium">Words that must always be on it, if you like<Input className="mt-1 bg-background font-normal" value={form.words} onChange={(e) => setForm({ ...form, words: e.target.value })} placeholder="Book a clean" /></label>
          <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={!form.url.trim()}>Save, and look now</Button><Button type="button" size="sm" variant="ghost" onClick={() => setEdit(false)}>Not now</Button>{page && <Button type="button" size="sm" variant="ghost" onClick={async () => { if (await go('carePage', { drop: true })) setEdit(false); }}>Stop looking</Button>}</div></form>
          : <Button size="sm" variant="outline" className="mt-3" onClick={open}>Add its address</Button>)}
      <Note className="mt-2">It’s opened once every morning, and you get an email if it doesn’t open or its form is gone. Nothing is ever sent through the form, so your own check still sends the test enquiry.</Note></section>
  );
}
function MonthTab({ c, go, month }: TabProps) {
  const fixes = openFixes(c), log = [...c.care.log].reverse(), now = today(), [all, setAll] = useState(false), used = month ? usedIn(c, month) : [];
  const shown = all ? log : log.filter((e) => !month || e.on >= month.from).slice(0, 12), press = (e: CareEntry, set: Record<string, unknown>) => void go('careLog', { row: e.id, ...set });
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_1fr]">
      <div className="space-y-8">
        {!c.care.ended && <Add c={c} go={go} />}
        <section><H>The record</H>
          {shown.length ? <ul className="mt-3 divide-y border-y">{shown.map((e) => <li key={e.id} className="grid grid-cols-[5.5rem_1fr_auto] items-start gap-x-4 gap-y-1 py-3 text-sm"><span className="pt-0.5 text-muted-foreground">{short(e.on)}</span><span className="min-w-0"><span className="font-medium">{KINDS[e.kind]}{e.kind === 'answers' ? `: ${e.n}` : e.kind === 'help' ? `: ${e.n} minutes` : ''}</span><span className="block leading-relaxed">{e.what}{e.kind === 'fix' && <span className="text-muted-foreground">{e.fixed ? `. Fixed ${short(e.fixed)}` : e.began ? `. Started ${short(e.began)}` : '. Not started'}</span>}</span></span>
            <span className="flex items-center gap-1">{e.kind === 'check' && <Chip look={e.ok === false ? 'bad' : 'good'}>{e.ok === false ? 'Problem' : 'Passed'}</Chip>}{!c.care.ended && <button aria-label={`Take out: ${e.what}`} className="rounded-full p-1.5 text-muted-foreground hover:bg-muted" onClick={() => void go('careLog', { drop: e.id })}><X className="h-3.5 w-3.5" /></button>}</span></li>)}</ul> : <Note className="mt-3">Nothing is written down for this month yet.</Note>}
          {log.length > shown.length && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setAll(true)}>Show everything since the start</Button>}</section>
      </div>
      <div className="space-y-8">
        <section><H>What they’ve used</H><Note className="mt-1">{month ? `${short(month.from)} to ${short(month.to)}. ` : ''}More than this needs a price they’ve said yes to in writing.</Note>
          <ul className="mt-4 space-y-4">{used.map((u) => <li key={u.kind}><div className="flex items-baseline justify-between gap-4 text-sm"><span className="font-medium">{u.name}</span><span className={cn('tabular-nums', u.used > u.most && 'font-semibold text-red-700 dark:text-red-400')}>{u.used} of {u.most}{u.unit ? ` ${u.unit}` : ''}</span></div><span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted"><span className={cn('block h-full rounded-full', u.used > u.most ? 'bg-red-600' : 'bg-primary')} style={{ width: `${Math.min(100, u.most ? (u.used / u.most) * 100 : 100)}%` }} /></span></li>)}</ul></section>
        <PageCard c={c} go={go} />
        <section><H>Fixes still open</H>{fixes.length ? <ul className="mt-3 space-y-3">{fixes.map((f) => <li key={f.id} className="rounded-xl border p-4 text-sm"><p className="font-medium leading-relaxed">{f.what}</p><p className="mt-1 text-muted-foreground">They told you {short(f.on)}{f.began ? `. You started ${short(f.began)}` : ''}</p>{!c.care.ended && <div className="mt-3 flex flex-wrap gap-2">{!f.began && <Button size="sm" variant="outline" onClick={() => press(f, { began: now })}>I started today</Button>}<Button size="sm" onClick={() => press(f, { fixed: now })}>It’s fixed</Button></div>}</li>)}</ul> : <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />Nothing is broken.</p>}</section>
      </div>
    </div>
  );
}

// ---------- how they are doing ----------

function HealthTab({ c, go }: TabProps) {
  const now = today(), signs = signsOf(c, now), health = healthOf(c, now), due = lookDue(c), [look, setLook] = useState({ worth: '', score: '', note: '' });
  return (
    <div className="space-y-10">
      <section><H>Six plain signs</H><Note className="mt-1">One red, or two ambers, means a call the same week. Two of them follow your record by themselves. You answer the other four, and they’re asked again after five weeks.</Note>
        <p className="mt-4 flex items-center gap-2 text-sm"><span aria-hidden className={cn('h-3 w-3 rounded-full', health.is ? DOT[health.is] : 'bg-muted-foreground/30')} /><span className="font-semibold">{health.is ? HEALTH[health.is] : 'Not looked at yet'}.</span> {health.is && health.why}</p>
        <ul className="mt-4 divide-y border-y">{signs.map((s) => <li key={s.key} className="grid gap-x-6 gap-y-2 py-4 lg:grid-cols-[14rem_1fr] lg:items-center"><span className="flex items-center gap-3 font-medium"><span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', s.is ? DOT[s.is] : 'bg-muted-foreground/30')} />{s.ask}</span>
          {SIGNS[s.key].own && !c.care.ended ? <span className="flex flex-wrap items-center gap-2">{(['green', 'amber', 'red'] as Colour[]).map((k) => <Button key={k} size="sm" variant={s.is === k ? 'default' : 'outline'} aria-pressed={s.is === k} className="h-auto min-h-8 whitespace-normal py-1.5 text-left" onClick={() => void go('careSign', { key: s.key as SignKey, is: s.is === k ? '' : k })}>{SIGNS[s.key][k]}</Button>)}{s.old && <Chip look="wait">Ask again</Chip>}</span> : <span className="text-sm text-muted-foreground">{s.says}</span>}</li>)}</ul></section>
      <section><H>The three-month look back</H><Note className="mt-1">Fifteen minutes with them, every three months. {due && `The next one is due ${short(due)}.`} Ask what their number is now, what has been annoying them, and whether this is still worth what they pay. If it isn’t, offer a smaller plan or a clean end.</Note>
        {c.care.looks.length > 0 && <ul className="mt-4 divide-y border-y text-sm">{[...c.care.looks].reverse().map((l) => <li key={l.on} className="grid grid-cols-[5.5rem_1fr_auto] gap-4 py-3"><span className="text-muted-foreground">{short(l.on)}</span><span>{l.note ?? 'No note'}{l.score !== undefined && <span className="text-muted-foreground">. They gave it {l.score} out of 10</span>}</span><Chip look={l.worth ? 'good' : 'bad'}>{l.worth ? 'Worth it' : 'Not worth it'}</Chip></li>)}</ul>}
        {!c.care.ended && <form className="mt-4 grid gap-3 rounded-2xl border bg-muted/40 p-5 sm:grid-cols-[1fr_11rem] sm:items-end" onSubmit={async (e) => { e.preventDefault(); if (await go('careLook', { worth: look.worth === 'yes', score: look.score, note: look.note })) setLook({ worth: '', score: '', note: '' }); }}>
          <Pick label="Is it still worth it to them?" value={look.worth} onChange={(worth) => setLook({ ...look, worth })} options={[['', 'Choose after the call'], ['yes', 'Yes'], ['no', 'No, or not at this price']]} /><label className="block text-sm font-medium">Out of 10, if they said<Input inputMode="numeric" className="mt-1 font-normal" value={look.score} onChange={(e) => setLook({ ...look, score: e.target.value })} /></label>
          <label className="block text-sm font-medium sm:col-span-2">What they said<Textarea rows={2} className="mt-1 bg-background font-normal" value={look.note} onChange={(e) => setLook({ ...look, note: e.target.value })} placeholder="It saves an hour a day. They’d like the reminder a day earlier." /></label><Button type="submit" className="justify-self-start" disabled={!look.worth}>Save this call</Button></form>}
      </section>
    </div>
  );
}

// ---------- the report ----------

function ReportTab({ c, card, act, go }: TabProps) {
  const now = today(), list = paidMonths(c).filter((m) => m.from <= now).reverse(), [k, setK] = useState(() => reportDue(c, now)?.k ?? list[0]?.k), [see, setSee] = useState(false), m = list.find((x) => x.k === k), work = c.build?.work;
  const close = useCallback(() => setSee(false), []);
  if (!m) return <Note>Their first report comes at the end of the first month they’ve paid for.</Note>;
  const own = c.care.months.find((x) => x.k === m.k), set = (key: string) => (v: string) => go('careMonth', { k: m.k, set: { [key]: v } }), v = (x?: number) => (x === undefined ? '' : String(x)), missing = reportMissing(c, m), full = c.limit.report, early = m.to >= now;
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <Pick label="Which month" value={String(m.k)} onChange={(x) => setK(Number(x))} options={list.map((x): [string, string] => [String(x.k), `${monthName(x)}${c.care.months.find((y) => y.k === x.k)?.sent ? ', sent' : ''}`])} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{([['came', 'New enquiries'], ...(full ? [['booked', 'Bookings']] : []), ['waiting', 'Still waiting for a person']] as ['came', string][]).map(([key, name]) => <Box key={`${m.k}${key}`} type="number" label={name} value={v(own?.[key])} save={set(key)} />)}</div>
        {full && <Box key={`${m.k}n`} type="number" label={`Their number: ${work?.number.what ?? 'the one you agreed'}`} value={v(own?.number)} save={set('number')} hint={work?.number.before !== undefined ? `It was ${work.number.before} before you began` : undefined} />}
        <Box key={`${m.k}s`} area label="One thing you suggest next, if there is one" value={own?.suggest ?? ''} save={set('suggest')} hint="Send the reminder a day earlier" />
        {full && <Box key={`${m.k}w`} area label="Two honest sentences of your own" value={own?.words ?? ''} save={set('words')} hint="March was busy, and nobody waited more than a day. I’d like us to fix the Friday gap next." />}
        <Note>Checks, fixes and everything else come from your record. You only write what isn’t there.</Note>
      </div>
      <div>
        {own?.sent ? <div className="rounded-2xl border border-primary/50 bg-primary/5 p-5"><p className="font-display text-2xl font-semibold">Sent on {dateText(own.sent)}.</p><div className="mt-3 flex flex-wrap gap-2">{full && <Button size="sm" variant="outline" onClick={() => setSee(true)}>See it</Button>}<Button size="sm" variant="ghost" onClick={() => void go('careMonth', { k: m.k, sent: '' })}>It wasn’t sent</Button></div></div>
          : <div className="space-y-4">
            {early && <p className="rounded-lg bg-muted/60 p-4 text-sm">This month runs until {short(m.to)}, so its {full ? 'report' : 'note'} isn’t finished yet.</p>}
            {missing.length > 0 && <p className="rounded-lg border border-amber-500/60 p-4 text-sm">Still to write: {missing.join(', ')}.</p>}
            {full && <div className="flex flex-wrap gap-2"><Button onClick={() => setSee(true)}>See the report</Button><Button variant="outline" disabled={early || missing.length > 0} onClick={() => void go('careMonth', { k: m.k, sent: now })}>I sent the report</Button></div>}
            {full && <Note>Open it and press “Save as PDF”, then attach that file to your own email. Nothing goes by itself.</Note>}
            <MessageBox lead={card} message={messagesOf(c, Date.now(), m).month} act={async (a, b) => { const got = await act(a, b); if (got && a === 'wrote' && !early && !missing.length) await go('careMonth', { k: m.k, sent: now }); return got; }} />
          </div>}
      </div>
      {see && <PaperOver title="Monthly report" no={monthName(m)} to={c.lead.business.name ?? c.lead.name} person={c.lead.name} side={{ name: 'Your plan', text: c.name }} blocks={reportBlocks(c, m)} onClose={close} />}
    </div>
  );
}

// ---------- the plan, the price and the end ----------

function PlanTab({ c, go, card }: TabProps) {
  const now = today(), cur = c.sale.currency ?? 'USD', state = stateOf(c, now), k = monthNow(c, now), price = careAmount(c.sale, Math.max(0, k)), next = c.care.prices.find((p) => p.k > k), looks = priceDue(c), stop = c.care.stop, choices = endChoices(c);
  const [rise, setRise] = useState({ amount: '', told: '' }), [end, setEnd] = useState({ last: '', why: '', words: '', asked: now }), [from, setFrom] = useState(''), [sure, setSure] = useState(false);
  const start = rise.told ? priceFrom(c, rise.told) : undefined, choice = choices.find((x) => x.last === end.last), closed = Boolean(c.care.ended);
  const pays = c.deal.payments.filter((p) => p.sale === c.sale.sale && p.part !== undefined && p.status !== 'cancelled').sort((a, b) => b.part! - a.part!).slice(0, 6), paused = state === 'paused' ? monthOf(c, k) : undefined;
  return (
    <div className="space-y-10">
      {paused && <section className="rounded-2xl border border-red-600/50 p-5"><H>Paused: the month from {dateText(paused.from)} isn’t paid</H><Note className="mt-1">Their system keeps running, and you do no care work until the money comes. There’s no late fee, and no other invoice goes. When the money arrives, record it on their lead card and the care carries on. If they want to miss some days, start the month again on a new day.</Note>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void go('careRestart', { from }); }}><label className="block text-sm font-medium">Start again on<Input type="date" min={now} className="mt-1 w-44 font-normal" value={from} onChange={(e) => setFrom(e.target.value)} /></label><Button type="submit" variant="outline" disabled={!from}>Start again, with a new invoice</Button></form></section>}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <section><H>Their months</H><ul className="mt-3 divide-y border-y text-sm">{pays.map((p) => { const m = monthOf(c, p.part!); return <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{m ? `${short(m.from)} to ${short(m.to)}` : p.what}<span className="block text-muted-foreground">{p.bill?.no ?? p.number}</span></span><span className="flex items-center gap-3"><span className="tabular-nums">{money(p.amount, p.currency)}</span><Chip look={p.status === 'paid' ? 'good' : 'wait'}>{p.status === 'paid' ? 'Paid' : 'Waiting'}</Chip></span></li>; })}{!pays.length && <li className="py-3 text-muted-foreground">No invoice yet.</li>}</ul>
          <Button asChild size="sm" variant="outline" className="mt-3"><a href="/admin-olaiya/leads">Open their lead card</a></Button></section>

        <section><H>Price</H><p className="mt-3"><span className="font-display text-4xl font-semibold lining-nums">{price === undefined ? 'Not set' : money(price, cur)}</span> <span className="text-sm text-muted-foreground">a month</span></p>
          {next ? <p className="mt-3 rounded-lg bg-muted/60 p-4 text-sm">It becomes <span className="font-semibold">{money(next.amount, cur)}</span> from {dateText(monthOf(c, next.k)!.from)}. You told them on {dateText(next.told)}. {!closed && !monthOf(c, next.k)?.pay && <button className="underline underline-offset-2" onClick={() => void go('carePrice', { undo: true })}>Take it back</button>}</p>
            : !closed && !stop && <><Note className="mt-3">Look at it every six months{looks ? `, next on ${short(looks)}` : ''}. A new price starts only with a month that begins at least {NOTICE_DAYS} days after you told them, so tell them first.</Note>
              <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await go('carePrice', rise)) setRise({ amount: '', told: '' }); }}><label className="block text-sm font-medium">New price, in {cur === 'NGN' ? 'naira' : 'dollars'}<Input inputMode="decimal" className="mt-1 font-normal" value={rise.amount} onChange={(e) => setRise({ ...rise, amount: e.target.value })} /></label><label className="block text-sm font-medium">You told them on<Input type="date" max={now} className="mt-1 font-normal" value={rise.told} onChange={(e) => setRise({ ...rise, told: e.target.value })} /></label>
                <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><Button type="submit" size="sm" disabled={!rise.amount || !start}>{start ? `Change it from ${dateText(start.from)}` : 'Change the price'}</Button><Button type="button" size="sm" variant="ghost" onClick={() => void go('carePrice', { same: true })}>I looked, and it stays the same</Button></div></form></>}
          <Note className="mt-3">Another plan is another quotation: end this one, then start another sale.</Note></section>
      </div>

      <section className={cn('rounded-2xl border p-5 sm:p-6', stop && !closed && 'border-[#C9A227]/70')}>
        <H>{closed ? `Ended on ${dateText(stop!.last)}` : stop ? `Ending on ${dateText(stop.last)}` : 'When they want to stop'}</H>
        {!stop ? <><Note className="mt-1">They can stop on any day before a new month begins, with no fee. There’s a button for it on every invoice for their care, and you’re told straight away. If they write to you instead, choose the last day, and no invoice goes after it.</Note>
          {choices.length ? <div className="mt-4 space-y-4">
            <fieldset className="space-y-2"><legend className="sr-only">Their last day</legend>{choices.map((x) => <label key={x.last} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm', end.last === x.last && 'border-primary bg-primary/5')}><input type="radio" name="last" className="mt-1 accent-[#0E7C66]" checked={end.last === x.last} onChange={() => { setEnd({ ...end, last: x.last }); setSure(false); }} /><span><span className="font-medium">{x.name}</span><span className="block text-muted-foreground">{x.note}{x.back.length ? ` You send back ${money(x.back.reduce((n, p) => n + p.paid!.amount, 0), cur)} for the month they won’t have.` : ''}</span></span></label>)}</fieldset>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_9.75rem]"><Pick label="Why, if they said" value={end.why} onChange={(why) => setEnd({ ...end, why })} options={[['', 'Not known'], ...Object.entries(WHY)]} /><label className="block text-sm font-medium">In their words<Input className="mt-1 font-normal" value={end.words} onChange={(e) => setEnd({ ...end, words: e.target.value })} /></label><label className="block text-sm font-medium">They told you on<Input type="date" max={now} className="mt-1 font-normal" value={end.asked} onChange={(e) => setEnd({ ...end, asked: e.target.value })} /></label></div>
            {!sure ? <Button variant="outline" disabled={!choice} onClick={() => setSure(true)}>End their care</Button> : choice && <Sure yes="Yes, end it" onNo={() => setSure(false)} onYes={() => go('careStop', end)}><p>Their last day is <span className="font-semibold">{dateText(choice.last)}</span>, and no invoice goes after that.{choice.cancels.length > 0 && ` ${choice.cancels.map((p) => p.bill?.no ?? p.what).join(' and ')} is cancelled, and they get an email that says so.`}</p></Sure>}
          </div> : <Note className="mt-3">Add the day their first month starts first, on their lead card.</Note>}</>
          : <>
            <Note className="mt-1">{stop.them ? 'They pressed “Stop Monthly Care” on their invoice page' : 'They told you'} on {dateText(stop.asked)}.{stop.why ? ` Reason: ${WHY[stop.why].charAt(0).toLowerCase()}${WHY[stop.why].slice(1)}.` : ''}{stop.words ? ` “${stop.words}”` : ''}</Note>
            {(c.care.back ?? []).map((b) => <div key={b.pay} className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/60 p-4 text-sm"><span>{b.on ? `You sent back ${money(b.amount, cur)} on ${dateText(b.on)}.` : `Send back ${money(b.amount, cur)} from your bank, for a month they won’t have.`}</span>{!b.on && <Button size="sm" onClick={() => void go('careBack', { pay: b.pay, on: now })}>I sent it today</Button>}</div>)}
            <ol className="mt-5 divide-y border-y">{CLOSING.map(([key, words]) => { const on = c.care.closing[key]; return <li key={key} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><span className={cn('flex items-center gap-3 font-medium', on && 'text-muted-foreground')}>{on ? <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-primary" /> : <Circle aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />}{words}</span>{closed ? <span className="text-muted-foreground">{short(on)}</span> : on ? <span className="text-muted-foreground">{short(on)} <button className="ml-2 underline underline-offset-2" onClick={() => void go('careClose', { key })}>Undo</button></span> : <Button size="sm" variant="outline" onClick={() => void go('careClose', { key, on: now })}>Done today</Button>}</li>; })}</ol>
            {!closed && <div className="mt-4 flex flex-wrap gap-2"><Button disabled={state !== 'closing' || Object.keys(c.care.closing).length < CLOSING.length} onClick={() => void go('careClose')}>Close their care</Button>{state !== 'closing' && <Button variant="ghost" onClick={() => void go('careStay')}>They’re staying after all</Button>}</div>}
          </>}
      </section>
    </div>
  );
}

function Words({ c, card, act }: TabProps) {
  const now = today(), list = messagesOf(c), state = stateOf(c, now), [pick, setPick] = useState<keyof typeof list>(state === 'paused' ? 'unpaid' : c.care.stop ? 'stop' : healthOf(c, now).is === 'red' ? 'unhappy' : (lookDue(c) ?? '9') <= now ? 'look' : 'month');
  return <div className="max-w-3xl"><Pick label="Which message" value={pick} onChange={(v) => setPick(v as typeof pick)} options={Object.entries(list).map(([k, m]): [string, string] => [k, m.name])} /><div className="mt-4"><MessageBox key={pick} lead={card} message={list[pick]} act={act} /></div></div>;
}

export const TABS = { month: 'This month', health: 'How they’re doing', report: 'Report', plan: 'Price and ending', words: 'Messages' } as const;
const VIEW: Record<keyof typeof TABS, (p: TabProps) => ReactNode> = { month: MonthTab, health: HealthTab, report: ReportTab, plan: PlanTab, words: Words };

/** One client's care: the month, what waits, and everything he does for them. */
export function CareView({ c, card, act: send, onBack, start }: { c: CareClient; card: Card; act: Act; onBack: () => void; start?: keyof typeof TABS }) {
  // One at a time, so a box he just left is saved before the button he pressed next.
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const act: Act = useCallback((action, body) => { const mine = line.current.then(() => send(action, body)); line.current = mine.catch(() => undefined); return mine; }, [send]);
  const now = today(), state = stateOf(c, now), k = monthNow(c, now), month = monthOf(c, k), first = monthOf(c, 0), looks = careLooks(c), health = healthOf(c, now), price = careAmount(c.sale, Math.max(0, k)), due = checkDue(c, now);
  const [tab, setTab] = useState<keyof typeof TABS>(start ?? (looks.find((l) => l.now)?.tab as CareTab) ?? 'month'), View = VIEW[tab], go: Go = (action, body) => act(action, { id: c.lead.id, sale: c.sale.sale, ...body }), running = ['on', 'ending'].includes(state);
  return (
    <div>
      <div className="mb-4"><Button size="sm" variant="ghost" onClick={onBack}><ArrowLeft className="mr-1 h-4 w-4" />Everyone on care</Button></div>
      <header className="overflow-hidden rounded-3xl bg-[#0F1B2D] px-6 py-7 text-[#FAF8F3] sm:px-9 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="min-w-0"><p className="text-sm font-semibold text-[#C9A227]">{c.name}{price !== undefined && `, ${money(price, c.sale.currency ?? 'USD')} a month`}</p><h1 className="mt-1.5 font-display text-4xl font-semibold leading-none sm:text-5xl">{nameOf(c.lead)}</h1><p className="mt-3 text-sm text-[#FAF8F3]/75">{c.lead.name}{first && `. Since ${dateText(first.from)}`}</p></div>
          <div className="text-left sm:text-right"><p className="font-display text-4xl font-semibold leading-none lining-nums">{STATES[state]}</p><p className="mt-2 text-sm text-[#FAF8F3]/75">{state === 'on' ? `Month ${k + 1}. Next check ${due && due > now ? short(due) : 'now'}` : c.care.stop ? `Last day ${short(c.care.stop.last)}` : state === 'paused' ? 'Until this month is paid' : state === 'starts' ? `Begins ${short(monthOf(c, k + 1)?.from)}` : 'Waits for their first payment'}</p></div>
        </div>
        {month && (running || state === 'paused') && <Strip c={c} month={month} />}
      </header>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className={cn('rounded-2xl border bg-card p-5', looks.some((l) => l.now) && 'border-[#C9A227]/70')}><h2 className="text-lg font-semibold">Waits for you</h2>
          {looks.length ? <ul className="mt-3 divide-y">{looks.map((l) => <li key={l.text}><button className="group flex w-full items-start justify-between gap-4 py-2.5 text-left text-sm leading-relaxed" onClick={() => setTab(l.tab)}><span className="flex min-w-0 flex-1 gap-3"><span className={cn('mt-2 h-1.5 w-1.5 shrink-0 rounded-full', l.now ? 'bg-[#C9A227]' : 'bg-muted-foreground/40')} aria-hidden /><span className="flex-1">{l.text}</span></span><ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden /></button></li>)}</ul>
            : <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-primary" aria-hidden />Nothing waits for you on this one.</p>}</div>
        <button className="rounded-2xl border bg-card p-5 text-left hover:bg-muted/40" onClick={() => setTab('health')}><h2 className="text-lg font-semibold">How they’re doing</h2><p className="mt-3 flex items-center gap-2.5 font-display text-2xl font-semibold"><span aria-hidden className={cn('h-3.5 w-3.5 rounded-full', health.is ? DOT[health.is] : 'bg-muted-foreground/30')} />{health.is ? HEALTH[health.is] : 'Not looked at yet'}</p><p className="mt-1.5 text-sm text-muted-foreground">{health.is ? health.why : 'Answer four short questions'}</p></button>
      </div>

      <div role="group" aria-label="Choose a page of their care" className="mb-6 mt-8 flex flex-wrap gap-2">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === 'report' && !c.limit.report ? 'Monthly note' : TABS[t]}</Button>)}</div>
      <section className="rounded-2xl border bg-card p-5 sm:p-7"><h2 className="sr-only">{TABS[tab]}</h2><View c={c} card={card} act={act} go={go} month={month} /></section>
    </div>
  );
}
