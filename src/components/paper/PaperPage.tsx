'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Check, Download, Loader2, PenLine, Smartphone, Upload } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandMark';
import { PLAIN, label, quiet } from '@/components/invoice/InvoiceSheet';
import { AGREE, AGREE_FREE, YES_WORDS, type Block } from '@/content/papers';
import { dateText } from '@/lib/leads/deal';
import { COMPANY } from '@/lib/leads/invoice';
import type { PaperView } from '@/lib/leads/papers';
import type { Signature } from '@/lib/leads/types';
import { lagosDay } from '@/lib/leads/score';
import { cn } from '@/lib/utils';
import { SendScan, type SendStep } from './SendScan';
import { PaperSheet, TickBox, type Shown, type Ticks } from './PaperSheet';

const solid = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#0E7C66] px-7 text-[15px] font-semibold text-[#FAF8F3] transition-colors hover:bg-[#0b6553] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C66] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45';
const input = 'mt-2 block h-12 w-full rounded-xl border border-[#B9C0C8] bg-white px-4 text-base text-[#0F1B2D] focus:border-[#0E7C66] focus:outline-none focus:ring-2 focus:ring-[#0E7C66]/30';
/** Sends one press to the website, or to the practice copy. It answers with the page as it is now. */
export type AskPaper = (b: Record<string, unknown>) => Promise<{ view?: PaperView; sent?: string; set?: string }>;

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section id="answer" className="mx-auto mt-7 max-w-[820px] scroll-mt-6 bg-white px-6 py-8 text-[#0F1B2D] shadow-[0_30px_80px_-40px_rgba(15,27,45,0.55)] sm:rounded-2xl sm:px-12 sm:py-10"><h2 className="font-display text-[34px] font-semibold leading-tight">{title}</h2>{children}</section>
);
const Problem = ({ text }: { text: string }) => <p role="alert" className={cn('mt-4 rounded-xl bg-[#F8E6E3] px-4 py-3 text-[15px] text-[#8A2A1C]', !text && 'hidden')}>{text}</p>;

/** Where they are: the proposal, the agreement, the first invoice. */
function Way({ view }: { view: Shown }) {
  const steps = view.free ? ['Agreement', 'Your audit'] : view.kind === 'quotation' ? ['Quotation', 'Your invoice'] : ['Proposal', 'Agreement', 'First invoice'];
  const at = view.free ? (view.state === 'signed' ? 1 : 0) : view.kind === 'agreement' ? (view.state === 'signed' ? 2 : 1) : view.state === 'agreed' ? 1 : 0;
  return <ol className="mx-auto mb-6 flex max-w-[820px] flex-wrap items-center gap-x-2 gap-y-2 px-6 pt-6 text-[13px] sm:gap-x-3 sm:text-sm sm:px-0 sm:pt-0">{steps.map((s, i) => <li key={s} aria-current={i === at ? 'step' : undefined} className={cn('flex items-center gap-2', i > at ? 'text-[#5B6B7C]' : 'font-semibold text-[#0F1B2D]')}>{i > 0 && <span aria-hidden className="mr-1 h-px w-2 bg-[#0F1B2D]/25 sm:w-10" />}<span className={cn('flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums', i < at ? 'bg-[#0E7C66] text-white' : i === at ? 'bg-[#0F1B2D] text-[#FAF8F3]' : 'border border-[#0F1B2D]/30')}>{i < at ? <Check className="h-3.5 w-3.5" aria-label="Done" /> : i + 1}</span>{s}</li>)}</ol>;
}

type Press = (b: Record<string, unknown>) => Promise<string>;
/** What a yes means, in a few plain lines, right beside the button. */
const Means = ({ title, note }: { title: string; note?: string[] }) => note?.length ? (
  <div className="mt-6 rounded-2xl border-l-[3px] border-[#C9A227] bg-[#FBF3D9] p-5"><p className="font-semibold">{title}</p><ul className="mt-2 space-y-1.5 leading-relaxed text-[#33424F]">{note.map((l) => <li key={l}>{l}</li>)}</ul></div>
) : null;

