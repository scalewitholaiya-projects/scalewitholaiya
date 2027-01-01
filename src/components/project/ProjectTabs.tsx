'use client';

import { useState, type ReactNode } from 'react';
import { Check, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { StepButton } from '@/components/invoice/InvoicePanel';
import { Box, CopyButton, Pick, type Act, type Card } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ANSWERS, FREE_DAYS, ROUNDS, URGENT, topicsFor, type Round } from '@/content/project';
import { SERVICES } from '@/content/sales';
import { dateText, money } from '@/lib/leads/deal';
import { lineUp } from '@/lib/leads/invoice';
import { lagosDay } from '@/lib/leads/score';
import type { Billing, WorkAnswer } from '@/lib/leads/types';
import { allPassed, answersText, approved, changeState, fixFree, freeUntil, partFor, planOfWork, testState, testsOf, workingDays, type Project, type TestState } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';

/** One press on this project. "go" already knows which client and which sale. */
export interface TabProps { p: Project; card: Card; act: Act; billing?: Billing; go: (action: string, body?: Record<string, unknown>) => Promise<any> }

const LOOK = { good: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200', wait: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200', bad: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200', calm: 'bg-muted text-muted-foreground' } as const;
export const Chip = ({ look, children }: { look: keyof typeof LOOK; children: ReactNode }) => <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', LOOK[look])}>{children}</span>;
export const short = (d?: string) => (d ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)) : '');
const today = () => lagosDay(Date.now());
/** The heading of a column, on a phone, where there are no columns. */
const On = ({ children }: { children: string }) => <span className="mb-1 block text-xs text-muted-foreground lg:hidden">{children}</span>;
const Note = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{children}</p>;
const Head = ({ children, cols }: { children: string[]; cols: string }) => <div className={cn('hidden gap-4 border-b-2 border-primary/60 px-1 pb-2 text-xs font-semibold text-primary lg:grid', cols)}>{children.map((c) => <span key={c}>{c}</span>)}</div>;

/** A date that saves itself. Empty, it offers today in one press. */
function When({ label, value, save, press, max = true }: { label: string; value?: string; save: (v: string) => unknown; press?: string; max?: boolean }) {
  const [pick, setPick] = useState(false);
  if (!value && press && !pick) return <span className="flex flex-wrap items-center gap-1"><Button size="sm" variant="outline" className="h-8" onClick={() => void save(today())}>{press}</Button><button className="px-1.5 text-xs text-muted-foreground underline underline-offset-2" onClick={() => setPick(true)}>another day</button></span>;
  return <Input key={value ?? ''} aria-label={label} type="date" className="h-9 max-w-full w-[9.75rem] px-2 text-sm" defaultValue={value ?? ''} max={max ? today() : undefined} onBlur={(e) => { setPick(false); if (e.target.value !== (value ?? '')) void save(e.target.value); }} />;
}

// ---------- dates ----------

