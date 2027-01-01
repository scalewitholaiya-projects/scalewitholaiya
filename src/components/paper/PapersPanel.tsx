'use client';

import { useMemo, useState } from 'react';
import { CircleAlert, Download, Eye, FileCheck2, Loader2, PenLine, Printer, Send } from 'lucide-react';
import { Box, CopyButton, Part, Pick, day, dayTime, type Act, type Card } from '@/components/leads/shared';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { CARE, OUR_AGREE, SIGNER, careFits, careRange, smallOf, type CareKey } from '@/content/papers';
import { careName } from '@/content/names';
import { isAudit, isBuild, isFree } from '@/content/sales';
import { dateText } from '@/lib/leads/deal';
import { unsure } from '@/lib/leads/invoice';
import { nameOf, clientOf, draw, exact, holdsOf, paperState, planOf, refsOf, type Draft, type PaperState, type PaperView } from '@/lib/leads/papers';
import { lagosDay } from '@/lib/leads/score';
import type { Billing, Lead, PaperKind, PaperRef } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { AgreementParts } from './Agreements';
import { PaperSheet } from './PaperSheet';
import { PenRecord, SignedCopy } from './PenRecord';
import { SendScan } from './SendScan';

const SITE = 'https://www.scalewitholaiya.com';
const CHIP: Record<PaperState, [string, string]> = {
  waits: ['Ready, waits for their yes', 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'], open: ['Waiting for them', 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'],
  late: ['Its date has passed', 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'], agreed: ['They said yes', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'],
  signed: ['Signed by both', 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'], stopped: ['Closed', 'bg-muted text-muted-foreground'], replaced: ['Replaced', 'bg-muted text-muted-foreground'],
};
/** "pen": they chose paper, so what we wait for has another name. */
export const PaperChip = ({ state, pen }: { state: PaperState; pen?: PaperRef['pen'] }) => {
  const [words, look] = pen?.sent && ['open', 'late'].includes(state) ? ['Check their signed copy', CHIP.waits[1]] : pen && state === 'open' ? ['Signing on paper', CHIP.open[1]] : CHIP[state];
  return <span className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', look)}>{words}</span>;
};

/** The real page, as the client sees it, opened over the desk. */
export function LookAt({ act, ask, onClose }: { act: Act; ask: { id: string; kind?: PaperKind; paper?: string }; onClose: () => void }) {
  const [view, setView] = useState<PaperView | null>(null);
  const [asked, setAsked] = useState(false);
  if (!asked) { setAsked(true); void act('paperSee', ask).then((r) => (r ? setView(r.view) : onClose())); }
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[94vh] max-w-[900px] overflow-y-auto border-0 bg-[#EFE9DB] p-0 sm:p-6 [&>button]:z-10 [&>button]:text-[#FAF8F3] sm:[&>button]:right-9 sm:[&>button]:top-9">
        <DialogTitle className="sr-only">The paper</DialogTitle><DialogDescription className="sr-only">Exactly what the client sees</DialogDescription>
        {!view ? <Loader2 className="mx-auto my-32 h-8 w-8 animate-spin text-[#0E7C66]" aria-label="Loading" /> : 'blocks' in view ? <PaperSheet view={view} /> : null}
      </DialogContent>
    </Dialog>
  );
}

const PLACE = {
  told: 'You run a cleaning company with 12 staff. People ask for prices by WhatsApp, and replies depend on who is free.', tools: 'WhatsApp Business, and the AI service that writes replies', keeper: 'Bisi, your office manager',
};
/** Everything a paper needs that isn't on the call sheet. Each box saves when he leaves it. */
function Details({ card, act, parts }: { card: Card; act: Act; parts?: Draft['parts'] }) {
  const lead = card as Lead, d = card.deal!, c = clientOf(lead), p = planOf(lead), service = d.service ?? '', build = isBuild(service), free = isFree(service), dental = d.path === 'dental', small = smallOf(service, d.path);
  const naira = d.currency === 'NGN', unit = naira ? 'naira' : 'dollars';
  const who = (k: string) => (v: string) => act('paperPlan', { id: card.id, client: { [k]: v } });
  const plan = (k: string) => (v: string) => act('paperPlan', { id: card.id, plan: { [k]: v } });
  const h = 'text-sm font-semibold sm:col-span-2';
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <p className={h}>Who signs</p>
      <Box label="Full legal name of the business or person" value={c.legal} save={who('legal')} hint="Bright Rooms Cleaning Ltd" />
      <Box label="Registration number, if it’s a company" value={c.rc ?? ''} save={who('rc')} hint="RC 1234567" />
      <Box className="sm:col-span-2" label="Their address and country" value={c.address} save={who('address')} hint="Yaba, Lagos, Nigeria" />
      <Box label="Full name of the person who signs" value={c.signer} save={who('signer')} />
      <Box label="Their role" value={c.role} save={who('role')} hint="Founder" />
      <Box className="sm:col-span-2" label="Their email. The papers and the code to sign go here" type="email" value={c.email} save={who('email')} />
      {build && <>
        <p className={cn(h, 'mt-3')}>What the proposal says</p>
        <Box area className="sm:col-span-2" label="What they told you, in two or three sentences. They read this first" value={p.told ?? ''} save={plan('told')} hint={PLACE.told} />
        <Box area className="sm:col-span-2" label="Why it fits them, if you want to add a line" value={p.fit ?? ''} save={plan('fit')} />
        {service === 'transformation' && <>
          <Box label="The departments, up to 3" value={p.departments ?? ''} save={plan('departments')} hint="sales, support and bookings" />
          <Box label="What each assistant does, up to 4" value={p.assistants ?? ''} save={plan('assistants')} hint="new enquiries, support, bookings" />
          <Box label="Systems you’ll connect, up to 3" value={p.systems ?? ''} save={plan('systems')} hint="your calendar and accounts app" />
          <Box label="What the simple app does" value={p.app ?? ''} save={plan('app')} hint="a page with each day’s bookings" />
          {[0, 1, 2, 3].map((i) => <Box key={i} label={`When stage ${i + 1} happens`} value={p.when?.[i] ?? ''} save={(v) => act('paperPlan', { id: card.id, plan: { when: [0, 1, 2, 3].map((n) => (n === i ? v : p.when?.[n] ?? '')) } })} hint={`Weeks ${i * 3 + 1} to ${i * 3 + 3}`} />)}
        </>}
        <Box type="date" label="Handover by" value={p.handover ?? ''} save={plan('handover')} />
        <Box type="number" label={`Software cost a month, in ${unit}`} value={d.sheet.software === undefined ? '' : String(d.sheet.software)} save={(software) => act('sheet', { id: card.id, sheet: { software } })} />
        <Box className="sm:col-span-2" label="Which software that is" value={p.tools ?? ''} save={plan('tools')} hint={PLACE.tools} />
        <Box label="What you need access to" value={p.access ?? ''} save={plan('access')} />
        <Box label="Who will look after the system" value={p.keeper ?? ''} save={plan('keeper')} hint={PLACE.keeper} />
        <Box area className="sm:col-span-2" label={`Services that hold their ${dental ? 'patients' : 'customers'}’ details, with the country each one keeps them in`} value={p.holders ?? ''} save={plan('holders')} />
        <Pick label="Offer Monthly Care in the agreement?" value={p.care ?? ''} onChange={(v) => void plan('care')(v)} options={[['', 'No'], ...Object.entries(CARE).filter(([k]) => careFits(k, service)).map(([k, v]): [string, string] => [k, `${careName(k as CareKey, d.path)}, ${careRange(k)} a month`])]} />
        {p.care && <Box type="number" label={`Its price in dollars a month${naira ? '. They see naira' : ''}`} value={p.carePrice === undefined ? '' : String(p.carePrice)} save={plan('carePrice')} hint={String(CARE[p.care].low)} />}
        {parts && <AgreementParts card={card} act={act} parts={parts} />}
      </>}
      {small && <>
        <p className={cn(h, 'mt-3')}>{free ? 'What the agreement says' : 'What the quotation says'}</p>
        {small.job && <Box className="sm:col-span-2" label="A short name for the job. It goes on the quotation and the invoice" value={p.job ?? ''} save={plan('job')} hint="Instagram as a second way to enquire" />}
        {!free && <Box area className="sm:col-span-2" label="The work" value={p.work ?? ''} save={plan('work')} hint={small.job ? 'Messages to your Instagram page reach the same lead list, with the same alert to your phone' : undefined} />}
        <Box type={isAudit(service) || small.own || small.kit || small.job ? 'date' : 'text'} label={isAudit(service) ? 'The report is ready by' : small.job ? 'It’s ready by' : small.kit ? 'The kit is ready by' : small.own ? 'The website is ready by' : 'Day, time and place'} value={p.ready ?? ''} save={plan('ready')} hint="Thursday 4 March 2027, 10 AM to 1 PM, Lagos time" />
        {small.job && <Box className="sm:col-span-2" label="How you’ll both know it’s finished" value={p.done ?? ''} save={plan('done')} hint="A test message from Instagram is on your lead list, and the alert reached your phone" />}
        {small.site && <Box type="date" label="The free website is ready by" value={p.siteBy ?? ''} save={plan('siteBy')} />}
        {small.travel && <><Box label="Travel: who, from where and to where" value={p.travelFor ?? ''} save={plan('travelFor')} hint="Ismail, Lagos to Ibadan and back" /><Box type="number" label={`What the travel costs, in ${unit}`} value={p.travelCost === undefined ? '' : String(p.travelCost)} save={plan('travelCost')} /></>}
        {small.travel && <><Box label="A room, food or anything else you charge for" value={p.extraFor ?? ''} save={plan('extraFor')} hint="Room for the day, in Ibadan" /><Box type="number" label={`What that costs, in ${unit}`} value={p.extraCost === undefined ? '' : String(p.extraCost)} save={plan('extraCost')} /></>}
        {(small.site || small.own) && <Box className="sm:col-span-2" type="number" label={`About what a web address and hosting cost a year, in ${unit}. They pay that themselves`} value={p.hosting === undefined ? '' : String(p.hosting)} save={plan('hosting')} />}
        {!free && <Box className="sm:col-span-2" label="Software they need to pay for, with what it costs. Leave it empty if there’s none, and the quotation says so" value={p.buy ?? ''} save={plan('buy')} hint="ChatGPT Plus, $20 a month for each person" />}
        <Box area className="sm:col-span-2" label="What isn’t included" value={p.not ?? ''} save={plan('not')} />
      </>}
      {service === 'care' && <Pick label="Which plan" value={p.care ?? ''} onChange={(v) => void plan('care')(v)} options={[['', 'Choose one'], ...Object.keys(CARE).map((k): [string, string] => [k, `${careName(k as CareKey, d.path)}, ${careRange(k)} a month`])]} />}
    </div>
  );
}