const Step = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => <li className="grid grid-cols-[2.5rem_1fr] pb-7 last:pb-0"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F1B2D] text-sm font-semibold tabular-nums text-[#FAF8F3]">{n}</span><div><p className="font-semibold leading-7">{title}</p>{children}</div></li>;
/** Signing by hand: they choose it, print the copy, sign it and send it back. Ismail checks it before anything counts. */
function OnPaper({ view, press, step, copy, onOnline }: { view: Shown; press: Press; step: SendStep; copy?: string; onOnline: () => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const quote = view.kind === 'quotation', what = quote ? 'quotation' : 'agreement';
  const choose = async () => { setBusy(true); setProblem(await press({ do: 'pen' })); setBusy(false); };
  const online = <button type="button" className="mt-6 block font-semibold text-[#0E7C66] underline underline-offset-4" onClick={onOnline}>{quote ? 'Say yes online instead' : 'Sign online instead'}</button>;
  if (view.pen?.sent) return (
    <div className="mt-6"><p className="flex items-start gap-3 rounded-2xl bg-[#E8F3EF] p-5 leading-relaxed"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0E7C66]" aria-hidden /><span><span className="font-semibold">We have your signed copy, sent on {dateText(lagosDay(view.pen.sent))}.</span> Ismail checks it, and then {quote ? 'your invoice comes by email' : view.free ? 'you get a copy by email' : 'you get a copy and your first invoice by email'}. There’s nothing more to do now.</span></p>
      <Problem text={problem} />
      <div className="mt-5"><SendScan step={step} className={quiet} onProblem={setProblem}>Send a better copy</SendScan></div></div>
  );
  if (!view.pen) return (
    <div className="mt-6"><p className="leading-relaxed">You print the {what}, sign it by hand and send it back. It has the same words and counts the same.</p>
      <Means title="What your signature means" note={view.note} />
      <Problem text={problem} />
      <button type="button" className={cn(solid, 'mt-6 w-full sm:w-auto')} disabled={busy} onClick={() => void choose()}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Send me the paper copy</button>
      <p className="mt-3 text-sm text-[#5B6B7C]">It goes to {view.to.email} as a PDF, and you can open it here too.</p>{online}</div>
  );
  return (
    <div className="mt-6">
      <ol>
        <Step n={1} title="Print the paper copy"><p className="mt-1 leading-relaxed text-[#4C5A6A]">We’ve emailed it to {view.to.email}.</p>{copy && <a className={cn(quiet, 'mt-3')} href={copy}><Download className="mr-2 h-4 w-4" aria-hidden />Open the paper copy</a>}</Step>
        <Step n={2} title="Read it, then sign it by hand"><p className="mt-1 leading-relaxed text-[#4C5A6A]">{quote ? 'Sign, and write your name and the date.' : 'Tick the boxes you choose, sign, and write the date.'} Please don’t change any words. If something’s wrong, tell Ismail and he’ll send a new one.</p></Step>
        <Step n={3} title="Send every page back"><p className="mt-1 leading-relaxed text-[#4C5A6A]">Add a scan or clear photos here. You can also reply to our email with them, or give us the paper itself.</p>
          <div className="mt-3"><SendScan step={step} className={solid} onProblem={setProblem}><Upload className="h-4 w-4" aria-hidden />Add your signed copy</SendScan></div>
          <p className="mt-2 text-sm text-[#5B6B7C]">One PDF or several photos, up to 12 MB.</p><Problem text={problem} /></Step>
      </ol>
      <Means title="What your signature means" note={view.note} />{online}
    </div>
  );
}

function SayYes({ view, press, onPaper }: { view: Shown; press: Press; onPaper: () => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const quote = view.kind === 'quotation';
  const go = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setProblem(await press({ do: 'yes', name, hash: view.hash })); setBusy(false); };
  return (
    <Panel title="Would you like to go ahead?">
      <p className="mt-3 leading-relaxed text-[#33424F]">{quote ? 'Your invoice with the bank details then comes to you by email.' : 'Your agreement opens next, to read and sign.'}</p>
      <form className="mt-6 max-w-md" onSubmit={go}>
        <label className="font-medium">Your full name<input className={input} value={name} autoComplete="name" maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
        <Means title="What your yes means" note={view.note} />
        <p className="mt-5 leading-relaxed">{YES_WORDS[quote ? 'quotation' : 'proposal']}</p>
        <Problem text={problem} />
        <button className={cn(solid, 'mt-5 w-full sm:w-auto')} disabled={busy || name.trim().length < 3}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}Yes, go ahead</button>
      </form>
      {quote ? <button type="button" className="mt-5 font-semibold text-[#0E7C66] underline underline-offset-4" onClick={onPaper}>I’d rather sign on paper</button> : <p className="mt-5 text-sm text-[#5B6B7C]">You can sign the agreement online or on paper. You choose on the next page.</p>}
      <p className="mt-5 text-[13px] leading-relaxed text-[#5B6B7C]">We keep your name, the time, your internet address and your browser with this answer.</p>
    </Panel>
  );
}

