'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { MessageBox } from '@/components/leads/MessageBox';
import { Box, Pick, type Act, type Card } from '@/components/leads/shared';
import { useDesk } from '@/components/leads/useDesk';
import { PaperOver } from '@/components/paper/PaperOver';
import { Chip, short } from '@/components/project/ProjectTabs';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Card as Panel, CardContent } from '@/components/ui/card';
import { PLACES, downMessage, introMessage, pointsFor, reviewMessage, storyMessage } from '@/content/results';
import type { Pathway } from '@/content/pathways';
import { type Review } from '@/content/reviews';
import { unsorted } from '@/lib/leads/pathway';
import { dateText } from '@/lib/leads/deal';
import { PROOF_STATES, YEAR_STATES, askWords, boughtList, boughtText, boxesOf, firstOf, proofMissing, proofState, resultLooks, reviewsDue, sentOf, storyBlocks, underName, unknownSender, yearBlocks, yearMissing, yearState, yearWords, yearsOf, type ProofState, type ResultTab, type Year } from '@/lib/leads/results-plan';
import { lagosDay } from '@/lib/leads/score';
import type { Lead, Place, Proof } from '@/lib/leads/types';
import { nameOf } from '@/lib/leads/work-plan';
import { cn } from '@/lib/utils';
import { SentByForm } from './SentByForm';

export const TABS: Record<ResultTab, string> = { year: 'Year in review', reviews: 'Reviews', stories: 'Client stories', referrals: 'Who sent whom' };
const LOOK: Record<ProofState, 'good' | 'wait' | 'bad' | 'calm'> = { draft: 'calm', asked: 'wait', yes: 'good', no: 'calm', down: 'bad', gone: 'calm' };
const YEAR_LOOK = { sent: 'good', due: 'bad', soon: 'wait', later: 'calm' } as const;
const today = () => lagosDay(Date.now());
const H = ({ children }: { children: ReactNode }) => <h3 className="text-lg font-semibold">{children}</h3>;
const Note = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn('max-w-3xl text-sm leading-relaxed text-muted-foreground', className)}>{children}</p>;
const Figure = ({ name, value, note }: { name: string; value: number; note: string }) => <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{name}</p><p className="mt-2 font-display text-4xl font-semibold leading-tight lining-nums">{value}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>;
/** Puts a review on the website's review wall, or takes it off. The practice page has one that does nothing. */
export interface Wall { put: (r: Review) => Promise<void>; hide: (id: string) => Promise<void> }
export interface Open { id: string; proof?: string; sale?: number }

/** Everything after the work: the year in review, what clients let him show, their stories and who sent whom. */
export function ResultsDesk({ ask, wall, banner, first }: { ask: Act; wall: Wall; banner?: string; first?: { id?: string; tab?: string } }) {
  const { data, problem, load, act } = useDesk(ask, banner), [tab, setTab] = useState<ResultTab>((first?.tab as ResultTab) in TABS ? (first!.tab as ResultTab) : 'year'), [open, setOpen] = useState<Open | null>(null);
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;
  return <Desk leads={data.leads} wall={wall} banner={banner} tab={tab} setTab={(t) => { setTab(t); setOpen(null); }} open={open} setOpen={(o) => { setOpen(o); window.scrollTo({ top: 0 }); }} act={act} />;
}