/** Ismail reads both papers, types his own name and sends them. Nobody else can do this for him. */
function SendBox({ card, act, build, again, on, onClose }: { card: Card; act: Act; build: boolean; again: boolean; on: boolean; onClose: () => void }) {
  const lead = card as Lead, d = card.deal!, free = isFree(d.service), signs = build || free, c = clientOf(lead), cur = d.currency ?? 'USD';
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const draft = useMemo(() => draw(lead), [lead]), total = d.currency === 'NGN' ? d.naira?.total ?? 0 : d.price ?? 0;
  const line = (k: string, v: string) => <div className="flex justify-between gap-6 border-b py-2 last:border-0"><dt className="text-muted-foreground">{k}</dt><dd className="break-words text-right font-medium">{v}</dd></div>;
  return (
    <form className="mt-4 rounded-xl border border-primary/50 bg-primary/5 p-5 text-sm" onSubmit={async (e) => { e.preventDefault(); setBusy(true); if (await act('paperSend', { id: card.id, name, agree, again })) onClose(); setBusy(false); }}>
      <p className="text-base font-semibold">{free ? 'Sign the free audit agreement, and send it' : build ? 'Sign the agreement, and send the proposal' : 'Send the quotation'}</p>
      <dl className="mt-3">{line('To', `${c.signer}, ${c.email}`)}{line('For', c.legal || c.signer)}{line('Price', free ? 'Free' : `${exact(total, cur)}${d.auditOff && build ? `, less ${exact(d.auditOff, cur)} for the audit` : ''}${d.offer ? `, with ${d.offer.share}% off` : ''}`)}{line(free ? 'They can sign until' : 'They can say yes until', dateText(holdsOf(d)))}</dl>
      {signs ? <>
        <p className="mt-4 leading-relaxed">{free ? 'The agreement goes now, with your signature on it. It binds you once they sign it too, and no invoice ever follows. Until then you can take it back.' : 'The proposal goes now. The agreement you sign here goes by itself when they say yes, word for word, and it binds you once they sign it too. Until then you can take both back.'}</p>
        <label className="mt-4 block font-medium">Type your full name to sign<Input className="mt-1 font-normal" value={name} autoComplete="off" placeholder={SIGNER.name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="mt-3 flex items-start gap-3"><Checkbox className="mt-0.5" checked={agree} onCheckedChange={(v) => setAgree(v === true)} /><span>{OUR_AGREE}</span></label>
      </> : <p className="mt-4 leading-relaxed">It goes now. When they say yes, their invoice goes by itself. Read the part called “What else you could pay” first, because it has to name every cost.</p>}
      {!on && <p className="mt-3 font-medium text-amber-700 dark:text-amber-400">Online papers are switched off, so nothing can go yet. Turn them on under Proposals, Settings.</p>}
      <div className="mt-4 flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy || !on || draft.missing.length > 0 || (signs && (!agree || name.trim().toLowerCase() !== SIGNER.name.toLowerCase()))}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : signs ? <PenLine className="mr-1.5 h-4 w-4" /> : <Send className="mr-1.5 h-4 w-4" />}{signs ? 'Sign and send' : 'Send it'}</Button><Button type="button" size="sm" variant="outline" onClick={onClose}>Not now</Button></div>
    </form>
  );
}

function Row({ card, act, r }: { card: Card; act: Act; r: PaperRef }) {
  const [see, setSee] = useState(false);
  const [until, setUntil] = useState<string | null>(null);
  const [pen, setPen] = useState<'' | 'look' | 'record'>('');
  const [problem, setProblem] = useState('');
  const [now] = useState(() => Date.now());
  const state = paperState(card as Lead, r), at = { id: card.id, paper: r.id }, link = `${SITE}/papers/${card.id}/${r.key}`;
  const waiting = state === 'open' || state === 'late', byHand = waiting && r.kind !== 'proposal', lost = waiting ? unsure(r, now) : Boolean(r.signed?.copies && unsure(r.signed.copies, now));
  const said = state === 'signed' ? `${r.signed!.name} signed ${r.signed!.pen ? `on paper, dated ${dateText(r.signed!.pen)}. You recorded it on ${dayTime(r.signed!.at)}` : `on ${dayTime(r.signed!.at)}`}. ${r.signed!.copies?.mailed ? 'You both have a signed copy by email.' : ''}`
    : state === 'agreed' ? `${r.yes!.by === 'paper' ? `${r.yes!.name} signed it on paper, and you recorded it` : r.yes!.by === 'you' ? 'You recorded their yes' : `${r.yes!.name} said yes`} on ${dayTime(r.yes!.at)}.`
      : state === 'waits' ? `You signed it on ${day(r.date)}. It goes by itself when they say yes.`
        : state === 'replaced' ? `${r.replacedBy} took its place.` : state === 'stopped' ? (r.stopped ? `Closed on ${day(r.stopped)}.` : 'Closed, because this sale has ended.')
          : `Sent to ${r.to.email}${r.mailed ? ` on ${dayTime(r.mailed)}` : ''}. ${r.opened ? `Opened on ${dayTime(r.opened)}.` : 'Not opened yet.'} They have until ${dateText(r.until!)}.${r.pen?.sent ? ` A signed copy came on ${dayTime(r.pen.sent)}.` : r.pen ? ` ${r.pen.by === 'them' ? 'They chose' : 'You chose'} paper on ${day(r.pen.at)}, and nothing has come back yet.` : ''}`;
  return (
    <li className={cn('rounded-xl border p-4 text-sm', ['stopped', 'replaced'].includes(state) && 'opacity-60', state === 'waits' && 'border-dashed')}>
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{nameOf(card as Lead, r)} <span className="tabular-nums text-muted-foreground">{r.no}</span></p><PaperChip state={state} pen={r.pen} /></div>
      <p className="mt-1.5 leading-relaxed text-muted-foreground">{said}</p>
      {r.signed && <p className="mt-1.5 text-muted-foreground">{([['name', 'Name them'], ['pictures', 'Show pictures'], ['results', 'Share results'], ['video', 'A video review']]).filter(([k]) => k in r.signed!.ticks).map(([k, w]) => `${w}: ${r.signed!.ticks[k] ? 'yes' : 'no'}`).join('. ') || 'Nothing to show'}.{r.signed.ticks.care ? ' They want Monthly Care after handover.' : ''}</p>}
      {lost && <p className="mt-2 font-medium text-amber-700 dark:text-amber-400">The email may not have gone. Check with them before you send it again.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setSee(true)}><Eye className="mr-1.5 h-4 w-4" />See it</Button>
        {state !== 'waits' && state !== 'stopped' && state !== 'replaced' && <Button asChild size="sm" variant="outline"><a href={`${link}/pdf`} target="_blank" rel="noopener noreferrer"><Download className="mr-1.5 h-4 w-4" />PDF</a></Button>}
        {byHand && r.pen && <Button asChild size="sm" variant="outline"><a href={`${link}/pdf?copy=paper`} target="_blank" rel="noopener noreferrer"><Printer className="mr-1.5 h-4 w-4" />Paper copy</a></Button>}
        {byHand && (r.pen || state === 'late') && <Button size="sm" variant={r.pen?.sent ? 'default' : 'outline'} onClick={() => setPen(pen ? '' : 'record')}><FileCheck2 className="mr-1.5 h-4 w-4" />{r.pen?.sent ? 'Check and record it' : 'It came back signed on paper'}</Button>}
        {state === 'open' && byHand && !r.pen && <Button size="sm" variant="ghost" onClick={() => void act('penWant', at)}>They’d rather sign on paper</Button>}
        {r.signed?.pen && <Button size="sm" variant="outline" onClick={() => setPen(pen ? '' : 'look')}><FileCheck2 className="mr-1.5 h-4 w-4" />Their signed copy</Button>}
        {state === 'signed' && <Button size="sm" variant="ghost" onClick={() => void act('paperAgain', { ...at, copies: true })}>Send the signed copies again</Button>}
        {state === 'open' && <Button size="sm" variant="outline" onClick={() => void act('paperAgain', at)}>Send it again</Button>}
        {waiting && <Button size="sm" variant="ghost" onClick={() => setUntil(until === null ? '' : null)}>Give them more days</Button>}
        {state === 'open' && <CopyButton text={link} label="Copy their link" />}
      </div>
      {byHand && pen === 'record' && <PenRecord card={card} act={act} r={r} onClose={() => setPen('')}>
        <SendScan className={buttonVariants({ variant: 'outline', size: 'sm' })} onProblem={setProblem} step={async (s, b) => { const got = await act(({ start: 'penStart', piece: 'penPiece', done: 'penDone' } as const)[s], { ...at, ...b }); if (!got) throw new Error('The files didn’t go. Please try again.'); return got; }}>{r.pen?.sent ? 'Add a better copy' : 'Add the scan or photos'}</SendScan>
        {problem && <p role="alert" className="mt-2 font-medium text-destructive">{problem}</p>}
      </PenRecord>}
      {r.signed?.pen && pen === 'look' && <div className="mt-3 border-t pt-3"><SignedCopy act={act} at={at} /></div>}
      {until !== null && <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act('paperDays', { ...at, until })) setUntil(null); }}><label className="font-medium">They can answer until<Input type="date" className="mt-1 h-9 font-normal" min={lagosDay(now)} value={until} onChange={(e) => setUntil(e.target.value)} /></label><Button type="submit" size="sm" disabled={!until}>Save</Button></form>}
      {see && <LookAt act={act} ask={at} onClose={() => setSee(false)} />}
    </li>
  );
}

