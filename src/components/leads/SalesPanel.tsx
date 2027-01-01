'use client';

import { useCallback, useRef, useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { HOUR, LOST, PROPOSAL_DAYS, SERVICES, TO_BUILD, canThree, eightFor, isBuild, isFree, isPackage, nameFor, proposalFollowUps } from '@/content/sales';
import { callGuide } from '@/content/growth-call';
import { KIT_DIFFERENCE } from '@/content/brand-kits';
import { SITE_OFF, SITE_PRICES, isSite } from '@/content/websites';
import { BOUGHT, boughtHere, boughtWords, clientNote, dateText, dollars, floorOf, messagesFor, money, nairaText, needsPaper, nextPart, paidFirst, priceOf, proposalNotes, saleWords, saleName, split, valueCheck, valueWords } from '@/lib/leads/deal';
import { STATES, careLooks, caresOf, stateOf } from '@/lib/leads/care-plan';
import { barOf } from '@/lib/leads/fits';
import { lineUp } from '@/lib/leads/invoice';
import { paperState, refsOf } from '@/lib/leads/papers';
import { lagosDay } from '@/lib/leads/score';
import { PHASES, nextOf, phaseOf, projectsOf, toStart } from '@/lib/leads/work-plan';
import { STAGES, type Billing, type Deal, type Lead, type Payment, type Sheet } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { InvoicePanel, StepButton } from '@/components/invoice/InvoicePanel';
import { MessageBox } from './MessageBox';
import { PapersPanel } from '@/components/paper/PapersPanel';
import { Box, CopyButton, Part, Pick, day, type Act, type Card } from './shared';

const empty: Deal = { sheet: {}, sale: 1, past: [], followUps: 0, doubts: [], payments: [] };
const WHERE: [string, string][] = [['', 'Not known yet'], ['NGN', 'In Nigeria, so one fixed price in naira'], ['USD', 'Abroad, so dollars']];
const num = (v?: number) => (v === undefined ? '' : String(v));

function CallSheet({ card, act, deal }: { card: Card; act: Act; deal: Deal }) {
  const s = deal.sheet;
  const save = (key: keyof Sheet) => (v: string | boolean) => act('sheet', { id: card.id, sheet: { [key]: v } });
  const value = valueCheck(s, isBuild(deal.service) ? priceOf(deal) : undefined);
  const unit = deal.currency === 'NGN' ? 'naira' : 'dollars', g = callGuide(card.pathway), bar = barOf(card as Lead);
  return (
    <Part title="Call sheet">
      <div className="space-y-4">
        {bar && <div className="rounded-lg border p-4 text-sm">
          <p className="font-semibold">Does {card.business.name || card.name} fit the audit?</p>
          <ul className="mt-2 space-y-1.5">{bar.map((b) => <li key={b.text} className="flex gap-2.5"><Check className={cn('mt-0.5 h-4 w-4 shrink-0', b.ok ? 'text-primary' : 'opacity-25')} aria-hidden /><span><span className={cn(!b.ok && 'text-muted-foreground')}>{b.text}</span><span className="text-muted-foreground">. {b.says}</span></span></li>)}</ul>
          {bar.some((b) => b.ok === false) && <p className="mt-3">One of these is a no, so don’t sell the audit yet. Offer {nameFor('session-online', card.pathway)!.replace(/, online$/, '').replace(/^The /, 'the ')}, or a free tool.</p>}
        </div>}
        <details className="rounded-lg border p-4 text-sm"><summary className="cursor-pointer font-semibold">What to ask on this call</summary><ol className="mt-3 list-decimal space-y-1.5 pl-5">{g.ask.map((q) => <li key={q}>{q}</li>)}</ol><p className="mt-3 text-muted-foreground">{g.feel}</p></details>
        <Box area label="0 to 2: what would make this call useful for them" value={s.goal ?? ''} save={save('goal')} />
        <Box area label={g.sheet.ten} value={s.ten ?? ''} save={save('ten')} />
        <div>
          <p className="mb-2 text-sm font-medium">8 to 12: the four numbers, in their words</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Pick label="Where is this client?" className="sm:col-span-2" value={deal.currency ?? ''} onChange={(currency) => void act('deal', { id: card.id, currency })} options={WHERE} />
            <Box type="number" label={g.sheet.enquiries} value={num(s.enquiries)} save={save('enquiries')} />
            <Box type="number" label={g.sheet.bought} value={num(s.bought)} save={save('bought')} />
            <Box type="number" label={`${g.sheet.worth}, in ${unit}`} value={num(s.worth)} save={save('worth')} />
            <Box type="number" label={g.sheet.missed} value={num(s.missed)} save={save('missed')} />
          </div>
          <label className="mt-3 flex items-center gap-3 text-sm"><Checkbox checked={Boolean(s.guess)} onCheckedChange={(v) => void save('guess')(v === true)} />These numbers are a careful guess</label>
          <div className="mt-3 rounded-lg bg-muted/60 p-4 text-sm">
            {value ? <><ul className="space-y-1">{valueWords(value, deal.currency).map((l) => <li key={l}>{l}</li>)}</ul>{value.worthIt === false && <p className="mt-2 font-medium">That’s longer than 12 months, so don’t recommend this build. Suggest something smaller, and say why.</p>}</>
              : <p className="text-muted-foreground">Fill in all four numbers to see what the problem costs them{s.enquiries && s.missed && s.missed >= s.enquiries ? '. More people can’t be missed than wrote in, so check those two' : ''}.</p>}
          </div>
        </div>
        <Box area label="12 to 15: the problem in their words, once they said “yes, that’s it”" value={s.words ?? ''} save={save('words')} />
        <Box area label="The free fix you gave them" value={s.fix ?? ''} save={save('fix')} />
        <Box area label="15 to 18: why it fits, from what they said" value={s.fit ?? ''} save={save('fit')} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Box label="One thing it won’t do" value={s.limit ?? ''} save={save('limit')} hint={g.sheet.limit} />
          <Box type="number" label={`Software cost a month, in ${unit}`} value={num(s.software)} save={save('software')} />
        </div>
        <Box area label="18 to 20: what you promised, and by when" value={deal.promises ?? ''} save={(promises) => act('deal', { id: card.id, promises })} />
      </div>
    </Part>
  );
}

function StopHere({ card, act }: { card: Card; act: Act }) {
  const [on, setOn] = useState('');
  const [reason, setReason] = useState('');
  const [words, setWords] = useState('');
  const [why, setWhy] = useState('');
  const row = 'flex flex-wrap items-end gap-2';
  return (
    <details className="mt-4 rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold">It stops here: Later, Lost or Not a fit</summary>
      <div className="mt-4 space-y-5">
        <form className={row} onSubmit={(e) => { e.preventDefault(); void act('later', { id: card.id, on }); }}>
          <label className="flex-1 text-sm font-medium">Later, on a day they chose<Input type="date" className="mt-1 font-normal" value={on} onChange={(e) => setOn(e.target.value)} /></label><Button type="submit" variant="outline" disabled={!on}>Move to Later</Button>
        </form>
        <form className={row} onSubmit={(e) => { e.preventDefault(); void act('lost', { id: card.id, reason, words }); }}>
          <Pick label="Lost, because of" value={reason} onChange={setReason} options={[['', 'Choose one'], ...Object.entries(LOST)]} />
          <label className="min-w-40 flex-1 text-sm font-medium">Their words, if they told you<Input className="mt-1 font-normal" value={words} onChange={(e) => setWords(e.target.value)} /></label><Button type="submit" variant="outline" disabled={!reason}>Move to Lost</Button>
        </form>
        <form className={row} onSubmit={(e) => { e.preventDefault(); void act('notfit', { id: card.id, why }); }}>
          <label className="min-w-40 flex-1 text-sm font-medium">Not a fit. What should they fix first?<Input className="mt-1 font-normal" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="No enquiries yet, so start with one clear offer" /></label><Button type="submit" variant="outline" disabled={!why.trim()}>Move to Not a fit</Button>
        </form>
      </div>
    </details>
  );
}

function Sale({ card, act, deal, billing, papersOn }: { card: Card; act: Act; deal: Deal; billing?: Billing; papersOn?: boolean }) {
  const lead = card as Lead;
  const id = card.id;
  const service = SERVICES[deal.service ?? ''];
  const parts = split(deal), floor = floorOf(deal), here = boughtHere(deal), site = isSite(deal.service) && deal.service !== 'site-page';
  // Papers that went out online move the sale along by themselves.
  const online = refsOf(deal).filter((r) => !r.stopped), asked = online.some((r) => r.kind !== 'agreement' && paperState(lead, r) === 'open');
  const [by, setBy] = useState('');
  const [less, setLess] = useState<{ price: string; why: string } | null>(null);
  const change = (c: Record<string, unknown>) => act('deal', { id, ...c });
  const setPrice = (price: string) => { if (service && price && Number(price) < floor) setLess({ price, why: '' }); else { setLess(null); void change({ price }); } };
  const press = (action: string, label: string, body?: Record<string, unknown>, outline?: boolean) => <Button key={action} size="sm" variant={outline ? 'outline' : 'default'} onClick={() => void act(action, { id, ...body })}>{label}</Button>;
  const first = billing ? lineUp(lead, billing).find((l) => l.sale === deal.sale && l.part === 0) : undefined;
  const step = (name: string, text: string, outline?: boolean) => <StepButton key={name} card={card} act={act} billing={billing} step={name} item={first} text={text} outline={outline} />;
  const s = card.stage;
  const over = ['won', 'lost', 'notfit'].includes(s);
  const early = !over && !['proposal', 'deciding', 'agreed'].includes(s);
  const ready = Boolean(deal.service && deal.currency && priceOf(deal) !== undefined);
  const free = isFree(deal.service);
  const steps: [string, boolean][] = free ? [['Agreement sent', Boolean(deal.sentAt)], ['Agreement signed', Boolean(deal.signedAt)]] : [[isBuild(deal.service) || !deal.service ? 'Proposal sent' : 'Quotation sent', Boolean(deal.sentAt)], ['They said yes', Boolean(deal.agreedAt)], ...(needsPaper(deal) ? [['Agreement sent', Boolean(deal.paperAt)] as [string, boolean], ['Agreement signed', Boolean(deal.signedAt)] as [string, boolean]] : []), ['First payment', paidFirst(deal)]];
  return (
    <Part title={`Sale: ${STAGES[s]}`} action={s === 'won' ? <CopyButton text={clientNote(lead)} label="Copy note for delivery" /> : <CopyButton text={proposalNotes(lead)} label="Copy proposal words" />}>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">{steps.map(([name, done]) => <li key={name} className={cn('flex items-center gap-1.5', !done && 'text-muted-foreground')}><Check className={cn('h-4 w-4', done ? 'text-primary' : 'opacity-25')} aria-hidden />{name}<span className="sr-only">{done ? ', done' : ', not yet'}</span></li>)}</ul>
      {s === 'later' && deal.later && <p className="mb-4 rounded-lg bg-muted/60 p-4 text-sm">Write to them on {dateText(deal.later.on)}, and not before.{deal.later.why ? ` ${deal.later.why}` : ''}</p>}
      {s === 'lost' && deal.lost && <p className="mb-4 rounded-lg bg-muted/60 p-4 text-sm">Lost on {day(deal.lost.at)}. Reason: {LOST[deal.lost.reason]}.{deal.lost.words ? ` “${deal.lost.words}”` : ''}</p>}
      {s === 'notfit' && deal.notFit && <p className="mb-4 rounded-lg bg-muted/60 p-4 text-sm">Not a fit for now. First thing to fix: {deal.notFit}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Pick label="Service" className="sm:col-span-2" value={deal.service ?? ''} onChange={(v) => { setLess(null); void change({ service: v }); }} options={[['', 'Choose one'], ...Object.entries(SERVICES).filter(([k, v]) => !v.free || k === deal.service || (deal.path ?? card.pathway) === 'dental').map(([k, v]): [string, string] => [k, v.free ? `${v.name}, for an honest review` : v.open ? `${v.name}, at a price you type` : `${nameFor(k, deal.path ?? card.pathway)}, ${v.from ? 'from ' : ''}${dollars(v.price)}`])]} />
        {service?.open && <Box label="Hours it will take you, counted carefully. Only you see this" type="number" value={num(deal.plan?.hours)} save={(hours) => act('paperPlan', { id, plan: { hours } })} hint="8" />}
        {service?.open && <div className="flex items-end pb-1 text-sm text-muted-foreground">{deal.plan?.hours ? <span>At {dollars(HOUR)} an hour, that’s {dollars(deal.plan.hours * HOUR)}. {deal.price !== deal.plan.hours * HOUR && <button type="button" className="font-medium text-foreground underline underline-offset-2" onClick={() => setPrice(String(deal.plan!.hours! * HOUR))}>Use this price</button>}</span> : <span>Count the hours first, and the price follows at {dollars(HOUR)} an hour. You can still type your own.</span>}</div>}
        {site && <Pick label="What have they bought from you before?" className="sm:col-span-2" value={deal.had ?? ''} onChange={(had) => { setLess(null); void change({ had }); }} options={[['', here ? `This card shows ${boughtWords(here, card.pathway)}` : 'This card shows no workshop or package'], ...(Object.keys(BOUGHT) as (keyof typeof BOUGHT)[]).map((k) => [k, boughtWords(k, card.pathway)]), ['none', 'Nothing that brings a discount']].map(([k, v]): [string, string] => [k, v.charAt(0).toUpperCase() + v.slice(1)])} />}
        {free ? <p className="rounded-lg bg-muted/60 p-4 text-sm sm:col-span-2">They pay nothing, and no invoice ever goes. In return you get an honest review and their results as numbers. Send the short agreement below.</p> : <><Box type="number" label={`Your price in dollars${service?.monthly ? ', each month' : ''}`} value={num(deal.price)} save={setPrice} again={less === null} />
        <Pick label="Where is this client?" value={deal.currency ?? ''} onChange={(currency) => void change({ currency })} options={WHERE} /></>}
        <Box type="date" label={free ? 'They can sign until' : 'The price holds until'} value={deal.holdsUntil ?? ''} save={(holdsUntil) => change({ holdsUntil })} />
        <Box type="date" label="Work can start on" value={deal.startOn ?? ''} save={(startOn) => change({ startOn })} />
      </div>
      {site && <p className="mt-3 rounded-lg bg-muted/60 p-4 text-sm">{deal.offer ? <><span className="font-semibold">{deal.offer.share}% off,</span> because they’ve bought {boughtWords(deal.offer.had, deal.path)}. That takes {dollars(deal.offer.saved)} off the usual {dollars(SITE_PRICES[deal.service as 'site-full'])}, and the price above already has it.</> : deal.service === 'site-full' ? `The usual price. It’s ${SITE_OFF['site-full'].workshop}% less for a business that has bought a workshop or a package. A session or an audit alone doesn’t count.` : `The usual price. It’s ${SITE_OFF['site-crm'].starter}% less with ${boughtWords('starter', card.pathway)} or ${boughtWords('accelerator', card.pathway)}, and ${SITE_OFF['site-crm'].transformation}% less with ${boughtWords('transformation', card.pathway)}. A workshop, a session or an audit alone doesn’t count.`}</p>}
      {!over && deal.service === 'brand-full' && <p className="mt-3 rounded-lg bg-muted/60 p-4 text-sm">If they have the free Small Brand Kit, they pay the {dollars(KIT_DIFFERENCE)} difference. Type {KIT_DIFFERENCE} as the price, and write “The Small Brand Kit, which is your gift” as what you took out.</p>}
      {!over && TO_BUILD[deal.service ?? '']?.length > 0 && <p className="mt-3 rounded-lg border border-amber-500/60 p-4 text-sm">Before you send this, choose a start date that leaves time to build. The copy we give clients doesn’t have these yet: {TO_BUILD[deal.service!].join(', ')}.</p>}
      {less && service && <form className="mt-3 rounded-lg border border-amber-500/60 p-4 text-sm" onSubmit={async (e) => { e.preventDefault(); if (await change({ price: less.price, why: less.why })) setLess(null); }}>
        <label className="font-medium">{dollars(Number(less.price))} is below your price of {dollars(floor)}{deal.offer ? ' for this client' : ''}. What did you take out?<Input className="mt-1 font-normal" value={less.why} onChange={(e) => setLess({ ...less, why: e.target.value })} placeholder="No booking calendar" /></label>
        <div className="mt-3 flex gap-2"><Button type="submit" size="sm" disabled={!less.why.trim()}>Save this price</Button><Button type="button" size="sm" variant="outline" onClick={() => setLess(null)}>Keep {dollars(deal.price ?? service.price)}</Button></div>
      </form>}
      {deal.currency === 'NGN' && deal.price !== undefined && <div className="mt-3 rounded-lg bg-muted/60 p-4 text-sm">
        {deal.naira && priceOf(deal) !== undefined ? <><p><span className="text-lg font-semibold tabular-nums">{nairaText(deal.naira.total)}</span> is this client’s fixed price.</p><p className="mt-1 text-muted-foreground">Worked out on {dateText(deal.naira.on)}, at the Central Bank’s official rate of {nairaText(deal.naira.rate)} to $1 from {dateText(deal.naira.date)}. Use the same amount in the proposal, the agreement and every invoice.</p>{deal.naira.moved !== undefined && <p className="mt-2 font-medium">That rate is {Math.abs(deal.naira.moved)}% {deal.naira.moved > 0 ? 'higher' : 'lower'} than the last one you used. Check it on the Central Bank’s website before you send this price.</p>}</>
          : <p>Work out the naira price on the day you write the proposal. This client then sees naira only, and the amount stays the same to the end.</p>}
        {!deal.agreedAt && <Button size="sm" variant={priceOf(deal) === undefined ? 'default' : 'outline'} className="mt-3" onClick={() => void act('naira', { id })}>{priceOf(deal) === undefined ? 'Work out the naira price' : 'Work it out again'}</Button>}
      </div>}
      {isPackage(deal.service) && <label className="mt-3 flex items-center gap-3 text-sm"><Checkbox checked={Boolean(deal.auditOff)} onCheckedChange={(v) => void change({ auditPaid: v === true })} />They paid for an audit in the last 60 days and didn’t get that money back, so take {money(deal.auditOff ?? 499, deal.auditOff && deal.currency === 'NGN' ? 'NGN' : 'USD')} off</label>}
      {service?.open && !deal.past.some((x) => isBuild(x.service) && x.signedAt) && <p className="mt-3 rounded-lg border border-amber-500/60 p-4 text-sm">This client has no signed agreement with you, and a quotation doesn’t say how their {(deal.path ?? card.pathway) === 'dental' ? 'patients' : 'customers'}’ details are looked after. Keep this job away from {(deal.path ?? card.pathway) === 'dental' ? 'patient' : 'customer'} lists, or choose a build with an agreement.</p>}
      {canThree(deal.service) && <label className="mt-3 flex items-center gap-3 text-sm"><Checkbox checked={Boolean(deal.three)} onCheckedChange={(v) => void change({ three: v === true })} />They pay in three parts: 40% to start, 30% when stage 2 is finished, 30% when it passes their tests. The total stays the same</label>}
      {parts.length > 0 && <p className="mt-3 text-sm text-muted-foreground">{parts.map((p) => `${p.what}: ${money(p.amount, deal.currency ?? 'USD')}`).join('. ')}.{deal.leftOut ? ` Left out: ${deal.leftOut}.` : ''}</p>}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        {early && s !== 'scoping' && <><label className="text-sm font-medium">I promised a proposal by<Input type="date" className="mt-1 h-9 font-normal" value={by} onChange={(e) => setBy(e.target.value)} /></label>{press('scoping', 'Move to Scoping', { by }, true)}</>}
        {early && ready && !online.length && (papersOn ? press('proposalSent', 'I sent it another way', undefined, true) : press('proposalSent', isBuild(deal.service) ? 'I sent the proposal' : free ? 'I sent the agreement' : 'I sent the quotation'))}
        {!over && s !== 'agreed' && ready && !free && step('agreed', asked ? 'They said yes by message' : 'They said yes in writing', early || asked)}
        {!over && ready && !free && needsPaper(deal) && deal.sentAt && !deal.paperAt && !deal.signedAt && !online.length && step('paperSent', 'I sent the agreement', !deal.agreedAt)}
        {!over && deal.paperAt && !deal.signedAt && !online.length && !deal.payments.some((p) => p.sale === deal.sale && p.status !== 'cancelled') && press('paperSent', 'I didn’t send it after all', { undo: true }, true)}
        {!over && needsPaper(deal) && (deal.agreedAt || (free && deal.sentAt)) && !deal.signedAt && !online.length && step('signed', 'The agreement is signed', !deal.paperAt)}
        {!over && deal.signedAt && !online.some((r) => r.signed) && press('signed', 'Not signed after all', { undo: true }, true)}
        {['won', 'lost', 'notfit'].includes(s) && press('newSale', 'Start another sale', undefined, true)}
        {s === 'won' && !deal.handedOver && !isBuild(deal.service) && press('handedOver', 'Handed over to delivery')}
      </div>
      {s === 'agreed' && <p className="mt-2 text-sm text-muted-foreground">This card moves to Won by itself{needsPaper(deal) ? ', once the agreement is signed and the first payment has arrived' : ' when the payment arrives'}.</p>}
      {!['won', 'lost', 'notfit'].includes(s) && <StopHere card={card} act={act} />}
    </Part>
  );
}

function Doubts({ card, act, deal }: { card: Card; act: Act; deal: Deal }) {
  return (
    <Part title="Doubts">
      <p className="mb-3 text-sm text-muted-foreground">Ask first, answer once, and accept a no. Press the button when they say it, so you can count it later.</p>
      <ul className="divide-y rounded-lg border">{eightFor(card.pathway).map((d) => { const said = deal.doubts.filter((x) => x.key === d.key); return (
        <li key={d.key} className="p-3">
          <div className="flex items-center justify-between gap-3">
            <details className="min-w-0 flex-1"><summary className="cursor-pointer text-sm font-medium">“{d.doubt}”{said.length > 0 && <span className="ml-2 font-normal text-muted-foreground">{said.length === 1 ? `said ${day(said[0].at)}` : `said ${said.length} times`}</span>}</summary>
              <div className="mt-3 space-y-2 text-sm"><p><span className="font-medium">Ask:</span> “{d.ask}”</p>{d.paths.map(([when, say]) => <p key={when}><span className="font-medium">{when}:</span> {say}</p>)}<p><span className="font-medium">Stop when</span> {d.stop}</p><CopyButton text={d.ask} label="Copy the question" /></div>
            </details>
            <Button size="sm" variant={said.length ? 'secondary' : 'outline'} aria-label={said.length ? `Take back “${d.doubt}”` : `They said “${d.doubt}”`} onClick={() => void act('doubt', { id: card.id, key: d.key, ...(said.length && { undo: true }) })}>{said.length ? 'Take back' : 'They said it'}</Button>
          </div>
        </li>
      ); })}</ul>
    </Part>
  );
}

/** Payments made before invoices were switched on, or while they are off. */
function Payments({ card, act, deal, payOn, old }: { card: Card; act: Act; deal: Deal; payOn: boolean; old?: boolean }) {
  const id = card.id;
  const list = deal.payments.filter((p) => !old || !p.bill);
  const [form, setForm] = useState<{ what: string; amount: string; part?: number; due: string; number: string } | null>(null);
  const [hand, setHand] = useState<{ pay: string; amount: string; on: string; ref: string } | null>(null);
  const next = nextPart(deal);
  const unit = deal.currency === 'NGN' ? 'naira' : 'dollars';
  const link = (p: Payment) => `https://www.scalewitholaiya.com/pay/${id}/${p.key}`;
  const start = () => setForm({ what: next?.what ?? '', amount: num(next?.amount), part: next?.part, due: '', number: '' });
  const field = 'mt-1 font-normal';
  return (
    <Part title={old ? 'Payments from before' : 'Payments'} action={!old && !form && deal.currency && <Button size="sm" variant="outline" onClick={start}>New payment</Button>}>
      {!deal.payments.length && !form && <p className="text-sm text-muted-foreground">{deal.currency ? 'None yet. Make one when they say yes, with the same amount and number as their invoice.' : 'Choose where the client is first, because it decides the currency.'}</p>}
      {form && <form className="mb-4 space-y-3 rounded-lg border p-4" onSubmit={async (e) => { e.preventDefault(); if (await act('payNew', { id, ...form })) setForm(null); }}>
        <label className="block text-sm font-medium">What it’s for<Input className={field} value={form.what} onChange={(e) => setForm({ ...form, what: e.target.value })} placeholder="First half of the Never-Closed Front Desk" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Amount in {unit}<Input inputMode="decimal" className={field} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label>
          <label className="text-sm font-medium">Invoice number<Input className={field} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} placeholder="SWO-2027-001" /></label>
          <label className="text-sm font-medium">Due<Input type="date" className={field} value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></label>
        </div>
        <div className="flex gap-2"><Button type="submit" size="sm" disabled={!form.what || !form.amount}>Create payment request</Button><Button type="button" size="sm" variant="outline" onClick={() => setForm(null)}>Not now</Button></div>
      </form>}
      <ul className="space-y-3">{list.map((p) => (
        <li key={p.id} className={cn('rounded-lg border p-4 text-sm', p.status === 'cancelled' && 'opacity-60')}>
          <div className="flex justify-between gap-4"><span className="font-medium">{p.what}</span><span className="font-semibold tabular-nums">{money(p.amount, p.currency)}</span></div>
          <p className="mt-1 text-muted-foreground">{p.status === 'cancelled' ? 'Cancelled' : p.status === 'paid' ? `${p.paid!.test ? 'Test only, no money moved. ' : p.paid!.check ? 'You had cancelled this, and then money came. ' : ''}Paid on ${day(p.paid!.at)}${p.paid!.amount !== p.amount ? `, ${money(p.paid!.amount, p.currency)}` : ''}. ${p.paid!.how === 'transfer' ? 'By transfer' : 'By Paystack'}, ${p.paid!.ref}` : `Not paid yet${p.due ? `. Due ${dateText(p.due)}` : ''}${p.tries.length ? '. They opened Paystack' : ''}`}{p.number ? `. Invoice ${p.number}` : ''}</p>
          {p.status === 'open' && <div className="mt-3 flex flex-wrap gap-2">
            {payOn && !card.email && <p className="w-full">Add their email address under Details first. Paystack needs it to take a payment.</p>}
            {payOn && card.email && <><CopyButton text={link(p)} label="Copy payment link" /><Button asChild size="sm" variant="outline"><a href={link(p)} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />See it</a></Button>{p.tries.length > 0 && <Button size="sm" variant="outline" onClick={() => void act('payCheck', { id })}>Check with Paystack</Button>}</>}
            <Button size="sm" variant="outline" onClick={() => setHand({ pay: p.id, amount: num(p.amount), on: '', ref: '' })}>It came another way</Button>
            <Button size="sm" variant="ghost" onClick={() => void act('payCancel', { id, pay: p.id })}>Cancel it</Button>
          </div>}
          {p.status === 'paid' && p.paid?.check && <Button size="sm" variant="outline" className="mt-3" onClick={() => void act('payFine', { id, pay: p.id })}>I checked it, and it counts</Button>}
          {p.status === 'paid' && p.paid?.test && <Button size="sm" variant="outline" className="mt-3" onClick={() => void act('payCancel', { id, pay: p.id })}>Clear this test</Button>}
          {hand?.pay === p.id && p.status === 'open' && <form className="mt-4 space-y-3 border-t pt-4" onSubmit={async (e) => { e.preventDefault(); if (await act('payByHand', { id, ...hand })) setHand(null); }}>
            <p>For a transfer, or a link you made in Paystack yourself. Check that the money is in the account first.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="font-medium">Amount that arrived, in {p.currency === 'NGN' ? 'naira' : 'dollars'}<Input inputMode="decimal" className={field} value={hand.amount} onChange={(e) => setHand({ ...hand, amount: e.target.value })} /></label>
              <label className="font-medium">Day it arrived<Input type="date" className={field} value={hand.on} onChange={(e) => setHand({ ...hand, on: e.target.value })} /></label>
              <label className="font-medium">Reference<Input className={field} value={hand.ref} onChange={(e) => setHand({ ...hand, ref: e.target.value })} /></label>
            </div>
            <div className="flex gap-2"><Button type="submit" size="sm" disabled={!hand.amount || !hand.on}>Mark as paid</Button><Button type="button" size="sm" variant="outline" onClick={() => setHand(null)}>Not now</Button></div>
          </form>}
        </li>
      ))}</ul>
      {!payOn && deal.payments.some((p) => p.status === 'open') && <p className="mt-3 text-sm text-muted-foreground">The payment page is off, so send your invoice with the bank details. When the money is in your account, press “It came another way”.</p>}
    </Part>
  );
}

function SaleMessages({ card, act, deal, payOn, billing, papersOn }: { card: Card; act: Act; deal: Deal; payOn: boolean; billing?: Billing; papersOn?: boolean }) {
  const lead = card as Lead;
  const today = lagosDay(Date.now());
  const owed = deal.payments.find((p) => p.status === 'open');
  const m = messagesFor(lead, { ...(billing?.on && { sends: true }), ...(owed?.bill && { invoice: `https://www.scalewitholaiya.com/invoice/${card.id}/${owed.key}` }), ...(owed && { amount: money(owed.amount, owed.currency), ...(owed.due && { due: dateText(owed.due) }), ...(payOn && { link: `https://www.scalewitholaiya.com/pay/${card.id}/${owed.key}` }) }) });
  const after = proposalFollowUps(saleWords(lead));
  const late = Boolean(owed?.due && owed.due < today);
  const s = card.stage;
  const first = s === 'proposal' ? after[deal.followUps] : s === 'agreed' ? (owed?.bill || refsOf(deal).some((r) => !r.stopped) ? null : owed ? m.payment : m.agreed) : s === 'won' ? (late ? m.late : owed && !owed.bill && deal.handedOver ? m.payment : m.won) : s === 'lost' ? m.lost : s === 'later' ? m.later : s === 'scoping' && !papersOn ? m.proposal : null;
  const rest = [m.proposal, m.quotation, m.partner, ...after, m.agreed, m.payment, m.won, m.late, m.lost, m.later].filter((x) => x.name !== first?.name);
  const box = (x: typeof rest[number], top = false) => <MessageBox key={`${x.name}-${deal.sale}-${deal.followUps}`} first={top} lead={card} message={x} act={act} followUp={s === 'proposal' && after.includes(x)} />;
  return (
    <Part title="Messages for this sale">
      <div className="space-y-3">
        {s === 'proposal' && deal.followUps >= PROPOSAL_DAYS.length && <p className="text-sm text-muted-foreground">You’ve sent all five. If they haven’t answered, move the card to Lost with the reason “No reply”.</p>}
        {first && box(first, true)}
        <details className="rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold">Every message for a sale</summary><div className="mt-4 space-y-3">{rest.map((x) => box(x))}</div></details>
      </div>
    </Part>
  );
}

/** Where the build stands. The project itself has its own page. */
function ProjectLink({ card, act }: { card: Card; act: Act }) {
  const lead = card as Lead, all = projectsOf(lead), waiting = toStart(lead);
  if (!all.length && !waiting.length) return null;
  return (
    <Part title="Project">
      <ul className="space-y-3 text-sm">{all.map((p) => { const next = nextOf(p); return <li key={p.sale.sale} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 p-4"><span><span className="font-medium">{saleName(p.sale)}: {PHASES[phaseOf(p)].toLowerCase()}</span><span className="block text-muted-foreground">{next ? `Next: ${next.name.split(':')[0]}${next.planned ? `, ${dateText(next.planned)}` : ''}` : 'Every step is done'}</span></span><Button asChild size="sm" variant="outline"><a href={`/admin-olaiya/projects?open=${card.id}`}>Open the project</a></Button></li>; })}
        {waiting.map((w) => <li key={w.sale} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 p-4"><span>{saleName(w)} is signed. Its project fills itself in from the papers.</span><Button size="sm" onClick={() => void act('workStart', { id: card.id, sale: w.sale })}>Start the project</Button></li>)}</ul>
    </Part>
  );
}

/** Their Monthly Care, once they've said yes to it. It has its own page too. */
function CareLink({ card }: { card: Card }) {
  const all = caresOf(card as Lead), today = lagosDay(Date.now());
  if (!all.length) return null;
  return (
    <Part title="Monthly Care">
      <ul className="space-y-3 text-sm">{all.map((c) => { const mine = careLooks(c).filter((l) => l.now); return <li key={c.sale.sale} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 p-4"><span className="min-w-0 flex-1"><span className="font-medium">{c.name}: {STATES[stateOf(c, today)].toLowerCase()}</span><span className="block text-muted-foreground">{mine[0]?.text ?? 'Nothing waits for you'}</span></span><Button asChild size="sm" variant="outline"><a href={`/admin-olaiya/care?open=${card.id}`}>Open their care</a></Button></li>; })}</ul>
    </Part>
  );
}

export function SalesPanel({ card, act: send, payOn, billing, papersOn }: { card: Card; act: Act; payOn: boolean; billing?: Billing; papersOn?: boolean }) {
  const deal = card.deal ?? empty;
  // One at a time, so a box he just left is saved before the button he pressed next.
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const act: Act = useCallback((action, body) => { const mine = line.current.then(() => send(action, body)); line.current = mine.catch(() => undefined); return mine; }, [send]);
  const props = { card, act, deal };
  const calling = !['proposal', 'deciding', 'agreed', 'won', 'later', 'lost', 'notfit'].includes(card.stage);
  const before = deal.payments.some((p) => !p.bill), bills = deal.payments.some((p) => p.bill);
  // With invoices on, they take the place of the payments he makes by hand. One that has gone always shows.
  const money = billing && (billing.on || bills)
    ? <><Part title="Invoices"><InvoicePanel card={card} act={act} billing={billing} payOn={payOn} blocked={billing.on ? undefined : 'Invoices are switched off, so nothing new goes out. The ones below still open.'} /></Part>{before && <Payments {...props} payOn={payOn} old />}</>
    : <Payments {...props} payOn={payOn} />;
  // With online papers on, they are made and followed here. Any that went out always show.
  const papers = (papersOn || [deal, ...deal.past].some((x) => refsOf(x).length)) && <PapersPanel card={card} act={act} billing={billing} on={Boolean(papersOn)} />;
  if (card.stage === 'stop') return <>{papers}{deal.payments.length ? money : null}</>;
  return (
    <>
      {calling && <CallSheet {...props} />}
      <Sale {...props} billing={billing} papersOn={papersOn} />
      <ProjectLink card={card} act={act} />
      <CareLink card={card} />
      {papers}
      {!['won', 'lost', 'notfit'].includes(card.stage) && <Doubts {...props} />}
      {card.stage !== 'booked' && <SaleMessages {...props} payOn={payOn} billing={billing} papersOn={papersOn} />}
      {money}
      {!calling && <CallSheet {...props} />}
    </>
  );
}