interface DeskProps { leads: Card[]; wall: Wall; banner?: string; tab: ResultTab; setTab: (t: ResultTab) => void; open: Open | null; setOpen: (o: Open | null) => void; act: Act }
/** The same page, with its cards already loaded. */
export function Desk({ leads: cards, wall, banner, tab, setTab, open, setOpen, act: send }: DeskProps) {
  // One at a time, so a box he just left is saved before the button he pressed next.
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const act: Act = useCallback((action, body) => { const mine = line.current.then(() => send(action, body)); line.current = mine.catch(() => undefined); return mine; }, [send]);
  const [side] = useSide(), everyone = cards as Lead[], leads = everyone.filter((l) => l.pathway === side), now = today(), looks = resultLooks(leads), years = leads.flatMap((l) => yearsOf(l, now)), proofs = leads.flatMap((lead) => (lead.proofs ?? []).map((p) => ({ lead, p }))), sent = sentOf(leads);
  const waits = (t: ResultTab) => looks.filter((l) => l.tab === t && l.now).length, urgent = looks.filter((l) => l.now), waitsOn = (p: Pathway) => resultLooks(everyone.filter((l) => l.pathway === p)).filter((l) => l.now).length;
  const warn = banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>;
  const lead = open && everyone.find((l) => l.id === open.id), proof = lead?.proofs?.find((p) => p.id === open?.proof), year = everyone.flatMap((l) => yearsOf(l, now)).find((y) => y.lead.id === open?.id && y.project.sale.sale === open?.sale);
  const back = <div className="mb-4"><Button size="sm" variant="ghost" onClick={() => setOpen(null)}><ArrowLeft className="mr-1 h-4 w-4" />{TABS[tab]}</Button></div>;
  if (lead && proof) return <>{warn}{back}<ProofView key={proof.id} lead={lead} card={cards.find((l) => l.id === lead.id)!} p={proof} wall={wall} act={act} onGone={() => setOpen(null)} /></>;
  if (year) return <>{warn}{back}<YearView key={`${open!.id}${open!.sale}`} y={year} card={cards.find((l) => l.id === open!.id)!} act={act} /></>;
  return (
    <div>
      {warn}
      <SideBar waits={{ dental: waitsOn('dental'), general: waitsOn('general') }} loose={unsorted(everyone.filter((l) => boughtList(l).length || l.proofs?.length || l.sentBy)).length} what="client" />
      <div className="mb-6"><h1 className="text-3xl font-bold">After the work</h1><p className="mt-1 text-muted-foreground">{urgent.length ? `${urgent.length} ${urgent.length === 1 ? 'thing waits' : 'things wait'} for you today.` : 'Nothing waits for you today on this side.'}</p></div>
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3"><Figure name="Years to review" value={years.filter((y) => ['due', 'soon'].includes(yearState(y, now))).length} note="Due now, or up within two weeks" /><Figure name="Written yeses" value={proofs.filter(({ p }) => proofState(p) === 'yes').length} note="Reviews and stories you may show" /><Figure name="Sent by someone" value={sent.length} note={sent.some((s) => s.bought) ? `${sent.filter((s) => s.bought).length} of them bought something` : 'None of them has bought yet'} /></div>
      {urgent.length > 0 && <div className="mb-8 rounded-2xl border border-[#C9A227]/70 bg-card p-5"><h2 className="text-lg font-semibold">Waits for you</h2><ul className="mt-3 divide-y">{urgent.map((l) => <li key={l.id + l.text}><button className="group flex w-full items-start justify-between gap-4 py-2.5 text-left text-sm leading-relaxed" onClick={() => setTab(l.tab)}><span className="flex min-w-0 flex-1 gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A227]" aria-hidden /><span className="flex-1"><span className="font-medium">{l.name}.</span> {l.text}</span></span><ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden /></button></li>)}</ul></div>}
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as ResultTab[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}{waits(t) > 0 ? ` (${waits(t)})` : ''}</Button>)}</div>
      {tab === 'year' ? <Years years={years} setOpen={setOpen} /> : tab === 'referrals' ? <Referrals leads={leads} cards={cards} act={act} /> : <Proofs key={tab} kind={tab === 'stories' ? 'story' : 'review'} list={proofs.filter(({ p }) => p.kind === (tab === 'stories' ? 'story' : 'review'))} leads={leads} cards={cards} act={act} setOpen={setOpen} />}
    </div>
  );
}

const Row = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <li><button onClick={onClick} className="group grid w-full gap-x-6 gap-y-2 px-4 py-5 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)_minmax(0,0.9fr)_1.25rem] md:items-center">{children}<ArrowRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block" aria-hidden /></button></li>;
const None = ({ children }: { children: ReactNode }) => <p className="px-6 py-16 text-center text-muted-foreground">{children}</p>;

