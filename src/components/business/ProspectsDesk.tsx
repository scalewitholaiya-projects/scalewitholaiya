'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, ExternalLink, Plus } from 'lucide-react';
import { CopyButton, Pick, type Act } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ASK_INTRO, FITS, LIMITS, REACH, SAY, STEPS, TRADES, type Reach, type Step } from '@/content/prospects';
import { add, mondayOf } from '@/lib/leads/days';
import { dateText } from '@/lib/leads/deal';
import { cardsOf, dueProspects, knownAs, linesOf, linkOf, prospectSums, whatNext, type Prospect } from '@/lib/leads/prospects';
import { lagosDay } from '@/lib/leads/score';
import { cn } from '@/lib/utils';
import { Empty, Panel, Title, WithBusiness } from './shared';
import type { Business } from './useBusiness';

const TONE: Record<Step, string> = { check: 'bg-muted text-muted-foreground', chosen: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200', contacted: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200', stop: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200' };
const Tag = ({ step }: { step: Step }) => <span className={cn('shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONE[step])}>{STEPS[step]}</span>;
const label = 'block text-sm font-medium';
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Businesses he has found but not spoken to yet. Nothing on this page contacts anyone. */
export const ProspectsDesk = ({ ask, banner }: { ask: Act; banner?: string }) => <WithBusiness ask={ask} banner={banner}>{(b, act) => <Prospects b={b} act={act} />}</WithBusiness>;

/** The same page, with its records already loaded. */
export function Prospects({ b, act, shown }: { b: Business; act: Act; shown?: string }) {
  const today = lagosDay(Date.now()), { list } = b.records.prospects, due = dueProspects(list), [step, setStep] = useState<Step | 'due' | ''>(''), [open, setOpen] = useState<string | undefined>(shown), [said, setSaid] = useState<ReactNode>();
  const week = prospectSums(b.records.prospects, mondayOf(today), add(today, 1)), month = prospectSums(b.records.prospects, add(today, -27), add(today, 1));
  const rows = (step === 'due' ? due : list.filter((p) => (step ? p.stage === step : p.stage !== 'stop'))).slice().sort((x, y) => (x.next ?? '9').localeCompare(y.next ?? '9') || y.touched.localeCompare(x.touched));
  const tabs: [Step | 'due' | '', string, number][] = [['', 'All', list.filter((p) => p.stage !== 'stop').length], ['due', 'Due today', due.length], ...(Object.keys(STEPS) as Step[]).map((s): [Step, string, number] => [s, STEPS[s], list.filter((p) => p.stage === s).length])];
  return (
    <div>
      <Title name="Prospects" action={<dl className="flex gap-8 text-sm">{([['This week', week], ['Last 28 days', month]] as const).map(([name, n]) => <div key={name}><dt className="text-muted-foreground">{name}</dt><dd className="mt-0.5 font-semibold">{n.met} contacted, {n.answered} answered</dd></div>)}</dl>}>Businesses you’ve found but haven’t spoken to yet. Once someone answers, they move to Leads. Nothing here contacts anyone.</Title>
      {said && <p role="status" className="mb-6 rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm">{said}</p>}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-6">
          <AddOne b={b} act={act} say={setSaid} />
          <Panel title="Does it belong here?" note="Three or more is enough."><ul className="divide-y border-t text-sm">{FITS.map((f) => <li key={f} className="py-2.5 leading-relaxed">{f}</li>)}</ul></Panel>
        </div>
        <Panel title="Your list">
          <div role="group" aria-label="Choose what to show" className="mb-5 flex flex-wrap gap-2">{tabs.filter(([k, , n]) => n || !['stop', 'due'].includes(k)).map(([k, name, n]) => <Button key={k} size="sm" variant={step === k ? 'default' : 'outline'} aria-pressed={step === k} onClick={() => setStep(k)}>{name} ({n})</Button>)}</div>
          {rows.length ? <ul className="divide-y border-t">{rows.map((p) => <Row key={p.id} p={p} b={b} act={act} today={today} open={open === p.id} toggle={() => setOpen(open === p.id ? undefined : p.id)} say={setSaid} />)}</ul>
            : <Empty>{list.length ? 'None here right now.' : 'Nothing yet. Start with ten businesses you could visit, or that someone could introduce you to.'}</Empty>}
        </Panel>
      </div>
    </div>
  );
}

function AddOne({ b, act, say }: { b: Business; act: Act; say: (s: ReactNode) => void }) {
  const empty = { name: '', trade: '', area: '', page: '', saw: '' }, [f, setF] = useState(empty), [many, setMany] = useState<string>(), [busy, setBusy] = useState(false);
  const box = (k: keyof typeof f, name: string, hint: string, more = {}) => <label className={label}>{name}<Input className="mt-1 font-normal" value={f[k]} placeholder={hint} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...more} /></label>;
  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); say(undefined);
    // Worked out before saving, so he sees which ones were left out.
    const known = many === undefined ? [] : linesOf(many).filter((r) => knownAs(r, b.records.prospects.list, cardsOf(b.leads))), before = b.records.prospects.list.length;
    const got = await act('prospectAdd', many === undefined ? f : { many });
    setBusy(false);
    if (!got) return;
    if (many !== undefined) { const now = (got.docs?.prospects?.list ?? []).length - before; say(`${count(now, 'business', 'businesses')} added.${known.length ? ` Known already, so left out: ${known.map((r) => r.name).join(', ')}.` : ''}`); }
    setF(empty); setMany(undefined);
  };
  return (
    <Panel title={many === undefined ? 'Add a business' : 'Paste several'} note="Only what the business shows in public. Phone numbers and emails wait until they give you one.">
      <form className="space-y-4" onSubmit={save}>
        {many === undefined ? <>
          {box('name', 'Business', 'Bright Steps School', { maxLength: 100 })}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{box('trade', 'Trade', 'School', { list: 'trades', maxLength: 60 })}{box('area', 'Area', 'Yaba', { maxLength: 80 })}</div>
          <datalist id="trades">{TRADES.map((t) => <option key={t} value={t} />)}</datalist>
          {box('page', 'Their public page, or where you saw them', 'brightsteps.example', { maxLength: 300 })}
          <label className={label}>One true thing you saw<Textarea className="mt-1 font-normal" rows={2} maxLength={300} value={f.saw} placeholder="Admissions are open, and parents are told to call" onChange={(e) => setF({ ...f, saw: e.target.value })} /></label>
        </> : <label className={label}>One on each line, up to {LIMITS.paste}<Textarea className="mt-1 font-normal" rows={9} value={many} placeholder={'Business | Trade | Area | Page | One true thing you saw'} onChange={(e) => setMany(e.target.value)} /><span className="mt-1 block font-normal text-muted-foreground">Put a line like this | between the parts. Only the name is needed.</span></label>}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || !(many ?? f.name).trim()}><Plus className="mr-1.5 h-4 w-4" aria-hidden />Add</Button><Button type="button" variant="ghost" onClick={() => setMany(many === undefined ? '' : undefined)}>{many === undefined ? 'Paste several' : 'Write one'}</Button></div>
      </form>
    </Panel>
  );
}