/** Online or on paper. Both are always there, and neither one is the "right" one. */
function Ways({ paper, onPaper }: { paper: boolean; onPaper: (on: boolean) => void }) {
  const card = (on: boolean, icon: ReactNode, title: string, words: string, pick: () => void) => (
    <label className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0E7C66] has-[:focus-visible]:ring-offset-2', on ? 'border-[#0E7C66] bg-[#F2F8F5]' : 'border-[#E4DFD2] hover:border-[#8A97A8]')}>
      <input type="radio" name="way" className="sr-only" checked={on} onChange={pick} /><span className={cn('mt-0.5', on ? 'text-[#0E7C66]' : 'text-[#5B6B7C]')}>{icon}</span><span><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-sm leading-relaxed text-[#4C5A6A]">{words}</span></span>
    </label>
  );
  return <fieldset className="mt-6"><legend className="font-medium">How would you like to sign?</legend><div className="mt-2 grid gap-3 sm:grid-cols-2">{card(!paper, <Smartphone className="h-5 w-5" aria-hidden />, 'Online', 'Type your name and a code from your email.', () => onPaper(false))}{card(paper, <PenLine className="h-5 w-5" aria-hidden />, 'On paper', 'Print it, sign by hand and send it back.', () => onPaper(true))}</div></fieldset>;
}

function SignIt({ view, ticks, onTick, press }: { view: Shown; ticks: Ticks; onTick: (key: string, on: boolean) => void; press: Press }) {
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const items = view.blocks.flatMap((b: Block) => (b.t === 'ticks' ? b.items : []));
  const ask = async () => { setBusy('code'); const no = await press({ do: 'code' }); setProblem(no); if (!no) { setSent(true); setCode(''); setTimeout(() => box.current?.focus(), 60); } setBusy(''); };
  const sign = async (e: FormEvent) => { e.preventDefault(); if (!sent) return ask(); setBusy('sign'); setProblem(await press({ do: 'sign', name, code, agree, ticks, hash: view.hash })); setBusy(''); };
  const ready = name.trim().length > 2 && agree;
  return (
    <>
      <div className="mt-6 rounded-2xl border border-[#E4DFD2] p-5"><p className={label}>Your choices</p><p className="mt-1 text-sm text-[#5B6B7C]">Each one is up to you. An empty box means no.</p><div className="mt-2">{items.map((x) => <TickBox key={x.key} on={Boolean(ticks[x.key])} onChange={(on) => onTick(x.key, on)}>{x.text}</TickBox>)}</div></div>
      <form className="mt-6" onSubmit={sign}>
        <label className="font-medium">Type your full name<input className={cn(input, 'max-w-md')} value={name} autoComplete="name" maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
        <div aria-hidden className="mt-4 flex h-20 max-w-md items-end border-b border-[#0F1B2D] pb-2 font-display text-[44px] font-medium italic leading-none text-[#0E7C66]"><span className="truncate pr-2">{name}</span></div>
        <div className="mt-4"><TickBox on={agree} onChange={setAgree}>{view.free ? AGREE_FREE : AGREE}</TickBox></div>
        {sent && <div className="mt-5 rounded-2xl bg-[#FAF8F3] p-5"><label className="font-medium">The 6-digit code we emailed to {view.to.email}<input ref={box} className={cn(input, 'max-w-[13rem] text-center text-2xl tracking-[0.35em] tabular-nums')} value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></label>
          <p className="mt-3 text-sm text-[#4C5A6A]">It works for 15 minutes. Look in your spam folder too. <button type="button" className="font-semibold text-[#0E7C66] underline underline-offset-4" disabled={Boolean(busy)} onClick={() => void ask()}>Send a new code</button></p></div>}
        <Problem text={problem} />
        <button className={cn(solid, 'mt-6 w-full sm:w-auto')} disabled={Boolean(busy) || !ready || (sent && code.length !== 6)}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{sent ? 'Sign the agreement' : 'Email me a code'}</button>
        {!sent && <p className="mt-3 text-sm text-[#5B6B7C]">The code goes to {view.to.email}, so we both know it’s you.</p>}
      </form>
      <p className="mt-6 border-t border-[#E4DFD2] pt-4 text-[13px] leading-relaxed text-[#5B6B7C]">We keep your name, the time, your email address, your internet address and your browser with your signature, so either of us can show who signed. They’re on the last page of the signed copy, and both of us get one.</p>
    </>
  );
}
/** Everything a client can answer with, in one place. */
function Answer({ view, ticks, onTick, press, step, copy }: { view: Shown; ticks: Ticks; onTick: (key: string, on: boolean) => void; press: Press; step: SendStep; copy?: string }) {
  const [paper, setPaper] = useState(Boolean(view.pen));
  const by = <OnPaper view={view} press={press} step={step} copy={copy} onOnline={() => setPaper(false)} />;
  if (view.kind !== 'agreement') return paper ? <Panel title="Sign it on paper">{by}</Panel> : <SayYes view={view} press={press} onPaper={() => setPaper(true)} />;
  return (
    <Panel title="Sign the agreement">
      <p className="mt-3 leading-relaxed text-[#33424F]">For {view.to.legal}, by {view.to.name}, {view.to.role}. Ismail has signed already.</p>
      {!view.pen?.sent && <Ways paper={paper} onPaper={setPaper} />}
      {paper || view.pen?.sent ? by : <SignIt view={view} ticks={ticks} onTick={onTick} press={press} />}
    </Panel>
  );
}

/** What happens now, once they've answered. */
function Next({ view, sample, onOpen }: { view: Shown; sample?: boolean; onOpen?: () => void }) {
  const signed = view.state === 'signed', quote = view.kind === 'quotation';
  if (view.state !== 'agreed' && !signed) return null;
  return (
    <Panel title={signed ? 'Signed. Thank you' : quote ? 'Thank you' : 'Thank you. Now your agreement'}>
      <p className="mt-3 leading-relaxed text-[#33424F]">{signed && view.free ? `Your signed copy is on its way to ${view.to.email} as a PDF. There’s no invoice, because this audit is free. Ismail writes to you next, to choose the time of our first working call.` : signed && view.theirs?.pen ? `We have the agreement you signed by hand. Your copy is on its way to ${view.to.email}, and your first invoice comes in its own email. We start once the first payment and the things in the proposal have arrived.` : signed ? `Your signed copy is on its way to ${view.to.email} as a PDF, and your first invoice comes in its own email. We start once the first payment and the things in the proposal have arrived.` : quote ? `Your invoice with the bank details is on its way to ${view.to.email}.` : `It’s on its way to ${view.to.email}, and you can also open it here. Ismail has signed it, so it only needs you.`}</p>
      <div className="mt-6 flex flex-wrap gap-3 empty:hidden">
        {onOpen ? <button className={solid} onClick={onOpen}>Read and sign the agreement<ArrowRight className="h-4 w-4" aria-hidden /></button> : view.next?.agreement && <a className={solid} href={view.next.agreement}>Read and sign the agreement<ArrowRight className="h-4 w-4" aria-hidden /></a>}
        {view.next?.invoice && <a className={solid} href={view.next.invoice}>Open your {quote ? '' : 'first '}invoice<ArrowRight className="h-4 w-4" aria-hidden /></a>}
      </div>
      {sample && signed && <p className="mt-5 text-sm text-[#5B6B7C]">This was a sample, so nothing was signed, saved or sent. For a real client, the signed copy{view.free ? '' : ' and the first invoice'} would go now.</p>}
    </Panel>
  );
}

const real = (card: string, key: string): AskPaper => async (b) => {
  const r = await fetch('/api/paper', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...b, card, key }) });
  const got = await r.json().catch(() => null);
  if (!r.ok) throw new Error(got?.problem ?? 'Something went wrong, so nothing was saved. Please try again, or message Ismail.');
  return got;
};
/** The steps of sending a signed copy, as this page asks for them. */
const STEP = { start: 'scan', piece: 'piece', done: 'scanned' } as const;
/** The sample and the practice page: the same screens and the same checks, with nothing behind them. */
export function pretend(view: Shown): AskPaper {
  const now = () => new Date().toISOString();
  return async (b) => {
    await new Promise((r) => setTimeout(r, 500));
    if (b.do === 'code') return { sent: view.to.email };
    if (b.do === 'pen') return { view: { ...view, pen: { at: now() } } };
    if (b.do === 'scan') return { set: 'sample' };
    if (b.do === 'scanned') return { view: { ...view, pen: { at: now(), sent: now() } } };
    if (b.do === 'yes') return { view: { ...view, state: 'agreed', yes: { name: String(b.name), at: now() }, next: {} } };
    if (b.do === 'sign') {
      if (String(b.name).trim().toLowerCase() !== view.to.name.toLowerCase()) throw new Error(`This agreement is for ${view.to.name} to sign. If someone else should sign it, message Ismail and he’ll change it.`);
      return { view: { ...view, state: 'signed', theirs: { name: view.to.name, role: view.to.role, email: view.to.email, at: now(), how: '', words: view.free ? AGREE_FREE : AGREE, hash: view.hash } as Signature, ticks: b.ticks as Ticks, next: {} } };
    }
    return {};
  };
}