// ---------- the year in review ----------

const ORDER = ['due', 'soon', 'later', 'sent'];
function Years({ years, setOpen }: { years: Year[]; setOpen: (o: Open) => void }) {
  const now = today(), list = [...years].sort((a, b) => ORDER.indexOf(yearState(a, now)) - ORDER.indexOf(yearState(b, now)) || a.due.localeCompare(b.due));
  return <><Panel><CardContent className="p-0">{list.length ? <ul className="divide-y">{list.map((y) => { const s = yearState(y, now); return (
    <Row key={`${y.lead.id}${y.project.sale.sale}`} onClick={() => setOpen({ id: y.lead.id, sale: y.project.sale.sale })}>
      <span className="min-w-0"><span className="block truncate text-lg font-semibold">{nameOf(y.lead)}</span><span className="block text-sm text-muted-foreground">{y.care ? 'On Monthly Care: one page' : 'Without care: one message'}</span></span>
      <span className="text-sm"><Chip look={YEAR_LOOK[s]}>{YEAR_STATES[s]}</Chip><span className="mt-2 block leading-relaxed text-muted-foreground">{s === 'sent' ? `Sent ${short(y.own.sent)}` : yearMissing(y).length ? `Still to write: ${yearMissing(y).join(', ')}` : 'Ready to send'}</span></span>
      <span className="text-sm"><span className="font-medium">{y.k === 1 ? 'First year' : `Year ${y.k}`}</span><span className="block text-muted-foreground">Up on {dateText(y.due)}</span></span>
    </Row>); })}</ul> : <None>A client shows here once their build is handed over.</None>}</CardContent></Panel>
    <Note className="mt-4">A year counts from the day of handover. It holds no offer, and nothing goes by itself. Without Monthly Care they get one message instead of a page.</Note></>;
}
function YearView({ y, card, act }: { y: Year; card: Card; act: Act }) {
  const [see, setSee] = useState(false), close = useCallback(() => setSee(false), []), now = today(), s = yearState(y, now), missing = yearMissing(y), key = { id: card.id, sale: y.project.sale.sale, k: y.k };
  const set = (k: string) => (v: string) => act('year', { ...key, set: { [k]: v } }), gap = y.before !== undefined && y.now !== undefined ? y.now - y.before : undefined;
  const wrote: Act = async (a, b) => { const got = await act(a, b); if (got && a === 'wrote' && !missing.length) await act('year', { ...key, sent: now }); return got; };
  return (
    <div>
      <header className="rounded-3xl bg-[#0F1B2D] px-6 py-7 text-[#FAF8F3] sm:px-9 sm:py-9"><div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="min-w-0"><p className="text-sm font-semibold text-[#C9A227]">{dateText(y.from)} to {dateText(y.due)}</p><h1 className="mt-1.5 font-display text-4xl font-semibold leading-none sm:text-5xl">{nameOf(y.lead)}</h1><p className="mt-3 text-sm text-[#FAF8F3]/75">{y.lead.name}. {y.k === 1 ? 'Their first year' : `Year ${y.k}`}</p></div>
        <div className="min-w-0 sm:text-right"><p className="font-display text-5xl font-semibold leading-none lining-nums">{y.before ?? '…'} <span className="text-[#C9A227]" aria-label="to">→</span> {y.now ?? '…'}</p><p className="mt-2 max-w-xs text-sm text-[#FAF8F3]/75 sm:ml-auto">{y.what}{gap === undefined ? '' : gap === 0 ? '. The same as before' : ''}</p></div>
      </div></header>
      <div className="mt-6 grid grid-cols-1 gap-8 rounded-2xl border bg-card p-5 sm:p-7 lg:grid-cols-2">
        <div className="space-y-5"><H>What the year was</H>
          <Box type="number" label="Their number today" value={y.now === undefined ? '' : String(y.now)} save={set('now')} hint="Ask them, or count it yourself" />
          <Box area label="What changed, one thing on each line" value={y.changed.join('\n')} save={set('changed')} hint={'The assistant asks for the area first\nBookings on Saturdays'} />
          {!y.mine && y.changed.length > 0 && <Note>These came from the improvements in their care record. Change them as you like.</Note>}
          <Box area label="What didn’t work" value={y.own.didnt ?? ''} save={set('didnt')} hint="Instagram brought questions and no bookings, so we stopped" />
          {y.care && <Box area label="One thing for next year" value={y.own.next ?? ''} save={set('next')} hint="Answer calls outside opening hours" />}</div>
        <div className="space-y-4">{s === 'sent' ? <div className="rounded-2xl border border-primary/50 bg-primary/5 p-5"><p className="font-display text-2xl font-semibold">Sent on {dateText(y.own.sent!)}.</p><div className="mt-3 flex flex-wrap gap-2">{y.care && <Button size="sm" variant="outline" onClick={() => setSee(true)}>See it</Button>}<Button size="sm" variant="ghost" onClick={() => void act('year', { ...key, sent: '' })}>It wasn’t sent</Button></div></div> : <>
          <H>{y.care ? 'The page, and the message with it' : 'The message'}</H>
          {missing.length > 0 && <p className="rounded-lg border border-amber-500/60 p-4 text-sm">Still to write: {missing.join(', ')}.</p>}
          {y.care && <><Button onClick={() => setSee(true)}>See the page</Button><Note>Open it and press “Save as PDF”, then attach that file to your own email.</Note></>}
          <MessageBox lead={card} message={yearWords(y)} act={wrote} /></>}</div>
      </div>
      {see && <PaperOver title="One year" no={`${dateText(y.from)} to ${dateText(y.due)}`} to={nameOf(y.lead)} person={y.lead.name} side={{ name: 'Handed over', text: dateText(y.project.work.dates.handover!.done!) }} blocks={yearBlocks(y)} onClose={close} />}
    </div>
  );
}