type Doing = 'choose' | 'met' | 'answer' | 'edit';
function Row({ p, b, act, today, open, toggle, say }: { p: Prospect; b: Business; act: Act; today: string; open: boolean; toggle: () => void; say: (s: ReactNode) => void }) {
  const [doing, setDoing] = useState<Doing>(), link = linkOf(p.page), late = Boolean(p.next && p.next <= today), press = async (action: string, body = {}) => { say(undefined); const ok = await act(action, { id: p.id, ...body }); if (ok) setDoing(undefined); return ok; };
  const button = (what: Doing, name: string, main = false) => <Button size="sm" variant={doing === what || main ? 'default' : 'outline'} aria-expanded={doing === what} onClick={() => setDoing(doing === what ? undefined : what)}>{name}</Button>;
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={toggle} className="flex w-full items-start justify-between gap-4 py-3.5 text-left hover:text-primary">
        <span className="min-w-0"><span className="block font-medium leading-snug">{p.name}</span><span className="mt-0.5 block text-sm text-muted-foreground">{[p.trade, p.area].filter(Boolean).join(', ') || 'Trade not written yet'}</span>
          {p.stage !== 'stop' && <span className="mt-1 block text-sm">{whatNext(p)}{p.next && <span className={cn('text-muted-foreground', late && 'font-semibold text-destructive')}>{late ? (p.next === today ? ', today' : `, was due ${dateText(p.next)}`) : `, on ${dateText(p.next)}`}</span>}</span>}</span>
        <Tag step={p.stage} />
      </button>
      {open && <div className="pb-6">
        {p.stage !== 'stop' && <dl className="space-y-2 rounded-2xl bg-muted p-4 text-sm leading-relaxed">
          <div><dt className="inline font-semibold">What you saw: </dt><dd className="inline">{p.saw || 'Nothing written yet. Find one true thing before you go.'}</dd></div>
          {p.page && <div className="break-words"><dt className="inline font-semibold">Where: </dt><dd className="inline">{link ? <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-medium text-primary">{p.page}<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a> : p.page}</dd></div>}
          <div><dt className="inline font-semibold">You checked: </dt><dd className="inline">{dateText(p.checked)}</dd></div>
          {p.met && <div><dt className="inline font-semibold">First contact: </dt><dd className="inline">{dateText(p.met.on)}, {REACH[p.met.how].toLowerCase()}{p.again && `. Reminded once, on ${dateText(p.again)}`}</dd></div>}
        </dl>}
        {p.stage === 'chosen' && p.reach && <div className="mt-4 rounded-2xl border p-4 text-sm leading-relaxed"><p className="font-semibold">What to say</p><p className="mt-1">{SAY[p.reach]}</p><div className="mt-3 flex flex-wrap gap-2"><CopyButton text={SAY[p.reach]} />{p.reach === 'intro' && <CopyButton text={ASK_INTRO} label="Copy how to ask for it" />}</div></div>}
        <div className="mt-4 flex flex-wrap gap-2">
          {p.stage === 'check' && button('choose', 'It fits', true)}
          {p.stage === 'chosen' && <>{button('met', 'I’ve spoken to them', true)}{button('choose', 'Change the plan')}</>}
          {p.stage === 'contacted' && <>{button('answer', 'They answered', true)}{!p.again && <Button size="sm" variant="outline" onClick={() => void press('prospectAgain')}>I reminded them once</Button>}</>}
          {p.stage !== 'contacted' && p.stage !== 'stop' && button('answer', 'They answered')}
          {p.stage !== 'stop' && button('edit', 'Edit')}
          {(p.stage === 'chosen' || p.stage === 'contacted') && <Button size="sm" variant="ghost" onClick={() => void press('prospectBack')}>{p.stage === 'chosen' ? 'Back to To check' : 'Not spoken to yet'}</Button>}
          {p.stage !== 'stop' && <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Did ${p.name} ask you to stop? Only the name and page stay, so nobody adds them again.`)) void press('prospectStop'); }}>They asked to stop</Button>}
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (window.confirm(p.stage === 'stop' ? `Delete ${p.name}? Then nothing stops you from adding them again.` : `Delete ${p.name} from this list?`)) void press('prospectDrop'); }}>Delete</Button>
        </div>
        {doing === 'choose' && <Choose p={p} today={today} save={(body) => press('prospectChoose', body)} />}
        {doing === 'met' && <Met p={p} today={today} save={(body) => press('prospectMet', body)} />}
        {doing === 'edit' && <Edit p={p} save={(body) => press('prospectEdit', body)} />}
        {doing === 'answer' && <Answer p={p} today={today} save={async (body, name) => { if (await press('prospectLead', body)) say(<>{name} has a card under Leads now, with your next step on it. <a href="/admin-olaiya/leads" className="inline-flex items-center gap-1 font-semibold text-primary">Open Leads<ArrowRight className="h-4 w-4" aria-hidden /></a></>); }} />}
      </div>}
    </li>
  );
}

type Save = (body: Record<string, unknown>) => Promise<unknown>;
const Form = ({ onSave, children, press, off, note }: { onSave: () => Promise<unknown>; children: ReactNode; press: string; off?: boolean; note?: string }) => {
  const [busy, setBusy] = useState(false);
  return <form className="mt-4 space-y-4 rounded-2xl border p-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave(); setBusy(false); }}>{children}<div className="flex flex-wrap items-center gap-3"><Button type="submit" size="sm" disabled={busy || off}>{press}</Button>{note && <p className="text-sm text-muted-foreground">{note}</p>}</div></form>;
};
const reaches = Object.entries(REACH) as [string, string][];
function Choose({ p, today, save }: { p: Prospect; today: string; save: Save }) {
  const [f, setF] = useState({ reach: p.reach ?? 'intro', by: p.by ?? '', next: p.next && p.next >= today ? p.next : '' });
  return <Form press="Save the plan" off={!f.next} note="A first message on WhatsApp or by email waits for your lawyer’s answer." onSave={() => save(f)}>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><Pick label="How you’ll meet them" value={f.reach} onChange={(v) => setF({ ...f, reach: v as Reach })} options={reaches} />
      {f.reach !== 'visit' && <label className={label}>{f.reach === 'intro' ? 'Who introduces you' : 'Which event'}<Input className="mt-1 font-normal" maxLength={80} value={f.by} onChange={(e) => setF({ ...f, by: e.target.value })} /></label>}
      <label className={label}>On<Input type="date" min={today} className="mt-1 font-normal" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></label></div>
  </Form>;
}
function Met({ p, today, save }: { p: Prospect; today: string; save: Save }) {
  const [f, setF] = useState({ how: p.reach ?? 'visit', on: today });
  return <Form press="Save" note={`It comes back in ${LIMITS.wait} days if nobody answers.`} onSave={() => save(f)}><div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Pick label="How" value={f.how} onChange={(v) => setF({ ...f, how: v as Reach })} options={reaches} /><label className={label}>Day<Input type="date" max={today} className="mt-1 font-normal" value={f.on} onChange={(e) => setF({ ...f, on: e.target.value })} /></label></div></Form>;
}
function Edit({ p, save }: { p: Prospect; save: Save }) {
  const [f, setF] = useState({ name: p.name, trade: p.trade ?? '', area: p.area ?? '', page: p.page ?? '', saw: p.saw ?? '' });
  return <Form press="Save" off={!f.name.trim()} onSave={() => save(f)}><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{([['name', 'Business'], ['trade', 'Trade'], ['area', 'Area'], ['page', 'Page, or where you saw them']] as const).map(([k, name]) => <label key={k} className={label}>{name}<Input className="mt-1 font-normal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}</div><label className={label}>One true thing you saw<Textarea className="mt-1 font-normal" rows={2} value={f.saw} onChange={(e) => setF({ ...f, saw: e.target.value })} /></label></Form>;
}
function Answer({ p, today, save }: { p: Prospect; today: string; save: (body: Record<string, unknown>, name: string) => Promise<void> }) {
  const [f, setF] = useState({ name: '', phone: '', email: '', said: '', what: '', due: '', talk: false }), text = (k: 'name' | 'phone' | 'email' | 'what', name: string, more = {}) => <label className={label}>{name}<Input className="mt-1 font-normal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...more} /></label>;
  return <Form press="Move to Leads" off={!f.name.trim() || !(f.phone.trim() || f.email.trim()) || !f.what.trim() || !f.due} note="They gave you a number or an email themselves. Nothing is sent." onSave={() => save({ name: f.name, phone: f.phone, email: f.email, said: f.said, talk: f.talk, next: { what: f.what, due: f.due } }, f.name.trim())}>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">{text('name', `Who answered at ${p.name}`)}{text('phone', 'Number they gave you', { type: 'tel' })}{text('email', 'Or their email', { type: 'email' })}</div>
    <label className={label}>What they said, in short<Textarea className="mt-1 font-normal" rows={2} value={f.said} onChange={(e) => setF({ ...f, said: e.target.value })} /></label>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto]">{text('what', 'What you’ll do next', { placeholder: 'Call them' })}<label className={label}>By<Input type="date" min={today} className="mt-1 font-normal" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></label></div>
    <label className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#0E7C66]" checked={f.talk} onChange={(e) => setF({ ...f, talk: e.target.checked })} />They asked to talk</label>
  </Form>;
}
