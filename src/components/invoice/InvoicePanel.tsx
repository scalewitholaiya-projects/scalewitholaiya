'use client';

import { useState, type ReactNode } from 'react';
import { ExternalLink, Eye, Loader2, Plus, X } from 'lucide-react';
import { CopyButton, day, dayTime, type Act, type Card } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { dateText, money } from '@/lib/leads/deal';
import { billTo, lineUp, problem, totals, unsure, type InvoiceDoc, type InvoiceView, type Lined } from '@/lib/leads/invoice';
import { lagosDay } from '@/lib/leads/score';
import type { BillLine, Billing, Lead, Money, Payment } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { InvoiceSheet, ReceiptSheet } from './InvoiceSheet';

const SITE = 'https://www.scalewitholaiya.com';
export type Billed = Payment & { bill: NonNullable<Payment['bill']> };

export type State = 'next' | 'held' | 'open' | 'late' | 'paused' | 'paid' | 'cancelled' | 'check';
const CHIP: Record<State, [string, string]> = {
  next: ['Lined up', 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'], held: ['Held back', 'bg-muted text-muted-foreground'],
  open: ['Waiting for payment', 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'], late: ['Late', 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'],
  paused: ['On hold', 'bg-muted text-muted-foreground'], paid: ['Paid', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'], cancelled: ['Cancelled', 'bg-muted text-muted-foreground'],
  check: ['Check this payment', 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'],
};
export const StateChip = ({ state }: { state: State }) => <span className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', CHIP[state][1])}>{CHIP[state][0]}</span>;
export const stateOf = (p: Billed): State => (p.status === 'cancelled' ? 'cancelled' : p.status === 'paid' ? (p.paid?.check ? 'check' : 'paid') : p.bill.paused ? 'paused' : p.due! < lagosDay(Date.now()) ? 'late' : 'open');

/** The real page, as the client sees it, opened over the desk. */
export function Look({ act, ask, onClose }: { act: Act; ask: Record<string, unknown> & { receipt?: boolean }; onClose: () => void }) {
  const [view, setView] = useState<InvoiceView | null>(null);
  const [asked, setAsked] = useState(false);
  if (!asked) { setAsked(true); void act('invSee', ask).then((r) => (r ? setView(r.view) : onClose())); }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[94vh] max-w-[900px] overflow-y-auto border-0 bg-[#EFE9DB] p-0 sm:p-6 [&>button]:z-10 [&>button]:text-[#FAF8F3] sm:[&>button]:right-9 sm:[&>button]:top-9">
        <DialogTitle className="sr-only">{ask.receipt ? 'The receipt' : 'The invoice'}</DialogTitle><DialogDescription className="sr-only">Exactly what the client sees</DialogDescription>
        {!view ? <Loader2 className="mx-auto my-32 h-8 w-8 animate-spin text-[#0E7C66]" aria-label="Loading" /> : 'doc' in view ? (ask.receipt && view.doc.receipt && view.doc.paid ? <ReceiptSheet doc={view.doc as InvoiceDoc} /> : <InvoiceSheet view={view} />) : null}
      </DialogContent>
    </Dialog>
  );
}

const f = 'mt-1 font-normal';
interface Draft { lines: { what: string; each: string; many: string }[]; less: string; due: string }
const toDraft = (lines: BillLine[], due: string, less = 0): Draft => ({ lines: lines.map((l) => ({ what: l.what, each: String(l.each), many: String(l.many) })), less: less ? String(less) : '', due });

/** Up to five lines, what comes off, and the due date. The total follows as he types. */
function LinesForm({ start, currency, withLess, save, words, onSave, onClose, children }: { start: Draft; currency: Money; withLess?: boolean; save: string; words?: ReactNode; onSave: (d: Draft) => Promise<unknown>; onClose: () => void; children?: ReactNode }) {
  const [d, setD] = useState(start);
  const [busy, setBusy] = useState(false);
  const line = (i: number, c: Partial<Draft['lines'][number]>) => setD({ ...d, lines: d.lines.map((l, n) => (n === i ? { ...l, ...c } : l)) });
  const { total } = totals(d.lines.map((l) => ({ what: l.what, each: Number(l.each) || 0, many: Number(l.many) || 0 })), currency, Number(d.less) || 0);
  const unit = currency === 'NGN' ? 'naira' : 'dollars';
  return (
    <form className="mt-4 space-y-4 rounded-lg border bg-muted/40 p-4 text-sm" onSubmit={async (e) => { e.preventDefault(); setBusy(true); if (await onSave(d)) onClose(); setBusy(false); }}>
      {words && <p>{words}</p>}
      {d.lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_5rem] gap-2 sm:grid-cols-[1fr_9rem_5rem_2.25rem] sm:items-end">
          <label className="col-span-2 font-medium sm:col-span-1">{i ? 'And' : 'What it’s for'}<Input className={f} value={l.what} onChange={(e) => line(i, { what: e.target.value })} /></label>
          <label className="font-medium">Price of one, in {unit}<Input inputMode="decimal" className={f} value={l.each} onChange={(e) => line(i, { each: e.target.value })} /></label>
          <label className="font-medium">How many<Input inputMode="numeric" className={f} value={l.many} onChange={(e) => line(i, { many: e.target.value })} /></label>
          {d.lines.length > 1 && <Button type="button" size="icon" variant="ghost" aria-label={`Take out line ${i + 1}`} onClick={() => setD({ ...d, lines: d.lines.filter((_, n) => n !== i) })}><X className="h-4 w-4" /></Button>}
        </div>
      ))}
      {d.lines.length < 5 && <Button type="button" size="sm" variant="outline" onClick={() => setD({ ...d, lines: [...d.lines, { what: '', each: '', many: '1' }] })}><Plus className="mr-1.5 h-4 w-4" />Add a line</Button>}
      <div className="grid gap-3 sm:grid-cols-2">
        {withLess && <label className="font-medium">Audit already paid, to take off<Input inputMode="decimal" className={f} value={d.less} onChange={(e) => setD({ ...d, less: e.target.value })} /></label>}
        <label className="font-medium">Pay by<Input type="date" className={f} value={d.due} min={lagosDay(Date.now())} onChange={(e) => setD({ ...d, due: e.target.value })} /></label>
      </div>
      {children}
      <div className="flex flex-wrap items-center gap-2 border-t pt-4"><p className="mr-auto">To pay: <span className="text-lg font-semibold tabular-nums">{money(total, currency)}</span></p><Button type="submit" size="sm" disabled={busy || !(total > 0) || !d.due}>{save}</Button><Button type="button" size="sm" variant="outline" onClick={onClose}>Not now</Button></div>
    </form>
  );
}

