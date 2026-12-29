'use client';

import { useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { DOUBTS, RESEARCH_NOTE, RESEARCH_PROMPT, followUps, personal, type Message } from '@/content/lead-messages';
import { brandFollowUps } from '@/content/brand-messages';
import { missing } from '@/content/brand-brief';
import { whenText } from '@/lib/leads/card';
import { handoverNote } from '@/lib/leads/handover';
import { brandWaiting, score, service, track } from '@/lib/leads/score';
import { GROUPS, STAGES, TOOL_NAMES, type Lead, type Permission, type Tool } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { QUESTIONS } from '../../../tools/free-tools/src/questions/data.v1';
import { BrandAnswers } from './BrandBriefs';
import { CopyButton, GroupTag, Part, Pick, day, dayTime, field, type Act, type Card } from './shared';

const SHORT: Record<string, string> = { what: 'What the business does', team: 'Team', problem: 'Wants help with', often: 'How often it hurts', timing: 'When', decides: 'Who decides', help: 'Help wanted' };
const CHECKS = { problem: 'The problem keeps coming back', number: 'There’s a number to measure it by', decider: 'We can reach the person who decides', realistic: 'The change is realistic for them' } as const;
const PERMISSIONS = { contact: 'Follow-up about their answers', tips: 'Tips by email', whatsapp: 'WhatsApp messages' } as const;
const active = (p?: Permission) => Boolean(p && !p.stoppedAt);

function MessageBox({ lead, message, act, first }: { lead: Card; message: Message; act: Act; first?: boolean }) {
  const byWhatsApp = Boolean(lead.phone) && active(lead.may.whatsapp);
  const [by, setBy] = useState<'email' | 'whatsapp'>(lead.email ? 'email' : 'whatsapp');
  const [words, setWords] = useState(message[by]);
  const blanks = /\[[^\]]+\]/.test(words);
  const choose = (next: 'email' | 'whatsapp') => { setBy(next); setWords(message[next]); };
  const open = by === 'email'
    ? `mailto:${lead.email}?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(words)}`
    : `https://wa.me/${lead.phone?.replace(/\D/g, '')}?text=${encodeURIComponent(words)}`;
  const can = by === 'email' ? Boolean(lead.email) : byWhatsApp;
  return (
    <div className={cn('rounded-lg border p-4', first && 'border-primary/50 bg-primary/5')}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="mr-auto text-sm font-semibold">{message.name}</span>
        {(['email', 'whatsapp'] as const).map((k) => <Button key={k} type="button" size="sm" variant={by === k ? 'default' : 'outline'} aria-pressed={by === k} onClick={() => choose(k)}>{k === 'email' ? 'Email' : 'WhatsApp'}</Button>)}
      </div>
      {by === 'email' && <p className="mb-2 text-sm text-muted-foreground">Subject: {message.subject}</p>}
      <Textarea aria-label={`${message.name}, ${by}`} value={words} onChange={(e) => setWords(e.target.value)} rows={by === 'email' ? 10 : 5} className="bg-background" />
      {!can && <p className="mt-2 text-sm text-muted-foreground">{by === 'email' ? 'There’s no email address on this card.' : lead.phone ? 'They haven’t agreed to WhatsApp messages from you. Email them, or wait until they message you first.' : 'There’s no WhatsApp number on this card.'}</p>}
      {blanks && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">Fill in the words in [brackets] before you send this.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {can && !blanks && <Button asChild size="sm"><a href={open} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Open in {by === 'email' ? 'your email' : 'WhatsApp'}</a></Button>}
        <CopyButton text={words} />
        <Button size="sm" variant="outline" onClick={() => void act('wrote', { id: lead.id, by, text: words })}>I sent it</Button>
      </div>
    </div>
  );
}

export function LeadCard({ card, others, act, onClose }: { card: Card; others: Card[]; act: Act; onClose: () => void }) {
  const lead = card as Lead;
  const id = card.id;
  const { points, lines, group, byHand } = score(lead);
  const change = (c: Record<string, unknown>) => act('update', { id, change: c });
  const known = { first: card.name.split(/\s+/)[0], track: track(lead), often: card.answers.often, business: card.business.name };
  const brand = card.brands?.at(-1);
  const plan = brand ? brandFollowUps({ first: known.first, brand: String(brand.answers.brand ?? ''), done: Boolean(brand.doneAt), missing: missing(brand.answers).map((q) => q.chase!) }) : followUps(known);
  // Someone who registered a brand gets a personal message first, whatever their score.
  const waiting = Boolean(brandWaiting(lead));
  const [note, setNote] = useState('');
  const [reply, setReply] = useState('');
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState('');
  const [closing, setClosing] = useState('');
  const [step, setStep] = useState({ what: '', due: '' });
  const [said, setSaid] = useState({ kind: 'whatsapp', words: '' });
  const [other, setOther] = useState('');
  const [details, setDetails] = useState({ name: card.name, phone: card.phone ?? '', role: card.role ?? '', language: card.language ?? '', business: card.business.name ?? '', sector: card.business.sector ?? '', website: card.business.website ?? '' });
  const input = (key: keyof typeof details, label: string) => <label className="block text-sm font-medium">{label}<Input className="mt-1 font-normal" value={details[key]} onChange={(e) => setDetails({ ...details, [key]: e.target.value })} /></label>;

  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="w-full overflow-y-auto outline-none sm:max-w-2xl" onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
        <SheetHeader className="pr-8 text-left">
          <SheetTitle className="flex flex-wrap items-center gap-3 text-2xl">{card.name}<GroupTag group={group} points={points} /></SheetTitle>
          <SheetDescription>{[card.business.name, STAGES[card.stage], card.email, card.phone].filter(Boolean).join(' · ')}</SheetDescription>
        </SheetHeader>

        <div className="mt-6">
          {card.stage === 'stop' && <p className="mb-5 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm">They asked you to stop. Don’t write to them unless they contact you first.</p>}

          <Part title="Next step">
            {card.next ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 p-4">
                <div><p className="font-medium">{card.next.what}</p><p className="text-sm text-muted-foreground">{card.next.who.startsWith('Website') ? card.next.who : `${card.next.who}, by ${day(card.next.due)}`}</p></div>
                {card.next.own && <Button size="sm" variant="outline" onClick={() => void change({ nextDone: true })}>Mark as done</Button>}
              </div>
            ) : <p className="text-sm text-muted-foreground">Nothing is planned for this card.</p>}
            <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await change({ next: step })) setStep({ what: '', due: '' }); }}>
              <label className="min-w-40 flex-1 text-sm font-medium">Set your own<Input className="mt-1 font-normal" value={step.what} onChange={(e) => setStep({ ...step, what: e.target.value })} placeholder="Send the price list" /></label>
              <label className="text-sm font-medium">By<Input type="date" className="mt-1 font-normal" value={step.due} onChange={(e) => setStep({ ...step, due: e.target.value })} /></label>
              <Button type="submit" variant="outline" disabled={!step.what || !step.due}>Save</Button>
            </form>
          </Part>

          {card.call && (
            <Part title="Growth Call">
              <p>{whenText(card.call.start)}. <span className="text-muted-foreground">{{ booked: 'Booked', held: 'Took place', missed: 'Missed', cancelled: 'Cancelled' }[card.call.status]}</span></p>
              <div className="mt-3 flex flex-wrap gap-2">
                {card.call.status === 'booked' && <>
                  {card.call.join && <Button asChild size="sm" variant="outline"><a href={card.call.join} target="_blank" rel="noopener noreferrer">Join the call</a></Button>}
                  <Button size="sm" onClick={() => void act('held', { id })}>It took place</Button>
                  <Button size="sm" variant="outline" onClick={() => void act('missed', { id })}>They missed it</Button>
                </>}
                <CopyButton text={RESEARCH_NOTE} label="Copy research note" /><CopyButton text={RESEARCH_PROMPT} label="Copy research prompt" />
              </div>
            </Part>
          )}

          {brand && <Part title={card.brands!.length > 1 ? 'Brands they want built' : 'The brand they want built'}><div className="space-y-3">{[...card.brands!].reverse().map((b, i) => <BrandAnswers key={b.id} brand={b} lead={card} open={i === 0} />)}</div></Part>}

          {card.stage !== 'stop' && (
            <Part title="Messages you can send">
              <div className="space-y-3">
                {(group === 'hot' || waiting) && !['booked', 'held', 'ready'].includes(card.stage) && <MessageBox key={`f${card.followUps}${waiting}`} first lead={card} message={plan[waiting ? 0 : Math.min(card.followUps, plan.length - 1)]} act={act} />}
                <details className="rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold">All six follow-ups, and what to send after a call</summary>
                  <div className="mt-4 space-y-3">{[...plan, ...personal(known)].map((m) => <MessageBox key={m.name} lead={card} message={m} act={act} />)}</div>
                </details>
                <details className="rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold">When they have a doubt</summary>
                  <div className="mt-4 space-y-4">{DOUBTS.map((d) => <div key={d.doubt}><p className="font-medium">“{d.doubt}”</p><p className="my-2 whitespace-pre-line text-sm text-muted-foreground">{d.answer}</p><CopyButton text={d.answer} /></div>)}</div>
                </details>
              </div>
            </Part>
          )}

          <Part title="They wrote back">
            <Textarea aria-label="What they said" value={reply} onChange={(e) => setReply(e.target.value)} rows={2} placeholder="What they said, in short" />
            <p className="mt-2 text-sm text-muted-foreground">The website can’t see your inbox. Record a reply here, and its emails to them stop.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={async () => { if (await act('replied', { id, text: reply })) setReply(''); }}>Save their reply</Button>
              {card.stage !== 'stop' && <Button size="sm" variant="outline" onClick={() => void act('stopped', { id })}>They asked to stop</Button>}
            </div>
          </Part>

          <Part title={`Score: ${points} of 100`}>
            <ul className="space-y-1.5 text-sm">{lines.map((l) => <li key={l.name} className="flex justify-between gap-4"><span><span className="font-medium">{l.name}</span> <span className="text-muted-foreground">{l.why}</span></span><span className="tabular-nums">{l.points}</span></li>)}</ul>
            <p className="mt-3 text-sm"><span className="font-medium">Service to discuss:</span> {service(lead)}</p>
            {byHand ? (
              <p className="mt-3 text-sm">You moved them to {GROUPS[group]}: {card.manual!.reason}. <button className="font-medium underline" onClick={() => void change({ manual: null })}>Go back to the score</button></p>
            ) : (
              <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await change({ manual: { group: target, reason } })) setReason(''); }}>
                <Pick label="Move by hand" value={target} onChange={setTarget} options={[['', 'Choose a group'], ...Object.entries(GROUPS)]} />
                <label className="min-w-40 flex-1 text-sm font-medium">Why<Input className="mt-1 font-normal" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="A short reason" /></label>
                <Button type="submit" variant="outline" disabled={!target || !reason}>Move</Button>
              </form>
            )}
          </Part>

          <Part title="What they told you">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium sm:col-span-2">{SHORT.what}<Input key={card.answers.what} className="mt-1 font-normal" defaultValue={card.answers.what ?? ''} onBlur={(e) => { if (e.target.value !== (card.answers.what ?? '')) void change({ answers: { what: e.target.value } }); }} /></label>
              {QUESTIONS.filter((q) => q.options.length).map((q) => <Pick key={q.id} label={SHORT[q.id]} value={card.answers[q.id] ?? ''} onChange={(v) => void change({ answers: { [q.id]: v } })} options={[['', 'Not answered'], ...q.options.map((o): [string, string] => [o.value, o.label])]} />)}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Free tools: {Object.entries(card.tools).map(([t, v]) => `${TOOL_NAMES[t as Tool]} (${v!.finishedAt ? 'finished' : 'started'} ${day(v!.finishedAt ?? v!.startedAt)})`).join(', ') || 'none yet'}</p>
          </Part>

          <Part title="Learned on the call" action={<CopyButton text={handoverNote(lead)} label="Copy handover note" />}>
            <div className="space-y-2.5 text-sm">
              {([['enquiries', 'Customers already enquire (5 points)'], ['owner', 'Someone can look after a new system (5 points)']] as const).map(([k, l]) => <label key={k} className="flex items-center gap-3"><Checkbox checked={Boolean(card.readiness[k])} onCheckedChange={(v) => void change({ readiness: { ...card.readiness, [k]: v === true } })} />{l}</label>)}
            </div>
            <p className="mb-2 mt-4 text-sm font-medium">The four checks. When all four are yes after a call, the card moves to Ready for sales.</p>
            <div className="space-y-2.5 text-sm">
              {(Object.keys(CHECKS) as (keyof typeof CHECKS)[]).map((k) => <label key={k} className="flex items-center gap-3"><Checkbox checked={card.checks[k]} onCheckedChange={(v) => void change({ checks: { [k]: v === true } })} />{CHECKS[k]}</label>)}
            </div>
          </Part>

          <Part title="Permission">
            <ul className="space-y-3 text-sm">
              {(Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]).map((k) => { const p = card.may[k]; return (
                <li key={k}><span className="font-medium">{PERMISSIONS[k]}:</span> {!p ? 'not given' : p.stoppedAt ? `stopped on ${day(p.stoppedAt)}` : `yes, on ${day(p.at)}`}{p && <span className="block text-muted-foreground">{p.wording}</span>}</li>
              ); })}
              {card.answeredAt && <li><span className="font-medium">Notice about points:</span> {card.pointsNotice ? `shown on ${day(card.pointsNotice.at)}` : 'not shown'}{card.pointsNotice && <span className="block text-muted-foreground">{card.pointsNotice.version}</span>}</li>}
            </ul>
            <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium">They gave you permission in a message or on a call</summary>
              <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act('permission', { id, ...said })) setSaid({ ...said, words: '' }); }}>
                <Pick label="For" value={said.kind} onChange={(kind) => setSaid({ ...said, kind })} options={Object.entries(PERMISSIONS)} />
                <label className="min-w-40 flex-1 font-medium">Their words<Input className="mt-1 font-normal" value={said.words} onChange={(e) => setSaid({ ...said, words: e.target.value })} placeholder="Yes, message me here" /></label>
                <Button type="submit" variant="outline" disabled={!said.words}>Save</Button>
              </form>
            </details>
          </Part>

          <Part title="Stage">
            <div className="flex flex-wrap items-end gap-2">
              <Pick label="Move this card to" className="min-w-48" value={closing ? 'closed' : card.stage} onChange={(v) => (v === 'closed' ? setClosing(' ') : (setClosing(''), void change({ stage: v })))} options={Object.entries(STAGES)} />
              {closing && <><label className="min-w-40 flex-1 text-sm font-medium">Why it’s closing<Input className="mt-1 font-normal" value={closing.trimStart()} onChange={(e) => setClosing(e.target.value || ' ')} placeholder="Not the right time" /></label>
                <Button variant="outline" disabled={!closing.trim()} onClick={async () => { if (await change({ stage: 'closed', closedReason: closing })) setClosing(''); }}>Close the card</Button></>}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Here since {day(card.stageAt)}{card.closedReason ? `. Reason: ${card.closedReason}` : ''}. Moving someone to Nurturing starts their emails again, if they agreed to them.</p>
          </Part>

          <Part title="Details">
            <div className="grid gap-3 sm:grid-cols-2">{input('name', 'Name')}{input('phone', 'WhatsApp number')}{input('business', 'Business name')}{input('sector', 'Sector')}{input('website', 'Website')}{input('role', 'Role')}{input('language', 'Preferred language')}</div>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => void change({ name: details.name, phone: details.phone, role: details.role, language: details.language, business: { name: details.business, sector: details.sector, website: details.website } })}>Save details</Button>
            <p className="mt-3 text-sm text-muted-foreground">First came from {card.source.first}. Latest: {card.source.latest}.</p>
          </Part>

          <Part title="History">
            <div className="mb-4"><Textarea aria-label="Add a note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Add a note" /><Button size="sm" variant="outline" className="mt-2" disabled={!note.trim()} onClick={async () => { if (await act('note', { id, text: note })) setNote(''); }}>Save note</Button></div>
            <ol className="space-y-3 text-sm">{[...card.history].reverse().map((h, i) => <li key={i} className="border-l-2 pl-3"><p className="whitespace-pre-line">{h.text}</p><p className="text-xs text-muted-foreground">{dayTime(h.at)}</p></li>)}</ol>
          </Part>

          <Part title="Join or delete">
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-48 flex-1 text-sm font-medium">Same person, two cards?<select className={cn(field, 'mt-1 font-normal')} value={other} onChange={(e) => setOther(e.target.value)}><option value="">Choose the other card</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}, {o.email || o.phone}</option>)}</select></label>
              <Button variant="outline" disabled={!other} onClick={async () => { if (await act('join', { id, other })) setOther(''); }}>Join into this card</Button>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" />Delete</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Delete {card.name}’s card?</AlertDialogTitle><AlertDialogDescription>This removes the card and its whole history for good. If they asked you to delete their details, also remove them from Free Tools, Newsletter and Resend.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={async () => { if (await act('remove', { id })) onClose(); }}>Delete</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Part>
        </div>
      </SheetContent>
    </Sheet>
  );
}
