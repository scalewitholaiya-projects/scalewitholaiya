'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Copy, Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { COLOURS, POINTS_NOTICE, SAVE_NOTICE, STEPS, WHY_NOTICE, asked, briefText, cleanBrand, filled, unmet, worded, words, type Answer, type BrandAnswers } from '@/content/brand-brief';
import { BOOKING_LINK } from '@/content/booking';
import { joined } from '@/lib/brand/parts';
import { foundPlace } from '@/lib/found';
import { cn } from '@/lib/utils';
import { WHATSAPP_ASK } from '../../../tools/free-tools/src/questions/data.v1';
import { BrandSheet } from './BrandSheet';
import { Field, Wrong, box } from './Field';

const KEEP = 'olaiya-brand-brief';
/** On a practice copy of the site nothing is saved, so the practice lead desk reads the answers from here. */
export const PRACTICE = 'olaiya-brand-practice';
const REVIEW = STEPS.length;
const DONE = REVIEW + 1;

interface Who { name: string; email: string; phone: string; whatsapp: boolean; fax: string }
interface Kept { who: Who; answers: BrandAnswers; step: number; furthest: number; ref?: { id: string; key: string }; sent?: boolean; steps?: number }
const EMPTY: Kept = { who: { name: '', email: '', phone: '', whatsapp: false, fax: '' }, answers: {}, step: 0, furthest: 0, steps: STEPS.length };
/** The form had six steps, then nine, and has seven since 1 January 2027. Someone who was halfway finds every answer in the joined boxes.
    From the first form they start at the top, where there is one new question. */
const SIX = [0, 1, 4, 4, 5, 6], NINE = [0, 1, 2, 3, 3, 4, 4, 5, 6];
const upToDate = (old: Partial<Kept>): Partial<Kept> => {
  if (old.steps === STEPS.length) return old;
  const map = old.steps === 9 ? NINE : SIX, on = (n: unknown) => { const v = Number(n) || 0; return v < map.length ? map[v] : REVIEW + v - map.length; };
  return { ...old, steps: STEPS.length, answers: joined(old.answers ?? {}, (v) => COLOURS.find((c) => c.value === v)?.label ?? v), step: on(old.step) < REVIEW && map === SIX ? 0 : on(old.step), furthest: on(old.furthest) };
};

const goodEmail = (v: string) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(v.trim());
const goodPhone = (v: string) => /^\+?\d{7,15}$/.test(v.replace(/[\s().-]/g, ''));