// ---------- reviews and stories ----------

function Proofs({ kind, list, leads, cards, act, setOpen }: { kind: Proof['kind']; list: { lead: Lead; p: Proof }[]; leads: Lead[]; cards: Card[]; act: Act; setOpen: (o: Open) => void }) {
  const [who, setWho] = useState(''), clients = leads.filter((l) => boughtList(l).length && l.stage !== 'stop').sort((a, b) => nameOf(a).localeCompare(nameOf(b))), one = kind === 'story' ? 'story' : 'review';
  const start = async () => { const got = await act('proofNew', { id: who, kind }); const made = (got?.lead ?? got)?.proofs?.at(-1); if (made) setOpen({ id: who, proof: made.id }); };
  const free = kind === 'review' ? reviewsDue(leads) : [];
  return (
    <div>
      {free.length > 0 && <section className="mb-8"><H>Ask for the honest review</H><Note className="mt-1">These practices had a free audit. Send this after the call where you go through the report. If they can’t give one after all, that’s fine, and they never pay.</Note><div className="mt-4 grid gap-6 lg:grid-cols-2">{free.map((r) => <div key={r.lead.id} className="rounded-2xl border bg-card p-5"><p className="mb-3 font-semibold">{nameOf(r.lead)}</p><MessageBox lead={cards.find((c) => c.id === r.lead.id)!} message={reviewMessage(firstOf(r.lead.name), boxesOf(r.lead)?.video)} act={act} /></div>)}</div></section>}
      <Panel><CardContent className="p-0">{list.length ? <ul className="divide-y">{[...list].reverse().map(({ lead, p }) => { const s = proofState(p), left = proofMissing(p); return (
        <Row key={p.id} onClick={() => setOpen({ id: lead.id, proof: p.id })}>
          <span className="min-w-0"><span className="block truncate text-lg font-semibold">{nameOf(lead)}</span><span className="block text-sm text-muted-foreground">{boughtText(p) || 'What it was for: to write'}</span></span>
          <span className="line-clamp-3 text-sm leading-relaxed">{p.words ? `“${p.words}”` : <span className="text-muted-foreground">Their words: to write</span>}</span>
          <span className="text-sm"><Chip look={LOOK[s]}>{PROOF_STATES[s]}</Chip><span className="mt-1.5 block text-muted-foreground">{s === 'yes' ? `${short(p.yes!.on)}${p.shown ? '. On your website' : ''}` : s === 'draft' && left.length ? `${left.length} to write` : s === 'asked' ? `Asked ${short(p.asked)}` : s === 'down' ? `Asked ${short(p.down!.on)}` : ''}</span></span>
        </Row>); })}</ul> : <None>{kind === 'story' ? 'No client story yet. The best time is after their day 30, when they have a number.' : 'No review on record yet. The best time to ask is after their day 30.'}</None>}</CardContent></Panel>
      <form className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border bg-muted/40 p-5" onSubmit={(e) => { e.preventDefault(); void start(); }}><Pick label={`Write down a new ${one} from`} className="min-w-56 flex-1" value={who} onChange={setWho} options={[['', clients.length ? 'Choose a client' : 'No client has bought anything yet'], ...clients.map((l): [string, string] => [l.id, `${nameOf(l)}${l.name !== nameOf(l) ? `, ${l.name}` : ''}`])]} /><Button type="submit" disabled={!who}>Start it</Button></form>
      <Note className="mt-4">{kind === 'story' ? 'One page, eight points. The client reads and approves every word before anyone else sees it.' : 'Never pay for a review, and never tie one to a discount or a gift. A free audit is the one exception: its agreement asks for an honest review, good or bad, and we always say that the audit was free. Their yes covers the exact words, the name, the business, any picture and where it’s shown.'}</Note>
    </div>
  );
}