export function Dates({ p, go }: TabProps) {
  const { work, service } = p, plan = planOfWork(work, service), [move, setMove] = useState(''), [holiday, setHoliday] = useState('');
  const set = (key: string) => (v: string) => go('workSet', { set: { [key]: v } }), n = work.number;
  const change = n.before !== undefined && n.now !== undefined ? n.now - n.before : undefined;
  const cols = 'lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]';
  return (
    <div className="space-y-10">
      <section>
        <Head cols={cols}>{['Step', 'Planned', 'Finished on', 'You told them in writing on']}</Head>
        <ul className="divide-y">{plan.map((s, i) => { const late = !s.done && s.planned && s.planned < today(), first = s.after && !plan[i - 1].after; return (
          <li key={s.key} className={cn('grid items-center gap-x-4 gap-y-2 px-1 py-3', cols, first && 'border-t-2 border-t-[#C9A227]/50')}>
            <span className="flex items-center gap-3 font-medium"><span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs', s.done ? 'border-transparent bg-primary text-primary-foreground' : late ? 'border-amber-500 text-amber-700 dark:text-amber-400' : 'text-muted-foreground')}>{s.done ? <Check className="h-3.5 w-3.5" aria-label="Finished" /> : i + 1}</span>{s.name}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-sm">{move === s.key || (!s.planned && !s.done && !s.after) ? <When label={`Planned date for ${s.name}`} value={s.typed} max={false} save={(v) => { setMove(''); return go('workDate', { step: s.key, plan: v }); }} />
              : <><span className={cn(late && 'font-semibold text-amber-700 dark:text-amber-400')}>{short(s.planned) || 'After handover'}</span>{!s.done && s.planned && <button className="text-xs text-muted-foreground underline underline-offset-2" onClick={() => setMove(s.key)}>move</button>}{s.typed && !s.done && <button className="text-xs text-muted-foreground underline underline-offset-2" onClick={() => void go('workDate', { step: s.key, plan: '' })}>back to the plan</button>}</>}</span>
            <span className="min-w-0"><On>Finished on</On><When label={`Finished on, ${s.name}`} value={s.done} press="Finished today" save={(v) => go('workDate', { step: s.key, done: v })} /></span>
            <span className={cn('text-sm', (!s.tell || !s.done) && 'hidden lg:block')}><On>You told them in writing on</On>{!s.tell ? <span className="text-muted-foreground">Not needed</span> : !s.done ? <span className="text-muted-foreground">Once it’s finished</span> : <When label={`Told in writing on, ${s.name}`} value={s.told} press="Told them today" save={(v) => go('workDate', { step: s.key, told: v })} />}</span>
          </li>); })}</ul>
        <p className="mt-3 text-sm text-muted-foreground">{service === 'transformation' ? 'You agree every date with the client, so you type each one.' : 'The plan skips weekends, the holidays below and every day you waited for the client.'} A stage counts as finished only once you’ve told them in writing, because a client who stops early pays for the finished stages.{service !== 'site-crm' && ' The free website is a gift, so no stage, test or invoice waits for it.'}</p>
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div><h3 className="mb-3 text-lg font-semibold">What moves the plan</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Box type="date" label="The work starts on" value={work.start} save={set('start')} /><Box type="number" label="Working days you waited for them" value={String(work.waited)} save={set('waited')} /></div>
          <p className="mb-2 mt-4 text-sm font-medium">Days off in the plan</p>
          <ul className="flex flex-wrap gap-2">{work.holidays.map((h) => <li key={h} className="flex items-center gap-1 whitespace-nowrap rounded-full border py-1 pl-3 pr-1.5 text-sm">{short(h)}<button aria-label={`Take out ${short(h)}`} className="rounded-full p-1 text-muted-foreground hover:bg-muted" onClick={() => void go('workSet', { set: { holidayDrop: h } })}><X className="h-3.5 w-3.5" /></button></li>)}{!work.holidays.length && <li className="text-sm text-muted-foreground">None</li>}</ul>
          <form className="mt-3 flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await go('workSet', { set: { holidayAdd: holiday } })) setHoliday(''); }}><label className="block w-44 shrink-0 text-sm font-medium">Add a day, such as Eid<Input type="date" className="mt-1 h-9 w-full font-normal" value={holiday} onChange={(e) => setHoliday(e.target.value)} /></label><Button type="submit" size="sm" variant="outline" disabled={!holiday}>Add it</Button></form>
        </div>
        <div><h3 className="mb-3 text-lg font-semibold">People on their side</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Box className="sm:col-span-2" label="Who decides" value={work.decides ?? ''} save={set('decides')} /><Box label="Who looks after it each day" value={work.keeper ?? ''} save={set('keeper')} /><Box label="Who gets the alerts" value={work.alerts ?? ''} save={set('alerts')} /></div>
          {service === 'transformation' && <><h3 className="mb-3 mt-6 text-lg font-semibold">Departments</h3><div className="space-y-3">{work.departments.map((d, i) => <div key={i} className="flex flex-wrap items-end gap-3"><Box className="min-w-40 flex-1" label={`Department ${i + 1}`} value={d} save={(name) => go('workSet', { set: { department: { at: i, name } } })} /><Box type="date" label="Live on" value={work.live[i] ?? ''} save={(on) => go('workSet', { set: { live: { at: i, on } } })} /></div>)}
            {work.departments.length < 3 && <Button size="sm" variant="outline" onClick={() => void go('workSet', { set: { department: { at: work.departments.length, name: `Department ${work.departments.length + 1}` } } })}><Plus className="mr-1 h-4 w-4" />Add a department</Button>}</div></>}
        </div>
      </section>

      <section className="rounded-2xl border bg-muted/40 p-6">
        <h3 className="text-lg font-semibold">The number to beat</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
          <Box label="What it counts" value={n.what} save={(what) => go('workSet', { set: { number: { what } } })} />
          <div className="flex gap-2"><Box className="w-24 shrink-0" type="number" label="Before" value={n.before === undefined ? '' : String(n.before)} save={(before) => go('workSet', { set: { number: { before } } })} /><Box className="min-w-0 flex-1" type="date" label="Counted on" value={n.beforeOn ?? ''} save={(beforeOn) => go('workSet', { set: { number: { beforeOn } } })} /></div>
          <div className="flex gap-2"><Box className="w-24 shrink-0" type="number" label="Now" value={n.now === undefined ? '' : String(n.now)} save={(v) => go('workSet', { set: { number: { now: v, ...(!n.nowOn && { nowOn: today() }) } } })} /><Box className="min-w-0 flex-1" type="date" label="Counted on" value={n.nowOn ?? ''} save={(nowOn) => go('workSet', { set: { number: { nowOn } } })} /></div>
          <p className="lg:text-right"><span className="block whitespace-nowrap text-sm text-muted-foreground">The difference</span>{change === undefined ? <span className="text-base font-medium">Not yet</span> : <span className="font-display text-4xl font-semibold lining-nums">{`${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change).toLocaleString('en-US')}`}</span>}</p>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">It’s their count, before and after. It isn’t a promise, and it goes on your website only with their written yes to the exact words.</p>
      </section>
    </div>
  );
}

