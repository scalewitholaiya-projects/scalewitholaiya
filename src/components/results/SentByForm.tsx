'use client';

import { useState } from 'react';
import { CopyButton, Pick, type Act, type Card } from '@/components/leads/shared';
import { MessageBox } from '@/components/leads/MessageBox';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { KINDS, PARTNERS, thankMessage } from '@/content/results';
import { firstOf } from '@/lib/leads/results-plan';

/** Who sent this person, on their lead card and on the page for referrals. */
export function SentByForm({ card, others, act }: { card: Card; others: Card[]; act: Act }) {
  const by = card.sentBy, blank = { card: by?.card ?? '', name: by?.name ?? '', kind: by?.kind ?? 'client' }, [edit, setEdit] = useState(false), [form, setForm] = useState(blank), id = card.id;
  const people = [...others].filter((o) => o.id !== id).sort((a, b) => a.name.localeCompare(b.name)), sender = others.find((o) => o.id === by?.card), first = firstOf(card.name), message = by && thankMessage(firstOf(by.name), first);
  if (!by || edit) return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act('sentBy', { id, ...form, ...(by?.named && by.name === form.name && { named: true }) })) setEdit(false); }}>
      <Pick label="Someone with a card" value={form.card} onChange={(v) => setForm({ ...form, card: v, name: people.find((o) => o.id === v)?.name ?? '' })} options={[['', 'No card, I’ll type the name'], ...people.map((o): [string, string] => [o.id, `${o.name}${o.business.name ? `, ${o.business.name}` : ''}`])]} />
      <label className="block text-sm font-medium">Their name<Input className="mt-1 font-normal" value={form.name} disabled={Boolean(form.card)} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Bola Sanni, their accountant" /></label>
      <Pick label="How you know them" className="sm:col-span-2" value={form.kind} onChange={(kind) => setForm({ ...form, kind: kind as 'client' })} options={Object.entries(KINDS)} />
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" size="sm" variant="outline" disabled={!form.name.trim()}>Save</Button>{edit && <Button type="button" size="sm" variant="ghost" onClick={() => setEdit(false)}>Not now</Button>}</div>
    </form>
  );
  return (
    <div className="space-y-3 text-sm">
      <p><span className="font-medium">{by.name}</span> sent them. <span className="text-muted-foreground">{by.thanked ? `You said thank you ${short(by.thanked)}.` : 'You haven’t said thank you yet.'}</span></p>
      {by.kind === 'partner' && <p className="rounded-lg bg-muted/60 p-3 text-muted-foreground">{PARTNERS}</p>}
      <label className="flex items-start gap-3"><Checkbox className="mt-0.5" checked={Boolean(by.named)} onCheckedChange={(v) => void act('sentNamed', { id, named: v === true })} /><span>{first} is happy for you to tell {firstOf(by.name)} who came</span></label>
      {!by.thanked && (by.named && message ? (sender ? <MessageBox lead={sender} message={message} act={async (a, b) => { const got = await act(a, b); if (got && a === 'wrote') await act('sentThanks', { id }); return got; }} />
        : <div className="rounded-lg border p-4"><p className="whitespace-pre-line leading-relaxed">{message.whatsapp}</p><div className="mt-3 flex gap-2"><CopyButton text={message.whatsapp} /><Button size="sm" variant="outline" onClick={() => void act('sentThanks', { id })}>I thanked them</Button></div></div>)
        : <p className="text-muted-foreground">Ask {first} first. The thank-you says their name, so it opens once they’ve said that’s fine.</p>)}
      <div className="flex gap-2"><Button size="sm" variant="ghost" onClick={() => { setForm(blank); setEdit(true); }}>Change</Button><Button size="sm" variant="ghost" onClick={() => void act('sentBy', { id, drop: true })}>Take it out</Button></div>
    </div>
  );
}