/** The proposal and agreement of one sale: fill in, look, sign, send, and then watch them move by themselves. */
export function PapersPanel({ card, act, billing, on }: { card: Card; act: Act; billing?: Billing; on: boolean }) {
  const lead = card as Lead, d = card.deal, [box, setBox] = useState<'' | 'send' | 'back'>(''), [see, setSee] = useState<PaperKind | null>(null);
  const refs = refsOf(d), now = refs.filter((r) => !r.stopped), before = [...refs.filter((r) => r.stopped), ...(d?.past ?? []).flatMap((s) => refsOf(s))];
  const build = isBuild(d?.service), free = isFree(d?.service), over = ['won', 'lost', 'notfit', 'stop'].includes(card.stage), done = now.some((r) => r.signed || (r.yes && r.kind === 'quotation'));
  const draft = useMemo(() => (d?.service && !now.length ? draw(lead) : undefined), [d, lead, now.length]);
  const title = build || !d?.service ? 'Proposal and agreement' : free ? 'Free audit agreement' : 'Quotation', kinds: PaperKind[] = build ? ['proposal', 'agreement'] : free ? ['agreement'] : ['quotation'];
  if (!d?.service && !before.length) return <Part title="Proposal and agreement"><p className="text-sm text-muted-foreground">Choose the service and where the client is under Sale. The papers then fill themselves in.</p></Part>;
  return (
    <Part title={title} action={d?.service && !over && !now.length && <div className="flex flex-wrap gap-2">{kinds.map((k) => <Button key={k} size="sm" variant="outline" onClick={() => setSee(k)}><Eye className="mr-1.5 h-4 w-4" />See the {k}</Button>)}</div>}>
      {now.length > 0 && <ul className="space-y-3">{now.map((r) => <Row key={r.id} card={card} act={act} r={r} />)}</ul>}
      {now.length > 0 && !done && !over && <div className="mt-3">
        {box !== 'back' ? <Button size="sm" variant="ghost" onClick={() => setBox('back')}>Something’s wrong. Take {now.length > 1 ? 'them' : 'it'} back</Button>
          : <div className="rounded-lg border border-amber-500/60 p-4 text-sm"><p>Their page will say that {now.length > 1 ? 'these are' : 'this is'} closed. You can then change the details here, look again and send {now.length > 1 ? 'new ones with new numbers' : 'a new one with a new number'}.</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={async () => { if (await act('paperBack', { id: card.id })) setBox(''); }}>Yes, take {now.length > 1 ? 'them' : 'it'} back</Button><Button size="sm" variant="ghost" onClick={() => setBox('')}>Leave {now.length > 1 ? 'them' : 'it'}</Button></div></div>}
      </div>}
      {d?.service && !now.length && !over && draft && <>
        <p className="mb-4 text-sm text-muted-foreground">{build ? 'These fill both papers in, with your approved words around them.' : free ? 'These fill the agreement in. Your practice gets the same audit as one that pays.' : 'These fill the quotation in, with your approved words around them.'} Nothing here needs Word or Excel.</p>
        <Details card={card} act={act} parts={draft.parts} />
        {draft.missing.length > 0 ? <div className="mt-4 flex gap-3 rounded-lg bg-muted/60 p-4 text-sm"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden /><div><p className="font-medium">Still needed before {build ? 'they' : 'it'} can go</p><ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">{draft.missing.map((m) => <li key={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</li>)}</ul></div></div>
          : box === 'send' ? <SendBox card={card} act={act} build={build} again={refs.length > 0} on={on} onClose={() => setBox('')} />
            : <div className="mt-4 flex flex-wrap items-center gap-3"><Button size="sm" onClick={() => setBox('send')}>{build || free ? 'Sign and send' : 'Send the quotation'}</Button><p className="text-sm text-muted-foreground">Everything’s filled in. Look at {build ? 'both papers' : 'it'} first.</p></div>}
      </>}
      {billing && !billing.on && !free && now.length > 0 && !d?.payments.length && <p className="mt-3 text-sm text-muted-foreground">Invoices are switched off, so no invoice follows by itself.</p>}
      {before.length > 0 && <details className="mt-4 rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold">Earlier papers</summary><ul className="mt-4 space-y-3">{before.map((r) => <Row key={r.id} card={card} act={act} r={r} />)}</ul></details>}
      {see && <LookAt act={act} ask={{ id: card.id, kind: see }} onClose={() => setSee(null)} />}
    </Part>
  );
}