function ProofView({ lead, card, p, wall, act, onGone }: { lead: Lead; card: Card; p: Proof; wall: Wall; act: Act; onGone: () => void }) {
  const s = proofState(p), story = p.kind === 'story', missing = proofMissing(p), boxes = boxesOf(lead), things = boughtList(lead), key = { id: card.id, proof: p.id }, first = firstOf(lead.name);
  const [change, setChange] = useState(false), [see, setSee] = useState(false), close = useCallback(() => setSee(false), []), [yes, setYes] = useState({ on: today(), words: '', kept: '' }), [busy, setBusy] = useState(false), [failed, setFailed] = useState('');
  const locked = !['draft', 'no'].includes(s) && !change, set = async (v: Record<string, unknown>) => { const got = await act('proofSet', { ...key, set: v, ...(change && { sure: true }) }); if (got) setChange(false); return got; };
  const flip = (k: Place) => set({ where: p.where.includes(k) ? p.where.filter((x) => x !== k) : [...p.where, k] });
  // The website's own list holds only what every visitor may read.
  const put = async () => { setBusy(true); setFailed(''); const id = `yes-${p.id}`; try { await wall.put({ id, name: p.name, title: underName(p), quote: p.words, highlight: '', topics: [], rating: null, order: 0, hidden: false }); if (!(await act('proofShown', { ...key, review: id }))) await wall.hide(id); } catch { setFailed('That didn’t reach your website. Please try again.'); } setBusy(false); };
  const take = async () => { setBusy(true); setFailed(''); try { await wall.hide(p.shown!); await act('proofShown', { ...key }); } catch { setFailed('That didn’t reach your website. Please try again, or hide it under Testimonials.'); } setBusy(false); };
  const text = (k: 'name' | 'business' | 'picture' | 'got' | 'year', name: string, hint?: string) => <Box key={k} label={name} value={p[k] ?? ''} save={(v) => set({ [k]: v })} hint={hint} />;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-bold">{nameOf(lead)}</h1><p className="mt-1 text-muted-foreground">{story ? 'Client story' : 'Review'} from {lead.name}</p></div><Chip look={LOOK[s]}>{PROOF_STATES[s]}</Chip></div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section className="space-y-6 rounded-2xl border bg-card p-5 sm:p-7">
          {locked ? <>
            <blockquote className="border-l-[3px] border-[#C9A227] pl-5"><p className="font-display text-2xl leading-snug sm:text-3xl">“{p.words}”</p><footer className="mt-4 text-sm"><span className="font-semibold">{p.name}</span><span className="block text-muted-foreground">{underName(p)}</span></footer></blockquote>
            <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">{([['Where it may be shown', p.where.map((w) => PLACES[w].name).join(', ')], ['Picture', p.picture ?? 'No picture'], ['Extra they got from you', p.got ?? 'Nothing'], ...(p.asked ? [['You asked', dateText(p.asked)]] : []), ['What you promise', 'Taken down within a week, if they ask']] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
            {['asked', 'yes'].includes(s) && !p.shown && <Button size="sm" variant="outline" onClick={() => setChange(true)}>Change it, and ask again</Button>}
          </> : <>
            {change && <p className="rounded-lg border border-amber-500/60 p-4 text-sm">The first change you save here clears {p.yes ? 'their yes' : 'your question'}, because it was about exactly these words.</p>}
            {story && <div className="space-y-4"><H>The eight points</H>{pointsFor(lead.pathway).map((x) => <Box key={x.key} area={x.area} label={x.name} value={p.story?.[x.key] ?? ''} save={(v) => set({ story: { [x.key]: v } })} hint={x.hint} />)}</div>}
            <Box area label={story ? 'Two sentences from them, exactly as they wrote them' : 'Their exact words'} value={p.words} save={(v) => set({ words: v })} hint="Copy them from their message. Don’t improve them" />
            <div className="grid gap-3 sm:grid-cols-2">{text('name', 'Name, as they want it shown')}{text('business', 'Business, as they want it shown')}
              <label className="block text-sm font-medium">What they bought<Input key={p.bought ?? ''} list="bought" className="mt-1 font-normal" defaultValue={p.bought ?? ''} placeholder={things[0] ?? 'The Never-Closed Front Desk'} onBlur={(e) => { if (e.target.value !== (p.bought ?? '')) void set({ bought: e.target.value }); }} /><datalist id="bought">{things.map((t) => <option key={t} value={t} />)}</datalist></label>
              {text('year', 'The year')}{text('picture', 'Which picture, if any', 'The photo of their shop, from March')}{text('got', 'Anything they got beyond what they paid for', 'A second training session, free')}</div>
            <fieldset><legend className="text-sm font-medium">Where it may be shown</legend><div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm">{(Object.keys(PLACES) as Place[]).map((k) => <label key={k} className="flex items-center gap-2.5"><Checkbox checked={p.where.includes(k)} onCheckedChange={() => void flip(k)} />{PLACES[k].name}</label>)}</div></fieldset>
            <div className="flex flex-wrap gap-2">{change && <Button size="sm" variant="ghost" onClick={() => setChange(false)}>Leave it as it is</Button>}{s === 'draft' && <Button size="sm" variant="ghost" onClick={async () => { if (await act('proofDrop', key)) onGone(); }}>Throw this away</Button>}</div>
          </>}
          {story && <Button variant="outline" onClick={() => setSee(true)}>See the page</Button>}
        </section>

        <div className="space-y-6">
          {boxes && <section className="rounded-2xl border bg-card p-5 text-sm"><H>In their agreement</H><ul className="mt-3 space-y-1.5">{((boxes.free ? [['Name them', boxes.name], ['Share the results as numbers', true], ['A review on video', Boolean(boxes.video)]] : [['Name them', boxes.name], ['Show pictures', boxes.pictures], ['Share results', boxes.results]]) as [string, boolean][]).map(([name, on]) => <li key={name} className="flex justify-between gap-4"><span>{name}</span><span className="font-medium">{on ? 'Yes' : 'No'}</span></li>)}</ul><Note className="mt-3">{boxes.free ? 'This was a free audit, and everything you publish says so. They still see and approve the exact words first.' : 'An empty box means no. A new yes, for exactly this, counts over it.'}</Note></section>}
          <section className="space-y-4 rounded-2xl border bg-card p-5"><H>Their written yes</H>
            {s === 'yes' && <><p className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span><span className="font-medium">“{p.yes!.words}”</span><span className="block text-muted-foreground">{dateText(p.yes!.on)}. Kept in: {p.yes!.kept}</span></span></p>
              {!story && p.where.includes('site') && (p.shown ? <div className="rounded-xl bg-muted/60 p-4 text-sm"><p>It’s with the reviews on your website. Change its stars or gold words under Testimonials.</p><Button size="sm" variant="outline" className="mt-3" disabled={busy} onClick={() => void take()}>Take it off my website</Button></div>
                : <div className="space-y-3 rounded-xl bg-muted/60 p-4"><Button size="sm" disabled={busy} onClick={() => void put()}>{busy ? 'Putting it there…' : 'Put it on my website'}</Button></div>)}
              <Button size="sm" variant="ghost" onClick={() => void act('proofDown', { ...key, on: today() })}>They want it down</Button></>}
            {s === 'down' && <><p className="text-sm">They asked on {dateText(p.down!.on)}. Take it down everywhere you showed it: {p.where.map((w) => PLACES[w].name.toLowerCase()).join(', ')}.</p>{p.shown ? <Button size="sm" disabled={busy} onClick={() => void take()}>Take it off my website</Button> : <Button size="sm" onClick={() => void act('proofDown', { ...key, done: today() })}>It’s gone everywhere</Button>}</>}
            {s === 'gone' && <><p className="text-sm text-muted-foreground">Gone since {dateText(p.down!.done!)}. The record stays, so you know not to use it again.</p><MessageBox lead={card} message={downMessage(first)} act={act} /></>}
            {s === 'no' && <p className="text-sm text-muted-foreground">They said no on {dateText(p.no!)}. Thank them, and don’t ask again unless they bring it up.</p>}
            {['draft', 'asked'].includes(s) && <>
              {missing.length > 0 ? <p className="rounded-lg border border-amber-500/60 p-4 text-sm">Still to write: {missing.join(', ')}.</p> : <>
                <MessageBox lead={card} message={story ? storyMessage(first) : askWords(lead, p)} act={async (a, b) => { const got = await act(a, b); if (got && a === 'wrote' && s === 'draft') await act('proofAsked', { ...key, on: today() }); return got; }} />
                <form className="space-y-3 border-t pt-4" onSubmit={(e) => { e.preventDefault(); void act('proofYes', { ...key, ...yes }); }}><p className="text-sm font-medium">They answered</p>
                  <div className="grid gap-3 sm:grid-cols-[9.75rem_1fr]"><label className="block text-sm">On<Input type="date" max={today()} className="mt-1" value={yes.on} onChange={(e) => setYes({ ...yes, on: e.target.value })} /></label><label className="block text-sm">Where their yes is kept<Input className="mt-1" value={yes.kept} onChange={(e) => setYes({ ...yes, kept: e.target.value })} placeholder="Their email of that day" /></label></div>
                  <label className="block text-sm">What they wrote, word for word<Input className="mt-1" value={yes.words} onChange={(e) => setYes({ ...yes, words: e.target.value })} placeholder="Yes, you may show this" /></label>
                  <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={!yes.words.trim() || !yes.kept.trim()}>Record their yes</Button><Button type="button" size="sm" variant="ghost" onClick={() => void act('proofNo', { ...key, on: yes.on })}>They said no</Button></div></form></>}</>}
            {failed && <p role="alert" className="text-sm font-medium text-red-600">{failed}</p>}
          </section>
        </div>
      </div>
      {see && <PaperOver title="Client story" no={boughtText(p) || 'To write'} to={p.business || p.name || nameOf(lead)} person={p.name} side={{ name: 'What they bought', text: boughtText(p) || 'To write' }} blocks={storyBlocks(p)} onClose={close} />}
    </div>
  );
}