export const Sure = ({ children, yes, onYes, onNo, more }: { children: ReactNode; yes: string; onYes: () => Promise<unknown>; onNo: () => void; more?: ReactNode }) => {
  const [busy, setBusy] = useState(false);
  return <div className="mt-3 w-full rounded-lg border border-amber-500/60 p-4 text-sm"><div>{children}</div><div className="mt-3 flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={async () => { setBusy(true); if (await onYes()) onNo(); setBusy(false); }}>{yes}</Button>{more}<Button size="sm" variant="ghost" disabled={busy} onClick={onNo}>Not yet</Button></div></div>;
};

/** A step that an invoice waits for. Before he presses, he sees exactly which invoice goes, for how much, and to whom. */
export function StepButton({ card, act, billing, step, item, text, body, outline }: { card: Card; act: Act; billing?: Billing; step: string; item?: Lined; text: string; body?: Record<string, unknown>; outline?: boolean }) {
  const [sure, setSure] = useState(false);
  const id = card.id;
  // Signed without “I sent the agreement” first: it was sent all the same, so the invoice goes then.
  const goes = billing?.on && item && !item.hold && (item.step === step || (step === 'signed' && item.step === 'paperSent' && !item.ready));
  const stop = goes ? problem(card as Lead, item, billing) : undefined;
  const send = () => act(step, { id, ...body });
  return (
    <>
      <Button size="sm" variant={outline ? 'outline' : 'default'} onClick={() => { if (goes) setSure(true); else void send(); }}>{text}</Button>
      {sure && goes && <Sure yes={stop ? 'Yes, record it' : 'Yes, and send the invoice'} onYes={send} onNo={() => setSure(false)}
        more={!stop && <Button size="sm" variant="outline" onClick={async () => { if (await act('invEdit', { id, sale: item.sale, part: item.part, hold: true }) && await send()) setSure(false); }}>Yes, but hold the invoice</Button>}>
        {stop ? <p>The invoice for {item.what} can’t go yet. {stop}</p> : <p>This sends the invoice for {item.what} right away: <span className="font-semibold">{money(item.amount, item.currency)}</span>, due {dateText(item.due)}, to <span className="font-semibold">{billTo(card as Lead).email}</span>.</p>}
      </Sure>}
    </>
  );
}