/** The whole page at a client's private link. "sample": the agreement that follows, when this is Ismail's own sample. */
export function PaperPage({ view: first, sample, card, paper, practice }: { view: PaperView; sample?: PaperView; card: string; paper: string; practice?: boolean }) {
  const [view, setView] = useState(first);
  const [ticks, setTicks] = useState<Ticks>({});
  const tried = Boolean(sample) || Boolean(practice);
  const doc = 'blocks' in view ? view : undefined;
  const seen = useRef(false);
  const [there, setThere] = useState(false);
  // The bar at the bottom leads to the answer, and steps aside once they're there.
  useEffect(() => { const at = document.getElementById('answer'); if (!at) return; const watch = new IntersectionObserver(([e]) => setThere(e.isIntersecting), { rootMargin: '0px 0px -25% 0px' }); watch.observe(at); return () => watch.disconnect(); }, [view]);
  useEffect(() => { if (!doc || tried || seen.current || doc.state !== 'open') return; seen.current = true; void real(card, paper)({ do: 'seen' }).catch(() => undefined); }, [card, doc, paper, tried]);
  if (!doc) { const state = view.state as 'gone' | 'error'; return (
    <main className="min-h-screen bg-[#EFE9DB]"><div className="mx-auto max-w-xl px-6 py-20 text-[#0F1B2D]"><BrandLogo className="mb-12 h-12 w-auto text-[#0F1B2D]" arrowClassName="fill-[#0E7C66]" title="Scale with Olaiya" /><h1 className="font-display text-4xl font-semibold">{PLAIN[state][0]}</h1><p className="mb-8 mt-4 text-[#4C5A6A]">{PLAIN[state][1]}</p><a className={quiet} href={COMPANY.whatsapp}>Message Ismail on WhatsApp</a></div></main>
  ); }
  const ask = tried ? pretend(doc) : real(card, paper);
  const press = async (b: Record<string, unknown>) => { try { const got = await ask(b); if (got.view) { setView(got.view); setTimeout(() => document.getElementById('answer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); } return ''; } catch (e) { return e instanceof Error ? e.message : 'Something went wrong. Please try again.'; } };
  const onTick = (key: string, on: boolean) => setTicks((t) => ({ ...t, [key]: on }));
  const step: SendStep = async (s, b) => { const got = await ask({ ...b, do: STEP[s] }); if (got.view) setView(got.view); return got; };
  const copy = practice ? undefined : `/papers/${card}/${paper}/pdf?copy=paper`;
  const open = doc.state === 'open', agreement = doc.kind === 'agreement';
  return (
    <main className="min-h-screen bg-[#EFE9DB] pb-28 sm:px-6 sm:pt-10">
      {tried && <p className="mx-auto mb-6 max-w-[820px] bg-[#FBF3D9] px-6 py-3 text-sm text-[#6B5207] sm:rounded-xl">A sample with a made-up client. Try everything: nothing here is saved, sent or signed{agreement && open ? ', and any 6 digits work as the code' : ''}.</p>}
      <Way view={doc} />
      <PaperSheet key={doc.no} view={doc} ticks={ticks} onTick={onTick} />
      {open && <Answer key={doc.no} view={doc} ticks={ticks} onTick={onTick} press={press} step={step} copy={copy} />}
      <Next view={doc} sample={tried} onOpen={sample && doc.state === 'agreed' ? () => { setView(sample); window.scrollTo({ top: 0 }); } : undefined} />
      <nav aria-label="This paper" className="mx-auto mt-7 flex max-w-[820px] flex-wrap items-center gap-3 px-6 sm:px-0">
        {!tried && doc.state !== 'stopped' && doc.state !== 'replaced' && <a className={quiet} href={`/papers/${card}/${paper}/pdf`}><Download className="mr-2 h-4 w-4" aria-hidden />{doc.state === 'signed' ? 'Download the signed copy' : 'Save as PDF'}</a>}
        {doc.next?.replaced && <a className={quiet} href={doc.next.replaced}>Open the new one</a>}
        <a className={quiet} href={COMPANY.whatsapp}>Ask Ismail on WhatsApp</a>
      </nav>
      {open && !there && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C9A227]/50 bg-[#0F1B2D] px-4 py-3 text-[#FAF8F3]"><div className="mx-auto flex max-w-[820px] items-center justify-between gap-4"><p className="min-w-0 text-sm"><span className="hidden sm:inline">{agreement ? 'Please read it all before you sign. ' : ''}</span>{agreement ? `Sign by ${dateText(doc.until!)}` : `Price holds until ${dateText(doc.until!)}`}</p><a href="#answer" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#C9A227] px-5 text-sm font-semibold text-[#0F1B2D] hover:bg-[#d9b43a]">{agreement ? 'Go to signing' : 'Go to your answer'}<ArrowDown className="h-4 w-4" aria-hidden /></a></div></div>}
    </main>
  );
}