export function BriefForm() {
  const [kept, setKept] = useState<Kept>(EMPTY);
  const [ready, setReady] = useState(false);
  const [wrong, setWrong] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<'' | 'later' | 'full'>('');
  const [copied, setCopied] = useState(false);
  const [practice, setPractice] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const { who, answers, step } = kept;
  /** They have seen the last look, and came back to change something. */
  const changing = kept.furthest >= REVIEW;

  // Pick up where they stopped, on this phone or computer.
  useEffect(() => {
    try {
      const found = JSON.parse(localStorage.getItem(KEEP) ?? 'null');
      const old = found && upToDate(found);
      if (old?.who && old.answers) setKept({ ...EMPTY, ...old, who: { ...EMPTY.who, ...old.who }, step: Math.min(Number(old.step) || 0, DONE), furthest: Math.min(Number(old.furthest) || 0, REVIEW) });
    } catch { /* private browsing, or old data that can't be read */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEEP, JSON.stringify(kept)); } catch { /* storage is off or full */ } }, [kept, ready]);
  // After a move, start at the top of the new step, for eyes and screen readers.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus({ preventScroll: true });
    document.getElementById('questions')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [step]);

  const go = useCallback((to: number) => { moved.current = true; setWrong({}); setFailed(''); setKept((k) => ({ ...k, step: to, furthest: Math.max(k.furthest, Math.min(to, REVIEW)) })); }, []);
  const setWho = (change: Partial<Who>) => { setKept((k) => ({ ...k, who: { ...k.who, ...change } })); setWrong((w) => Object.fromEntries(Object.entries(w).filter(([id]) => !(id in change)))); };
  const answer = (id: string, v: Answer | undefined) => {
    setKept((k) => { const next = { ...k.answers }; if (v === undefined) delete next[id]; else next[id] = v; return { ...k, answers: next }; });
    setWrong(({ [id]: _, ...rest }) => rest);
  };

  const check = (n: number): Record<string, string> => {
    const found: Record<string, string> = {};
    if (n === 0) {
      if (!who.name.trim()) found.name = 'Please type your name.';
      if (!goodEmail(who.email)) found.email = 'Please check your email address.';
      if (who.phone.trim() && !goodPhone(who.phone)) found.phone = 'Please check this number, or leave it empty.';
    }
    for (const q of unmet(STEPS[n], answers)) found[q.id] = q.need!;
    return found;
  };
  const show = (found: Record<string, string>) => { setWrong(found); const first = Object.keys(found)[0]; requestAnimationFrame(() => { const el = document.getElementById(`q-${first}`); el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'center' }); }); };

  const save = async (done: boolean): Promise<'ok' | 'later' | 'full'> => {
    try {
      const response = await fetch('/api/brand', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...who, answers, done, ref: kept.ref, place: foundPlace() }), signal: AbortSignal.timeout(20_000) });
      const got = await response.json().catch(() => ({}));
      if (!got.ok) return got.why === 'full' ? 'full' : 'later';
      if (got.practice) { setPractice(true); try { localStorage.setItem(PRACTICE, JSON.stringify({ ...who, answers: cleanBrand(answers), done })); } catch { /* storage is off */ } }
      setKept((k) => ({ ...k, ref: got.ref, ...(done && { sent: true }) }));
      return 'ok';
    } catch { return 'later'; }
  };

  const next = async () => {
    const found = check(step);
    if (Object.keys(found).length) return show(found);
    setBusy(true);
    await save(false);
    setBusy(false);
    // Their answers are safe on this device, so a bad connection never blocks the next step. Only the last send must work.
    // Someone who came back to change one thing goes straight back to the last look.
    go(changing ? REVIEW : step + 1);
  };
  const send = async () => {
    // Someone can go back and empty an answer, so every step is checked once more.
    const bad = STEPS.findIndex((_, n) => Object.keys(check(n)).length);
    if (bad >= 0) { const found = check(bad); go(bad); setTimeout(() => show(found), 60); return; }
    setBusy(true);
    const result = await save(true);
    setBusy(false);
    if (result === 'ok') go(DONE); else setFailed(result);
  };
  const clear = () => { try { localStorage.removeItem(KEEP); } catch { /* storage is off */ } moved.current = true; setKept({ ...EMPTY }); setWrong({}); setFailed(''); };
  const text = useMemo(() => briefText(cleanBrand(answers), { name: who.name, email: who.email, phone: who.phone }), [answers, who]);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt('Copy your answers:', text); } };
  const whatsApp = `https://wa.me/2348100985574?text=${encodeURIComponent(`Hello, I filled in Build My Brand for ${String(answers.brand ?? 'my brand').slice(0, 80)}. I’ll paste my answers here.`)}`;
  const CopyAnswers = ({ variant = 'outline' as const }) => <Button type="button" variant={variant} size="lg" onClick={() => void copy()}>{copied ? <Check /> : <Copy />}{copied ? 'Copied' : 'Copy my answers'}</Button>;

  const current = STEPS[step];
  const title = 'text-3xl font-semibold leading-tight focus:outline-none sm:text-4xl';

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-14">
      <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-9" aria-busy={busy}>
        {step < DONE && (
          <nav aria-label="Steps" className="mb-8">
            <p className="text-sm text-muted-foreground">{step < REVIEW ? <>Step {step + 1} of {STEPS.length}<span className="xl:hidden">: {STEPS[step].name}</span></> : 'Last look'}</p>
            <ol className="mt-3 flex gap-1.5">
              {STEPS.map((s, i) => (
                <li key={s.id} className="flex-1">
                  <button type="button" onClick={() => go(i)} disabled={i > kept.furthest || busy} aria-current={i === step ? 'step' : undefined} className="group block w-full rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default">
                    <span className={cn('block h-1.5 rounded-full transition-colors', i < step ? 'bg-primary' : i === step ? 'bg-primary/60' : 'bg-muted', i <= kept.furthest && 'group-hover:bg-primary')} />
                    <span className={cn('mt-2 hidden text-xs xl:block', i === step ? 'font-semibold' : 'text-muted-foreground')}>{s.name}</span>
                    <span className="sr-only xl:hidden">{s.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {current && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) void next(); }}>
            <h2 ref={heading} tabIndex={-1} className={title}>{current.title}</h2>
            <p className="mt-2 text-muted-foreground">{current.intro}</p>

            {step === 0 && (
              <div className="mt-6 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm leading-relaxed">
                <p><strong>{POINTS_NOTICE.title}</strong> {POINTS_NOTICE.text}</p>
                <p className="mt-2">{WHY_NOTICE}</p>
                <p className="mt-2">{SAVE_NOTICE} See our <Link href="/privacy-policy" target="_blank" className="font-medium underline underline-offset-4">Privacy Policy</Link>.</p>
              </div>
            )}

            <div className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2">
              {step === 0 && <>
                <div>
                  <label htmlFor="q-name" className="block font-medium">Your name</label>
                  <input id="q-name" autoComplete="name" value={who.name} maxLength={80} required aria-invalid={Boolean(wrong.name)} aria-describedby={wrong.name && 'q-name-wrong'} onChange={(e) => setWho({ name: e.target.value })} className={cn(box, 'mt-2 h-12')} />
                  <Wrong id="q-name-wrong">{wrong.name}</Wrong>
                </div>
                <div>
                  <label htmlFor="q-email" className="block font-medium">Your email</label>
                  <input id="q-email" type="email" autoComplete="email" value={who.email} maxLength={254} required aria-invalid={Boolean(wrong.email)} aria-describedby={wrong.email && 'q-email-wrong'} onChange={(e) => setWho({ email: e.target.value })} className={cn(box, 'mt-2 h-12')} />
                  <Wrong id="q-email-wrong">{wrong.email}</Wrong>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="q-phone" className="block font-medium">Your WhatsApp number<span className="font-normal text-muted-foreground"> (optional)</span></label>
                  <input id="q-phone" type="tel" autoComplete="tel" value={who.phone} maxLength={24} aria-invalid={Boolean(wrong.phone)} aria-describedby={wrong.phone && 'q-phone-wrong'} onChange={(e) => setWho({ phone: e.target.value, ...(!e.target.value.trim() && { whatsapp: false }) })} className={cn(box, 'mt-2 h-12')} />
                  <Wrong id="q-phone-wrong">{wrong.phone}</Wrong>
                  {who.phone.trim() && <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm leading-relaxed"><input type="checkbox" checked={who.whatsapp} onChange={(e) => setWho({ whatsapp: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />{WHATSAPP_ASK}</label>}
                </div>
                <div className="absolute -left-[9999px]" aria-hidden="true"><label>Leave this empty<input name="leave-empty" tabIndex={-1} autoComplete="off" value={who.fax} onChange={(e) => setWho({ fax: e.target.value })} /></label></div>
              </>}
              {current.questions.filter((q) => asked(q, answers)).map((q) => <Field key={q.id} q={worded(q, answers)} value={answers[q.id]} problem={wrong[q.id]} onChange={(v) => answer(q.id, v)} />)}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-6">
              {step > 0 && !changing && <Button type="button" variant="outline" size="lg" onClick={() => go(step - 1)} disabled={busy}><ArrowLeft />Back</Button>}
              <Button type="submit" size="lg" disabled={busy || !ready} className="ml-auto">{busy ? <Loader2 className="animate-spin" /> : null}{changing ? 'Save and go back' : step === 0 ? 'Save my place' : 'Next'}{!busy && !changing && <ArrowRight />}</Button>
            </div>
          </form>
        )}

        {step === REVIEW && (
          <div>
            <h2 ref={heading} tabIndex={-1} className={title}>Check your answers</h2>
            <p className="mt-2 text-muted-foreground">Change anything you like, then send them to Ismail.</p>
            <div className="mt-8 space-y-8">
              {STEPS.map((s, i) => { const rows = s.questions.filter((q) => asked(q, answers) && filled(answers[q.id])); return (
                <div key={s.id}>
                  <div className="flex items-center justify-between gap-4 border-b border-border pb-2"><h3 className="text-xl font-semibold">{s.name}</h3><Button type="button" variant="ghost" size="sm" onClick={() => go(i)} aria-label={`Change your answers in ${s.name}`}><Pencil />Change</Button></div>
                  <dl className="mt-3 space-y-3 text-sm">
                    {i === 0 && <div><dt className="text-muted-foreground">You</dt><dd className="mt-0.5 break-words">{[who.name, who.email, who.phone].filter(Boolean).join(', ')}</dd></div>}
                    {rows.map((q) => <div key={q.id}><dt className="text-muted-foreground">{worded(q, answers).ask}</dt><dd className="mt-0.5 whitespace-pre-line break-words">{words(q, answers)}</dd></div>)}
                    {!rows.length && i > 0 && <p className="text-muted-foreground">Nothing here yet.</p>}
                  </dl>
                </div>
              ); })}
            </div>
            <BrandSheet answers={answers} className="mt-10 lg:hidden" />
            {failed && (
              <div role="alert" className="mt-8 rounded-xl border border-red-500/60 bg-red-500/10 p-5 text-sm leading-relaxed">
                <p className="font-semibold">{failed === 'full' ? 'This email address already has several brands with us.' : 'Your answers didn’t send.'}</p>
                <p className="mt-1">{failed === 'full' ? 'Please send this one to us on WhatsApp instead.' : 'They’re still saved on this device. Check your connection and press Send again, or send them on WhatsApp.'} Copy your answers first, then paste them into the chat.</p>
                <div className="mt-4 flex flex-wrap gap-3"><CopyAnswers /><Button asChild variant="outline" size="lg"><a href={whatsApp} target="_blank" rel="noopener noreferrer">Open WhatsApp</a></Button></div>
              </div>
            )}
            <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border pt-6">
              <Button type="button" variant="outline" size="lg" onClick={() => go(REVIEW - 1)} disabled={busy}><ArrowLeft />Back</Button>
              <Button type="button" size="lg" className="ml-auto" onClick={() => void send()} disabled={busy}>{busy && <Loader2 className="animate-spin" />}{kept.sent ? 'Send my changes' : 'Send my answers'}</Button>
            </div>
          </div>
        )}

        {step === DONE && (
          <div>
            <h2 ref={heading} tabIndex={-1} className={title}>Thank you, {who.name.trim().split(/\s+/)[0]}. We have your answers.</h2>
            <p className="mt-3 max-w-prose text-muted-foreground">Ismail reads them himself and writes to you at {who.email}. If you’d like to talk it through first, you can book a free 20-minute call.</p>
            {practice && <p className="mt-4 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">This is a practice copy of the site, so nothing was saved or sent. <Link href="/practice/leads" className="font-semibold underline">See your answers on the practice lead page</Link></p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a free call</a></Button>
              <CopyAnswers />
              <Button type="button" variant="outline" size="lg" onClick={() => go(REVIEW)}>Change an answer</Button>
            </div>
            <BrandSheet answers={answers} className="mt-12 lg:hidden" />
          </div>
        )}

        {(kept.furthest > 0 || step === DONE) && <p className="mt-8 text-sm text-muted-foreground">Your answers stay on this device so you can come back to them. <button type="button" onClick={clear} className="font-medium text-foreground underline underline-offset-4">{step === DONE ? 'Clear them and start another brand' : 'Clear them from this device'}</button></p>}
      </div>

      <BrandSheet answers={answers} className="sticky top-28 hidden lg:block" />
    </div>
  );
}
