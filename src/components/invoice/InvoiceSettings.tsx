'use client';

import { useState } from 'react';
import { Check, CircleDashed, Lock } from 'lucide-react';
import type { Act, Loaded } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { register } from '@/lib/leads/invoice';
import { lagosDay } from '@/lib/leads/score';
import type { Bank, Lead, Money } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { Look } from './InvoicePanel';

const f = 'mt-1 font-normal';
const START = {
  sent: ['When the agreement is sent', 'The client gets the agreement and the invoice the same day, as your proposals promise.'],
  signed: ['Only when the agreement is signed', 'Safer for a client you don’t know well. The invoice waits for the signature.'],
} as const;

/** Typed here and nowhere else. After saving, the page only ever shows the last four digits. */
function BankForm({ currency, bank, act }: { currency: Money; bank?: Bank; act: Act }) {
  const empty = { bank: '', name: '', number: '', again: '', kind: '', routing: '', wire: '', swift: '', address: '' };
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [d, setD] = useState(empty);
  const word = currency === 'NGN' ? 'naira' : 'dollar';
  const box = (key: keyof typeof d, label: string, more?: string) => <label className="block text-sm font-medium">{label}<Input className={f} autoComplete="off" spellCheck={false} value={d[key]} placeholder={more} onChange={(e) => setD({ ...d, [key]: e.target.value })} /></label>;
  return (
    <div className="rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="font-semibold">{currency === 'NGN' ? 'Naira account, for clients in Nigeria' : 'Dollar account, for clients abroad'}</p>
          {bank ? <p className="mt-1 text-sm text-muted-foreground">{bank.bank}, {bank.name}<br /><span className="tabular-nums">{bank.number}</span></p> : <p className="mt-1 text-sm text-muted-foreground">Not added yet, so no {word} invoice can go.</p>}</div>
        <div className="flex gap-2"><Button size="sm" variant={bank ? 'outline' : 'default'} onClick={() => { setOpen(!open); setSure(false); }}>{open ? 'Close' : bank ? 'Change' : 'Add it'}</Button>{bank && !open && <Button size="sm" variant="ghost" onClick={() => setSure(true)}>Remove</Button>}</div>
      </div>
      {sure && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><p className="mr-auto">Open {word} invoices will ask clients to message you for how to pay.</p><Button size="sm" onClick={async () => { await act('bank', { currency, remove: true }); setSure(false); }}>Yes, remove it</Button><Button size="sm" variant="ghost" onClick={() => setSure(false)}>Keep it</Button></div>}
      {open && <form className="mt-4 space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await act('bank', { currency, ...d })) { setD(empty); setOpen(false); } }}>
        <div className="grid gap-3 sm:grid-cols-2">
          {box('bank', 'Bank')}{box('name', 'Name on the account')}{box('number', 'Account number', currency === 'NGN' ? '10 digits' : undefined)}{box('again', 'Account number once more')}
          {currency === 'USD' && <>{box('kind', 'Kind of account, if they need it', 'Checking')}{box('routing', 'Routing number', '9 digits')}{box('wire', 'Routing number for wires, if it’s different')}{box('swift', 'SWIFT code, if you have one')}</>}
        </div>
        {currency === 'USD' && box('address', 'The bank’s address')}
        <p className="flex items-start gap-2 text-sm text-muted-foreground"><Lock className="mt-0.5 h-4 w-4 shrink-0" />These go straight into your private database. Only a client with an open {word} invoice sees them, on that invoice.</p>
        <Button type="submit" size="sm" disabled={!d.bank || !d.name || !d.number || !d.again}>Save the {word} account</Button>
      </form>}
    </div>
  );
}