// ---------- access ----------

export function Access({ p, go }: TabProps) {
  const cols = 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_6.5rem_10rem_10rem_6.5rem_2rem]', [name, setName] = useState('');
  const row = (id: string, set: Record<string, unknown>) => go('workRow', { list: 'access', row: id, set });
  return (
    <div>
      <Note>Every account belongs to the client. This page keeps what you can open and when that ended. Write names only, never a password or a code.</Note>
      <div className="mt-5"><Head cols={cols}>{['Account, and what you can do there', 'Who owns it', 'Two-step on?', 'Given on', 'Removed on', 'Now', '']}</Head>
        <ul className="divide-y">{p.work.access.map((a) => <li key={a.id} className={cn('grid grid-cols-2 items-center gap-x-4 gap-y-2 px-1 py-3', cols)}>
          <div className="col-span-2 lg:col-span-1"><Cell label="Account" value={a.account} save={(account) => row(a.id, { account })} bold /><Cell area label="What you can do there" value={a.role} save={(role) => row(a.id, { role })} className="py-0 text-muted-foreground" /></div><Cell area label="Who owns it" value={a.owner} save={(owner) => row(a.id, { owner })} className="col-span-2 lg:col-span-1" />
          <span className="min-w-0"><On>Two-step on?</On><Choose label="Two-step sign-in is on" value={a.two ?? ''} options={[['', 'Not yet'], ['yes', 'Yes'], ['no', 'No']]} save={(two) => row(a.id, { two })} /></span>
          <span className="min-w-0"><On>Given on</On><When label={`Access to ${a.account} given on`} value={a.given} press="Today" save={(given) => row(a.id, { given })} /></span><span>{a.given && <On>Removed on</On>}{a.given && <When label={`Access to ${a.account} removed on`} value={a.removed} press="Today" save={(removed) => row(a.id, { removed })} />}</span>
          <span>{a.removed ? <Chip look="good">Removed</Chip> : a.given ? <Chip look="wait">Open</Chip> : <Chip look="calm">No access</Chip>}</span>
          <Bin label={a.account} onClick={() => go('workDrop', { list: 'access', row: a.id })} />
        </li>)}</ul></div>
      <Add label="Another account" value={name} set={setName} press="Add this account" onAdd={() => go('workRow', { list: 'access', set: { account: name } })} />
    </div>
  );
}

// ---------- approved answers ----------