function LinedRow({ card, act, billing, item, first, blocked }: { card: Card; act: Act; billing: Billing; item: Lined; first: boolean; blocked?: string }) {
  const [open, setOpen] = useState<'' | 'see' | 'edit' | 'now'>('');
  const at = { id: card.id, sale: item.sale, part: item.part };
  const stop = problem(card as Lead, item, billing);
  const step = item.step === 'reached' && !item.ready && first;
  return (
    <li className="relative rounded-xl border border-dashed p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1"><div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-medium">{item.what}<StateChip state={item.hold ? 'held' : 'next'} /></p>
        <p className="mt-1 text-muted-foreground">{item.hold ? 'Waits until you let it go.' : item.ready ? (stop || blocked ? `Its moment came on ${day(item.ready)}, but it hasn’t gone.` : item.auto ? 'Goes with the next daily check, tomorrow morning.' : 'It was ready before you switched invoices on, so it waits for you.') : `Goes by itself ${item.when}.`}{item.edited ? ' You changed this one.' : ''}</p></div>
        <span className="text-base font-semibold tabular-nums">{money(item.amount, item.currency)}</span></div>
      {!item.hold && stop && item.begun && <p className="mt-2 font-medium text-amber-700 dark:text-amber-400">{stop}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {step && <StepButton card={card} act={act} billing={billing} step="reached" item={item} body={{ part: item.part, sale: item.sale }} text={item.when.replace(/^when /, '').replace('they’ve checked', 'They’ve checked').replace(/^(the|stage) /, (w) => w.charAt(0).toUpperCase() + w.slice(1)).replace('the system passes', 'The system passed').replace('The system passes', 'The system passed').replace('passes its', 'passed its')} />}
        <Button size="sm" variant="outline" onClick={() => setOpen('see')}><Eye className="mr-1.5 h-4 w-4" />See it</Button>
        <Button size="sm" variant="outline" onClick={() => setOpen(open === 'edit' ? '' : 'edit')}>Change it</Button>
        <Button size="sm" variant="outline" onClick={() => void act('invEdit', { ...at, hold: !item.hold })}>{item.hold ? (item.ready ? 'Let it go now' : 'Let it go by itself') : 'Hold it back'}</Button>
        {item.begun && <Button size="sm" variant="ghost" onClick={() => setOpen('now')}>Send it now</Button>}
        {item.edited && <Button size="sm" variant="ghost" onClick={() => void act('invEdit', { ...at, reset: true })}>Undo my changes</Button>}
      </div>
      {open === 'now' && <Sure yes="Yes, send it now" onYes={() => act('invSend', at)} onNo={() => setOpen('')}><p>{money(item.amount, item.currency)}, due {dateText(item.due)}, goes to {billTo(card as Lead).email} right away.</p></Sure>}
      {open === 'edit' && <LinesForm start={toDraft(item.lines, item.due, item.less?.amount)} currency={item.currency} withLess={item.part === 0} save="Save this change" words="This changes only this invoice. The ones after it stay as they are." onClose={() => setOpen('')} onSave={(d) => act('invEdit', { ...at, lines: d.lines, less: d.less || 0, due: d.due })} />}
      {open === 'see' && <Look act={act} ask={at} onClose={() => setOpen('')} />}
    </li>
  );
}

function BilledRow({ card, act, p, payOn }: { card: Card; act: Act; p: Billed; payOn?: boolean }) {
  const [open, setOpen] = useState<'' | 'see' | 'receipt' | 'came' | 'fix' | 'cancel' | 'again'>('');
  const [came, setCame] = useState({ amount: String(p.amount), on: '', ref: '' });
  const [tell, setTell] = useState(true);
  const id = card.id, b = p.bill, state = stateOf(p), at = { id, pay: p.id };
  const link = `${SITE}/invoice/${id}/${p.key}`;
  const now = Date.now();
  return (
    <li className={cn('rounded-xl border p-4 text-sm', state === 'cancelled' && 'opacity-65')}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1"><div className="min-w-0"><p className="flex flex-wrap items-center gap-2 font-medium"><span className="tabular-nums">{b.no}</span><StateChip state={state} /></p><p className="mt-1">{p.what}</p></div>
        <span className={cn('text-base font-semibold tabular-nums', state === 'cancelled' && 'line-through')}>{money(p.amount, p.currency)}</span></div>
      <p className="mt-1 text-muted-foreground">{state === 'paid' || state === 'check' ? `Paid on ${day(p.paid!.at)}. ${p.paid!.how === 'transfer' ? 'By transfer' : 'By Paystack'}, ${p.paid!.ref}${b.receipt ? `. Receipt ${b.receipt.no}` : ''}` : state === 'cancelled' ? (b.replacedBy ? `Replaced by ${b.replacedBy.no}` : `Cancelled on ${day(b.cancelled)}`) : `Due ${dateText(p.due!)}. ${b.mailed ? `Sent ${dayTime(b.mailed)} to ${b.to.email}` : 'Not sent yet'}`}</p>
      {state !== 'cancelled' && (unsure(b, now) || (b.receipt && unsure(b.receipt, now))) && <p className="mt-2 font-medium text-amber-700 dark:text-amber-400">Its email may not have gone. Check with the client, or send it again.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {(state === 'open' || state === 'late') && <Button size="sm" onClick={() => setOpen(open === 'came' ? '' : 'came')}>The money arrived</Button>}
        {state === 'check' && <Button size="sm" onClick={() => void act('payFine', at)}>I checked it, and it counts</Button>}
        <Button size="sm" variant="outline" onClick={() => setOpen('see')}><Eye className="mr-1.5 h-4 w-4" />See it</Button>
        {b.receipt && <Button size="sm" variant="outline" onClick={() => setOpen('receipt')}>See the receipt</Button>}
        {state !== 'cancelled' && <CopyButton text={state === 'paid' ? `${link}/receipt` : link} label="Copy its link" />}
        {(state === 'open' || state === 'late') && <>
          <Button size="sm" variant="outline" onClick={() => setOpen(open === 'again' ? '' : 'again')}>Email it again</Button>
          {payOn && <CopyButton text={`${SITE}/pay/${id}/${p.key}`} label="Copy payment link" />}
          <Button size="sm" variant="ghost" onClick={() => setOpen(open === 'fix' ? '' : 'fix')}>Correct it</Button>
        </>}
        {state === 'paid' && b.receipt && <Button size="sm" variant="ghost" onClick={() => void act('invAgain', { ...at, receipt: true })}>Email the receipt again</Button>}
        {p.status === 'open' && <><Button size="sm" variant="ghost" onClick={() => void act('invPause', { ...at, on: !b.paused })}>{b.paused ? 'Open it again' : 'Put on hold'}</Button><Button size="sm" variant="ghost" onClick={() => setOpen(open === 'cancel' ? '' : 'cancel')}>Cancel it</Button></>}
      </div>
      {open === 'came' && <form className="mt-4 space-y-3 rounded-lg border bg-muted/40 p-4" onSubmit={async (e) => { e.preventDefault(); if (await act('payByHand', { ...at, ...came })) setOpen(''); }}>
        <p>Look in your bank account first. A picture of a transfer isn’t money. The receipt goes to {b.to.email} right after this.</p>
        <div className="grid gap-3 sm:grid-cols-3"><label className="font-medium">Amount that arrived<Input inputMode="decimal" className={f} value={came.amount} onChange={(e) => setCame({ ...came, amount: e.target.value })} /></label><label className="font-medium">Day it arrived<Input type="date" max={lagosDay(now)} className={f} value={came.on} onChange={(e) => setCame({ ...came, on: e.target.value })} /></label><label className="font-medium">Reference on it<Input className={f} value={came.ref} onChange={(e) => setCame({ ...came, ref: e.target.value })} /></label></div>
        <div className="flex gap-2"><Button type="submit" size="sm" disabled={!came.amount || !came.on}>Record it and send the receipt</Button><Button type="button" size="sm" variant="outline" onClick={() => setOpen('')}>Not now</Button></div>
      </form>}
      {open === 'again' && <Sure yes="Send it again" onYes={() => act('invAgain', at)} onNo={() => setOpen('')}><p>The same invoice goes to <span className="font-semibold">{card.deal?.billTo?.email ?? card.email}</span>. If that address is wrong, change it under “Who invoices are for” first.</p></Sure>}
      {open === 'cancel' && <Sure yes="Cancel this invoice" onYes={() => act('invCancel', { ...at, tell })} onNo={() => setOpen('')}><p>Its page will say that it’s cancelled. The number {b.no} stays used, so there’s never a gap. It won’t go again by itself.</p><label className="mt-2 flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={tell} onChange={(e) => setTell(e.target.checked)} />Tell {b.to.email} by email</label></Sure>}
      {open === 'fix' && <LinesForm start={toDraft(b.lines, p.due! < lagosDay(now) ? lagosDay(now) : p.due!, b.less?.amount)} currency={p.currency} withLess={Boolean(b.less) || p.part === 0} save="Send the corrected invoice" words={`${b.no} is cancelled, and a new one with its own number goes to ${card.deal?.billTo?.email ?? card.email}. The old page will point to it.`} onClose={() => setOpen('')} onSave={(d) => act('invFix', { ...at, lines: d.lines, less: d.less, due: d.due })} />}
      {(open === 'see' || open === 'receipt') && <Look act={act} ask={{ ...at, ...(open === 'receipt' && { receipt: true }) }} onClose={() => setOpen('')} />}
    </li>
  );
}

function WhoFor({ card, act }: { card: Card; act: Act }) {
  const to = billTo(card as Lead);
  const [d, setD] = useState({ name: to.name, business: to.business ?? '', address: to.address ?? '', email: to.email });
  const [open, setOpen] = useState(false);
  const base: Record<string, string> = { name: card.name, business: card.business.name ?? '', address: '', email: card.email };
  const box = (key: keyof typeof d, label: string, hint?: string) => <label className="font-medium">{label}<Input className={f} value={d[key]} placeholder={hint} onChange={(e) => setD({ ...d, [key]: e.target.value })} /></label>;
  return (
    <div className="mb-4 rounded-xl bg-muted/50 p-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">Who invoices are for</p><p className="mt-1 text-muted-foreground">{[to.business, to.name, to.address].filter(Boolean).join(', ')}<br />{to.email || 'No email address yet'}</p></div><Button size="sm" variant="outline" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Change'}</Button></div>
      {open && <form className="mt-4 space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await act('billTo', { id: card.id, ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.trim() === base[k] ? '' : v])) })) setOpen(false); }}>
        <div className="grid gap-3 sm:grid-cols-2">{box('name', 'Name')}{box('business', 'Business')}{box('address', 'Address', 'Yaba, Lagos, Nigeria')}{box('email', 'Email for invoices')}</div>
        <Button type="submit" size="sm">Save</Button><p className="text-muted-foreground">Invoices that have gone keep what they said.</p>
      </form>}
    </div>
  );
}

/** Everything about one client's invoices, in the order they go: sent, then lined up. Used on the lead card and on the invoices page. */
export function InvoicePanel({ card, act, billing, payOn, blocked }: { card: Card; act: Act; billing: Billing; payOn?: boolean; blocked?: string }) {
  const lead = card as Lead, deal = card.deal;
  const [extra, setExtra] = useState(false);
  const sent = (deal?.payments ?? []).filter((p): p is Billed => Boolean(p.bill));
  const lined = lineUp(lead, billing);
  if (!deal?.currency) return <p className="text-sm text-muted-foreground">Choose the service and where the client is first. The invoices then line up by themselves.</p>;
  return (
    <div>
      {blocked && <p className="mb-4 rounded-lg border border-amber-500/60 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{blocked}</p>}
      <WhoFor key={JSON.stringify(deal.billTo ?? {})} card={card} act={act} />
      <ol className="space-y-3">
        {sent.map((p) => <BilledRow key={`${p.id}${p.status}`} card={card} act={act} p={p} payOn={payOn} />)}
        {lined.map((l, i) => <LinedRow key={`${l.sale}-${l.part}-${l.edited}`} card={card} act={act} billing={billing} item={l} first={i === lined.findIndex((x) => x.sale === l.sale)} blocked={blocked} />)}
      </ol>
      {!sent.length && !lined.length && <p className="text-sm text-muted-foreground">Nothing is lined up. Choose the service and its price first{deal.currency === 'NGN' ? ', then work out the naira price' : ''}.</p>}
      {extra ? <LinesForm start={{ lines: [{ what: '', each: '', many: '1' }], less: '', due: new Date(Date.now() + billing.days * 86_400_000).toISOString().slice(0, 10) }} currency={deal.currency} save="Send this invoice" words={`For something outside the price you agreed. It goes to ${billTo(lead).email} right away.`} onClose={() => setExtra(false)} onSave={(d) => act('invNew', { id: card.id, lines: d.lines, due: d.due })} />
        : <Button size="sm" variant="outline" className="mt-4" onClick={() => setExtra(true)}><Plus className="mr-1.5 h-4 w-4" />Invoice for something extra</Button>}
    </div>
  );
}