// ---------- who sent whom ----------

function Referrals({ leads, cards, act }: { leads: Lead[]; cards: Card[]; act: Act }) {
  const sent = sentOf(leads), unknown = unknownSender(leads), [open, setOpen] = useState(() => sent.find((s) => !s.by.thanked)?.lead.id ?? ''), [ask, setAsk] = useState('');
  const by = [...sent.reduce((m, s) => m.set(s.by.name, [...(m.get(s.by.name) ?? []), s]), new Map<string, typeof sent>())].sort((a, b) => b[1].length - a[1].length), clients = leads.filter((l) => boughtList(l).length && l.stage !== 'stop'), to = cards.find((c) => c.id === ask);
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-8">
        <Panel><CardContent className="p-0">{sent.length ? <ul className="divide-y">{sent.map((s) => { const on = open === s.lead.id; return (
          <li key={s.lead.id} className="px-4 sm:px-6"><button aria-expanded={on} className="grid w-full gap-2 py-5 text-left sm:grid-cols-[1fr_auto] sm:items-center" onClick={() => setOpen(on ? '' : s.lead.id)}><span className="min-w-0"><span className="block text-lg font-semibold">{s.by.name} <span className="font-normal text-[#A07F14] dark:text-[#C9A227]" aria-label="sent">→</span> {nameOf(s.lead)}</span><span className="block text-sm text-muted-foreground">{s.lead.name}, {dateText(lagosDay(Date.parse(s.lead.createdAt)))}{s.bought ? '. Bought something' : ''}</span></span><Chip look={s.by.thanked ? 'good' : 'wait'}>{s.by.thanked ? 'Thanked' : 'Say thank you'}</Chip></button>
            {on && <div className="pb-6"><SentByForm card={cards.find((c) => c.id === s.lead.id)!} others={cards} act={act} /></div>}</li>); })}</ul> : <None>Nobody is written down yet. When someone tells you who sent them, add it on their lead card or here.</None>}</CardContent></Panel>
        {unknown.length > 0 && <section><H>Who sent these people?</H><Note className="mt-1">They came through a referral, and no name is written down.</Note><ul className="mt-4 space-y-4">{unknown.map((l) => <li key={l.id} className="rounded-2xl border bg-card p-5"><p className="mb-4 font-semibold">{nameOf(l)}{nameOf(l) !== l.name && <span className="font-normal text-muted-foreground">, {l.name}</span>}</p><SentByForm card={cards.find((c) => c.id === l.id)!} others={cards} act={act} /></li>)}</ul></section>}
      </div>
      <div className="space-y-8">
        <section><H>Who sends people</H>{by.length ? <ul className="mt-3 divide-y border-y text-sm">{by.map(([name, list]) => <li key={name} className="flex justify-between gap-4 py-3"><span className="font-medium">{name}</span><span className="text-right text-muted-foreground">{list.length} sent, {list.filter((x) => x.bought).length} bought</span></li>)}</ul> : <Note className="mt-2">Nobody yet.</Note>}
          <Note className="mt-3">Thank them yourself, whether or not their friend buys. There’s no fee and no discount, and a new client pays the same price. Paid partners stay off, as you chose.</Note></section>
        <section><H>Ask for an introduction</H><Note className="mt-1">Once, after a good day 30. Never in the same message as a review.</Note><Pick label="Which client" className="mt-3" value={ask} onChange={setAsk} options={[['', 'Choose a client'], ...clients.map((l): [string, string] => [l.id, nameOf(l)])]} />{to && <div className="mt-4"><MessageBox key={ask} lead={to} message={introMessage(firstOf(to.name), to.pathway)} act={act} /></div>}</section>
      </div>
    </div>
  );
}