const SAYS: Record<WorkAnswer['state'], [string, keyof typeof LOOK]> = { waiting: ['Waiting', 'wait'], approved: ['Approved', 'good'], change: ['Change it', 'bad'] };
export function Answers({ p, go }: TabProps) {
  const { work } = p, most = ANSWERS[p.service], [only, setOnly] = useState<'' | WorkAnswer['state']>(''), [ask, setAsk] = useState('');
  const list = work.answers.map((a, i) => ({ a, i })).filter(({ a }) => !only || a.state === only), many = (s: WorkAnswer['state']) => work.answers.filter((a) => a.state === s).length;
  const row = (id: string, set: Record<string, unknown>) => go('workRow', { list: 'answers', row: id, set });
  return (
    <div>
      <div className="flex flex-col items-start gap-4 lg:flex-row lg:justify-between"><Note>{p.service === 'site-crm' && 'This website has no assistant, so you can leave this page empty. If they add one later: '}Their assistant may say only what’s approved here. When an approved answer changes, it goes back to Waiting, because new words need a new yes. {approved(work)} of the {work.answers.length} here are approved, and their package includes up to {most}.{work.path === 'dental' ? ` A dentist approves each one. ${URGENT}` : ''}</Note><CopyButton text={answersText(work)} label="Copy the list for them to check" /></div>
      <div className="mt-4 flex flex-wrap gap-2">{([['', `All (${work.answers.length})`], ['waiting', `Waiting (${many('waiting')})`], ['change', `Change it (${many('change')})`], ['approved', `Approved (${many('approved')})`]] as const).map(([k, l]) => <Button key={k} size="sm" variant={only === k ? 'default' : 'outline'} aria-pressed={only === k} onClick={() => setOnly(k)}>{l}</Button>)}</div>
      <ul className="mt-5 divide-y border-t">{list.map(({ a, i }) => <li key={a.id} className="grid grid-cols-1 gap-x-5 gap-y-2 px-1 py-4 lg:grid-cols-[2rem_8rem_1.2fr_2fr_10.5rem_2rem] lg:items-start">
        <span className="hidden pt-2 text-sm tabular-nums text-muted-foreground lg:block">{i + 1}</span>
        <Choose label="Topic" value={a.topic} options={[...new Set([...topicsFor(work.path), a.topic])].map((t) => [t, t])} save={(topic) => row(a.id, { topic })} />
        <Cell area label="They ask" value={a.ask} save={(v) => row(a.id, { ask: v })} bold /><Cell area label="The answer" value={a.answer} hint="Their answer, in their own words" save={(answer) => row(a.id, { answer })} />
        <span className="flex flex-row flex-wrap items-center gap-2 lg:flex-col lg:items-start"><Chip look={SAYS[a.state][1]}>{SAYS[a.state][0]}</Chip>
          {a.state === 'approved' ? <span className="text-xs leading-relaxed text-muted-foreground">{a.by}, {short(a.on)}. <button className="underline underline-offset-2" onClick={() => void row(a.id, { state: 'waiting' })}>Undo</button></span>
            : <span className="flex gap-1.5">{a.answer && <Button size="sm" className="h-8" onClick={() => void row(a.id, { state: 'approved' })}>They approved</Button>}{a.answer && a.state !== 'change' && <Button size="sm" className="h-8" variant="ghost" onClick={() => void row(a.id, { state: 'change' })}>Change it</Button>}</span>}</span>
        <Bin label={a.ask} onClick={() => go('workDrop', { list: 'answers', row: a.id })} />
      </li>)}{!list.length && <li className="py-12 text-center text-muted-foreground">Nothing here.</li>}</ul>
      <Add label={`Another question their ${work.path === 'dental' ? 'patients' : 'customers'} ask`} value={ask} set={setAsk} press="Add this question" onAdd={() => go('workRow', { list: 'answers', set: { ask } })} />
    </div>
  );
}

// ---------- changes ----------