export function InvoiceSettings({ data, act }: { data: Loaded; act: Act }) {
  const { billing: b, settings, leads, numbers } = data;
  const [sure, setSure] = useState(false);
  const [see, setSee] = useState(false);
  const [address, setAddress] = useState(b.address);
  const [days, setDays] = useState(String(b.days));
  const [last, setLast] = useState('');
  const year = lagosDay(Date.now()).slice(0, 4);
  const used = Math.max(numbers[`invoice${year}`] ?? 0, 0, ...register(leads as Lead[]).filter((r) => r.pay.bill.no.startsWith(`SWO-${year}-`)).map((r) => Number(r.pay.bill.no.split('-')[2]) || 0));
  const row = (ok: boolean, text: string) => <li className="flex gap-2.5">{ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}<span className={ok ? '' : 'text-muted-foreground'}>{text}</span></li>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="lg:col-span-2"><CardContent className="flex flex-wrap items-start justify-between gap-6 pt-6">
        <div className="max-w-xl"><h2 className="text-lg font-semibold">{b.on ? 'Invoices are on' : 'Invoices are off'}</h2><p className="mt-1 text-sm text-muted-foreground">{b.on ? 'They go by themselves when their moment comes, and you get an email each time.' : 'Nothing goes to anyone until you turn them on. Look at a sample first.'}</p>
          <ul className="mt-4 space-y-2 text-sm">{row(Boolean(b.ngn), 'Naira bank details')}{row(Boolean(b.usd), 'Dollar bank details')}{row(settings.sales, 'Sales steps, in your lead settings')}{row(settings.sending === 'on', 'Sending, in your lead settings')}</ul></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setSee(true)}>Look at a sample</Button><Button variant="outline" onClick={() => void act('invSample')}>Email me the sample</Button>{b.on ? <Button variant="outline" onClick={() => void act('billing', { on: false })}>Turn invoices off</Button> : <Button onClick={() => setSure(true)}>Turn invoices on</Button>}</div>
        {sure && !b.on && <div className="w-full rounded-lg border border-amber-500/60 p-4 text-sm"><p>From now on, pressing “I sent the agreement” on a client’s card also sends them their first invoice. Have you looked at a sample and checked every digit of your bank details?</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={() => { setSure(false); void act('billing', { on: true }); }}>Yes, turn them on</Button><Button size="sm" variant="ghost" onClick={() => setSure(false)}>Not yet</Button></div></div>}
      </CardContent></Card>

      <Card><CardContent className="space-y-4 pt-6"><h2 className="text-lg font-semibold">Where clients send the money</h2><BankForm currency="NGN" bank={b.ngn} act={act} /><BankForm currency="USD" bank={b.usd} act={act} /></CardContent></Card>

      <Card><CardContent className="space-y-6 pt-6">
        <div><h2 className="mb-3 text-lg font-semibold">When a build’s first invoice goes</h2>
          <div className="space-y-2" role="radiogroup" aria-label="When a build’s first invoice goes">{(Object.keys(START) as (keyof typeof START)[]).map((k) => <button key={k} type="button" role="radio" aria-checked={b.start === k} onClick={() => void act('billing', { start: k })} className={cn('block w-full rounded-lg border p-3 text-left', b.start === k ? 'border-primary bg-primary/10' : 'hover:bg-muted')}><span className="font-medium">{START[k][0]}</span><span className="block text-sm text-muted-foreground">{START[k][1]}</span></button>)}</div>
          <p className="mt-3 text-sm text-muted-foreground">An agreement signed online doesn’t need this choice, because its first invoice goes the moment they sign. The next one goes when you press that the work passed their tests. A session, a workshop or an audit goes when they say yes. Monthly Care goes a week before each month.</p></div>
        <form className="grid gap-3 border-t pt-5 sm:grid-cols-[1fr_7rem_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); void act('billing', { address, days }); }}>
          <label className="text-sm font-medium">Your address on invoices<Input className={f} value={address} onChange={(e) => setAddress(e.target.value)} /></label><label className="text-sm font-medium">Days to pay<Input inputMode="numeric" className={f} value={days} onChange={(e) => setDays(e.target.value)} /></label><Button type="submit" variant="outline" disabled={address === b.address && days === String(b.days)}>Save</Button>
        </form>
        <form className="grid gap-3 border-t pt-5 sm:grid-cols-[1fr_auto] sm:items-end" onSubmit={async (e) => { e.preventDefault(); if (await act('invStart', { last })) setLast(''); }}>
          <p className="text-sm sm:col-span-2">{used ? <>The last number used this year is <span className="font-semibold tabular-nums">SWO-{year}-{String(used).padStart(3, '0')}</span>.</> : <>The first one will be <span className="font-semibold tabular-nums">SWO-{year}-001</span>.</>} Numbers follow on by themselves.</p>
          <label className="text-sm font-medium">Already sent some from the Excel file? The last number you used<Input inputMode="numeric" className={f} value={last} placeholder="4" onChange={(e) => setLast(e.target.value)} /></label><Button type="submit" variant="outline" disabled={!last}>Carry on from there</Button>
        </form>
      </CardContent></Card>
      {see && <Look act={act} ask={{ sample: true }} onClose={() => setSee(false)} />}
    </div>
  );
}