export function Changes({ p, go }: TabProps) {
  const { work, sale } = p, cur = sale.currency ?? 'USD', [what, setWhat] = useState(''), [round, setRound] = useState<Round>('one');
  const row = (id: string, set: Record<string, unknown>) => go('workRow', { list: 'changes', row: id, set });
  return (
    <div>
      <Note>A round is one list, sent together. Two rounds are included{p.service === 'transformation' ? ' for each department' : ''}{p.service === 'site-crm' ? '' : ', and one for the free website'}. Anything outside the proposal gets a price first, and starts only with their written yes.</Note>
      <ul className="mt-5 divide-y border-y">{work.changes.map((c, i) => { const s = changeState(c); return <li key={c.id} className="grid grid-cols-1 gap-x-5 gap-y-3 px-1 py-4 lg:grid-cols-[2rem_minmax(0,1.7fr)_11.5rem_minmax(0,1.6fr)_2rem] lg:items-start">
        <span className="hidden pt-2 text-sm tabular-nums text-muted-foreground lg:block">{i + 1}</span>
        <div><Cell area label="What they’d like" value={c.what} save={(v) => row(c.id, { what: v })} bold /><p className="px-1 text-xs text-muted-foreground">Asked on {short(c.on)}</p></div>
        <Choose label="Which round" value={c.round} options={Object.entries(ROUNDS)} save={(v) => row(c.id, { round: v })} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Chip look={s === 'done' ? 'good' : s === 'yes' ? 'wait' : 'calm'}>{s === 'done' ? 'Done' : s === 'yes' ? 'Waits for their yes' : 'To do'}</Chip>
          {c.round === 'extra' && <><label className="flex items-center gap-2 whitespace-nowrap text-sm">Price{cur === 'NGN' ? ', ₦' : ', $'}<Input key={c.price ?? ''} aria-label="Price of this extra" type="number" className="h-9 w-28" defaultValue={c.price ?? ''} onBlur={(e) => { if (e.target.value !== String(c.price ?? '')) void row(c.id, { price: e.target.value }); }} /></label>
            <span className="flex items-center gap-2 whitespace-nowrap text-sm">Written yes<When label="Their written yes" value={c.yes} press="They said yes today" save={(yes) => row(c.id, { yes })} /></span></>}
          {s !== 'yes' && <span className="flex items-center gap-2 whitespace-nowrap text-sm">{c.done && 'Done on'}<When label="Done on" value={c.done} press="Done today" save={(done) => row(c.id, { done })} /></span>}
          {c.round === 'extra' && c.done && c.price && <span className="text-sm text-muted-foreground">Send its invoice, {money(c.price, cur)}, from your invoices page.</span>}</div>
        <Bin label={c.what} onClick={() => go('workDrop', { list: 'changes', row: c.id })} />
      </li>; })}{!work.changes.length && <li className="py-12 text-center text-muted-foreground">They haven’t asked for a change yet.</li>}</ul>
      <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); if (await go('workRow', { list: 'changes', set: { what, round } })) setWhat(''); }}>
        <label className="min-w-60 flex-1 text-sm font-medium">What would they like changed?<Input className="mt-1 font-normal" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Put “Book a clean” at the top of the page" /></label>
        <Pick label="Which round" value={round} onChange={(v) => setRound(v as Round)} options={Object.entries(ROUNDS)} /><Button type="submit" disabled={!what.trim()}>Add this change</Button>
      </form>
    </div>
  );
}

// ---------- tests ----------

const TEST: Record<TestState, [string, keyof typeof LOOK]> = { passed: ['Passed', 'good'], fixing: ['Being fixed', 'bad'], again: ['Fixing again', 'bad'], waiting: ['Waiting', 'calm'] };
export function Tests({ p, card, act, billing, go }: TabProps) {
  const { work, service, sale, deal } = p, big = service === 'transformation', [dept, setDept] = useState(0), [text, setText] = useState(''), [on, setOn] = useState('');
  const list = work.tests.filter((t) => t.dept === dept), live = testsOf(work, dept), done = live.filter((t) => testState(t) === 'passed').length, whole = allPassed(work);
  const row = (id: string, set: Record<string, unknown>) => go('workRow', { list: 'tests', row: id, set });
  // The first department has its own payment. Every other one waits for the whole list.
  const parts = [...(big ? [{ part: partFor(service, 0), ok: allPassed(work, 0), says: `${work.departments[0]} passed its tests`, title: `Every test for ${work.departments[0]} has passed.` }] : []), { part: partFor(service), ok: whole, says: 'The system passed their tests', title: 'Every test has passed.' }];
  const lined = billing ? lineUp(p.lead, billing).filter((l) => l.sale === sale.sale) : [];
  return (
    <div>
      <Note>{big ? 'Each department has its own list, which you write together before you build. Take out what doesn’t fit, and add what does.' : `These are the ${live.length} tests in the signed agreement, word for word.`} You run each one first. Then they run it, and you record what they found.</Note>
      {big && <div className="mt-4 flex flex-wrap gap-2">{work.departments.map((d, i) => <Button key={i} size="sm" variant={dept === i ? 'default' : 'outline'} aria-pressed={dept === i} onClick={() => setDept(i)}>{d} ({testsOf(work, i).filter((t) => testState(t) === 'passed').length} of {testsOf(work, i).length})</Button>)}</div>}

      {parts.map(({ part, ok, says, title }) => { const item = lined.find((l) => l.part === part), when = sale.reached?.[part], pay = deal.payments.find((x) => x.sale === sale.sale && x.part === part && x.status !== 'cancelled'); return (ok || when) && (
        <div key={part} className="mt-5 rounded-2xl border border-primary/50 bg-primary/5 p-5">
          <p className="font-display text-2xl font-semibold leading-tight">{when ? `${says} on ${dateText(lagosDay(when))}.` : title}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{when ? (pay ? `Invoice ${pay.bill?.no ?? pay.number ?? ''} for ${money(pay.amount, pay.currency)} is ${pay.status === 'paid' ? 'paid' : 'waiting to be paid'}.${pay.status !== 'paid' && part === SERVICES[service].parts.length - 1 ? ' The agreement puts this payment before final handover.' : ''}` : 'Its invoice hasn’t gone yet. Look on your invoices page.') : item ? `Pressing this sends their next invoice: ${money(item.amount, item.currency)}, for ${item.what}. You see it before it goes.` : 'Press this to record it. Their next payment becomes due.'}</p>
          {!when && <div className="mt-4 flex flex-wrap gap-2"><StepButton card={card} act={act} billing={billing} step="reached" item={item} body={{ part, sale: sale.sale }} text={says} /></div>}
        </div>); })}

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2"><p><span className="font-display text-4xl font-semibold lining-nums">{done}</span><span className="ml-2 text-muted-foreground">of {live.length} passed</span></p><span className="h-2 min-w-40 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${live.length ? (done / live.length) * 100 : 0}%` }} /></span></div>
      <ol className="mt-5 divide-y border-y">{list.map((t, i) => { const s = testState(t), again = t.result === 'fail'; return <li key={t.id} className={cn('grid gap-x-5 gap-y-3 px-1 py-4 lg:grid-cols-[2rem_minmax(0,1.6fr)_10rem_minmax(0,1.5fr)_auto] lg:items-start', t.skip && 'opacity-50')}>
        <span className="hidden pt-0.5 text-sm tabular-nums text-muted-foreground lg:block">{i + 1}</span>
        <div className="font-medium leading-relaxed">{big ? <Cell area label="What must be true" value={t.text} save={(v) => row(t.id, { text: v })} bold /> : <><span className="mr-1.5 tabular-nums text-muted-foreground lg:hidden">{i + 1}.</span>{t.text}</>}</div>
        {t.skip ? <span className="text-sm text-muted-foreground lg:col-span-2">Not for this department</span> : <>
          <span className="text-sm">{t.ours ? <span className="flex items-center gap-1.5 pt-0.5 text-muted-foreground"><Check className="h-4 w-4 text-primary" />You, {short(t.ours)}<button aria-label="Take back your pass" className="p-0.5" onClick={() => void row(t.id, { ours: '' })}><RotateCcw className="h-3 w-3" /></button></span> : <Button size="sm" variant="outline" className="h-8" onClick={() => void row(t.id, { ours: today() })}>You passed it</Button>}</span>
          <div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><Chip look={TEST[s][1]}>{TEST[s][0]}</Chip>
            {!t.result ? <><Button size="sm" className="h-8" onClick={() => void row(t.id, { result: 'pass' })}>They passed it</Button><Button size="sm" className="h-8" variant="outline" onClick={() => void row(t.id, { result: 'fail' })}>It failed</Button></>
              : <span className="text-sm text-muted-foreground">{t.result === 'pass' ? 'Them' : 'Failed'}, {short(t.on)}{t.again ? `. Run again: ${t.again === 'pass' ? 'passed' : 'failed'}, ${short(t.againOn)}` : ''} <button className="underline underline-offset-2" onClick={() => void row(t.id, t.again ? { again: '' } : { result: '' })}>Undo</button></span>}</div>
            {again && <Cell area label="What failed, and what you changed" value={t.note} hint="What failed, and what you changed" save={(note) => row(t.id, { note })} />}
            {again && t.again !== 'pass' && <div className="flex flex-wrap gap-2"><Button size="sm" className="h-8" onClick={() => void row(t.id, { again: 'pass' })}>It passes now</Button>{!t.again && <Button size="sm" className="h-8" variant="outline" onClick={() => void row(t.id, { again: 'fail' })}>It failed again</Button>}</div>}</div></>}
        {big ? <button className="text-xs text-muted-foreground underline underline-offset-2" onClick={() => void row(t.id, { skip: !t.skip })}>{t.skip ? 'Put it back' : 'Doesn’t fit'}</button> : <span />}
      </li>; })}</ol>
      {big && <Add label={`Another test for ${work.departments[dept]}`} value={text} set={setText} press="Add this test" onAdd={() => go('workRow', { list: 'tests', dept, set: { text } })} />}
      {done < live.length && <form className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border border-dashed p-4" onSubmit={(e) => { e.preventDefault(); void go('workTests', { who: 'them', dept, on }); }}>
        <p className="min-w-60 flex-1 text-sm text-muted-foreground">Did their signed test sheet come back? This records a pass on every test that’s still waiting. A test that failed stays as it is.</p>
        <label className="block w-44 shrink-0 text-sm font-medium">The day on the sheet<Input type="date" max={today()} className="mt-1 h-9 w-full font-normal" value={on} onChange={(e) => setOn(e.target.value)} /></label><Button type="submit" size="sm" disabled={!on}>They passed the rest</Button>
        {live.some((t) => !t.ours) && <Button type="button" size="sm" variant="outline" disabled={!on} onClick={() => void go('workTests', { who: 'us', dept, on })}>You ran them all</Button>}
      </form>}
    </div>
  );
}

// ---------- fixes ----------

export function Fixes({ p, go }: TabProps) {
  const { work } = p, [what, setWhat] = useState(''), until = freeUntil(p), row = (id: string, set: Record<string, unknown>) => go('workRow', { list: 'fixes', row: id, set });
  return (
    <div>
      <Note>For anything that stops working after handover. You reply the same working day, and start within 1 working day. Fixes to what you agreed are free for {FREE_DAYS} days{until ? <>, until <b className="text-foreground">{short(until)}</b></> : ' after handover'}{p.service === 'transformation' ? ', counted from the day each department goes live' : ''}.</Note>
      <ul className="mt-5 divide-y border-y">{work.fixes.map((f, i) => { const n = workingDays(f.on, f.began ?? today(), work.holidays), free = fixFree(p, f); return <li key={f.id} className="grid grid-cols-1 gap-x-5 gap-y-3 px-1 py-4 lg:grid-cols-[2rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.7fr)_2rem] lg:items-start">
        <span className="hidden pt-2 text-sm tabular-nums text-muted-foreground lg:block">{i + 1}</span>
        <div><Cell area label="What went wrong" value={f.what} save={(v) => row(f.id, { what: v })} bold /><p className="flex items-center gap-1 px-1 text-xs text-muted-foreground">They told you on {short(f.on)}</p></div>
        <div className="space-y-2"><Choose label="Was it part of the proposal?" value={f.part ?? ''} options={[['', 'Part of the proposal?'], ['yes', 'Yes, we agreed it'], ['no', 'No, it’s new']]} save={(part) => row(f.id, { part })} />
          {p.service === 'transformation' && <Choose label="Which department" value={f.dept === undefined ? '' : String(f.dept)} options={[['', 'Which department?'], ...work.departments.map((d, n): [string, string] => [String(n), d])]} save={(dept) => row(f.id, { dept })} />}</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Chip look={f.fixed ? 'good' : f.began ? 'wait' : n >= 1 ? 'bad' : 'wait'}>{f.fixed ? 'Fixed' : f.began ? 'Being fixed' : 'To start'}</Chip>{free !== 'ask' && <Chip look={free === 'free' ? 'good' : 'calm'}>{free === 'free' ? 'Free' : 'Needs a price and a yes'}</Chip>}
          <span className="flex items-center gap-2 whitespace-nowrap text-sm">{f.began && 'Started'}<When label="Started on" value={f.began} press="Started today" save={(began) => row(f.id, { began })} /></span><span className="flex items-center gap-2 whitespace-nowrap text-sm">{f.fixed && 'Fixed'}<When label="Fixed on" value={f.fixed} press="Fixed today" save={(fixed) => row(f.id, { fixed })} /></span>
          <span className={cn('text-sm', !f.began && n >= 1 ? 'font-semibold text-red-700 dark:text-red-400' : 'text-muted-foreground')}>{n === 0 ? (f.began ? 'Started the same day' : 'They told you today') : `${n} working ${n === 1 ? 'day' : 'days'} ${f.began ? 'until you started' : 'waiting'}`}</span></div>
        <Bin label={f.what} onClick={() => go('workDrop', { list: 'fixes', row: f.id })} />
      </li>; })}{!work.fixes.length && <li className="py-12 text-center text-muted-foreground">Nothing has needed fixing.</li>}</ul>
      <Add label="What did they tell you?" value={what} set={setWhat} press="Add this fix" onAdd={() => go('workRow', { list: 'fixes', set: { what } })} />
    </div>
  );
}

// ---------- small pieces ----------

/** Text that turns into a box when he presses it, and saves itself when he leaves. */
function Cell({ label, value, save, hint, area, bold, className }: { label: string; value?: string; save: (v: string) => unknown; hint?: string; area?: boolean; bold?: boolean; className?: string }) {
  const look = cn('w-full resize-none rounded-md border border-transparent bg-transparent px-1 py-1.5 text-sm leading-relaxed hover:border-input focus:border-input focus:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring', !value && 'border-dashed border-input', bold && 'font-medium', className);
  const done = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { const v = e.target.value.trim(); if (v !== (value ?? '')) void save(v); };
  return area ? <textarea key={value ?? ''} aria-label={label} rows={Math.max(1, Math.ceil((value ?? hint ?? '').length / 46))} className={look} defaultValue={value ?? ''} placeholder={hint} onBlur={done} /> : <input key={value ?? ''} aria-label={label} className={look} defaultValue={value ?? ''} placeholder={hint ?? label} onBlur={done} />;
}
const Choose = ({ label, value, options, save }: { label: string; value: string; options: [string, string][]; save: (v: string) => unknown }) => <select aria-label={label} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={value} onChange={(e) => void save(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
function Bin({ label, onClick }: { label: string; onClick: () => unknown }) {
  const [sure, setSure] = useState(false);
  return sure ? <span className="flex items-center gap-1 text-xs"><button className="font-semibold text-red-700 underline dark:text-red-400" onClick={() => { setSure(false); void onClick(); }}>Delete</button><button className="text-muted-foreground underline" onClick={() => setSure(false)}>Keep</button></span>
    : <button aria-label={`Delete: ${label}`} className="justify-self-end rounded p-1.5 text-muted-foreground/60 hover:bg-muted hover:text-foreground" onClick={() => setSure(true)}><Trash2 className="h-4 w-4" /></button>;
}
const Add = ({ label, value, set, press, onAdd }: { label: string; value: string; set: (v: string) => void; press: string; onAdd: () => Promise<any> }) => <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); if (await onAdd()) set(''); }}><label className="min-w-60 flex-1 text-sm font-medium">{label}<Input className="mt-1 font-normal" value={value} onChange={(e) => set(e.target.value)} /></label><Button type="submit" variant="outline" disabled={!value.trim()}><Plus className="mr-1 h-4 w-4" />{press}</Button></form>;
