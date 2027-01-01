'use client';

import { useState } from 'react';
import { Eye, Lock } from 'lucide-react';
import type { Act, Card as LeadData } from '@/components/leads/shared';
import { Box } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { Choice } from '@/content/agreements';
import type { Pathway } from '@/content/pathways';
import { exampleView, templateParts, type Example } from '@/lib/leads/paper-samples';
import { cn } from '@/lib/utils';
import { PaperSheet, type Shown } from './PaperSheet';

/** One switch for each part. A part with a reason to stay has a lock in its place. */
export function Parts({ parts, onCut }: { parts: Choice[]; onCut: (cut: string[]) => void }) {
  const cut = parts.filter((p) => p.out).map((p) => p.key);
  const flip = (key: string) => onCut(cut.includes(key) ? cut.filter((k) => k !== key) : [...cut, key]);
  const loose = parts.filter((p) => !p.stays), fixed = parts.filter((p) => p.stays);
  return (
    <div>
      <ul className="divide-y rounded-lg border">{loose.map((p) => <li key={p.title}>
        <label className="flex cursor-pointer items-start gap-3 px-4 py-3 text-sm hover:bg-muted/50">
          <input type="checkbox" className="peer sr-only" checked={!p.out} onChange={() => flip(p.key)} />
          <span aria-hidden className={cn('relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2', p.out ? 'bg-muted-foreground/40' : 'bg-primary after:translate-x-4')} />
          <span className={cn(p.out && 'text-muted-foreground')}><span className={cn('block font-medium', p.out && 'line-through')}>{p.title}</span><span className="block text-muted-foreground">{p.about}</span></span>
        </label></li>)}</ul>
      <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium">The {fixed.length} parts that always stay, and why</summary>
        <ul className="mt-3 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">{fixed.map((p) => <li key={p.title} className="flex gap-2"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden /><span><span className="font-medium">{p.title}.</span> <span className="text-muted-foreground">{p.stays}.</span></span></li>)}</ul></details>
    </div>
  );
}

/** On a client's card: what their agreement holds. */
export function AgreementParts({ card, act, parts }: { card: LeadData; act: Act; parts: Choice[] }) {
  if (card.deal?.path === 'dental') return <p className="rounded-lg border p-4 text-sm sm:col-span-2"><span className="font-medium">A dental practice gets your dental agreement.</span> <span className="text-muted-foreground">It’s the same for every practice, so there’s nothing to choose here. Read it under Proposals, Agreements.</span></p>;
  const save = (cut: string[]) => void act('paperPlan', { id: card.id, plan: { cut } });
  return (
    <div className="sm:col-span-2">
      <p className="mb-1 mt-3 text-sm font-semibold">What their agreement holds</p>
      <p className="mb-3 text-sm text-muted-foreground">Switch off a part this client doesn’t need. The numbers fix themselves, and a paper that has gone never changes.</p>
      <Parts parts={parts} onCut={save} />
      <Box area className="mt-3" label="Anything else you both agreed. It gets its own part in the agreement" value={card.deal?.plan?.extra ?? ''} save={(extra) => act('paperPlan', { id: card.id, plan: { extra } })} hint="We visit your showroom once before the work starts" />
    </div>
  );
}

const KINDS: [Example, string, string, string][] = [
  ['dental', 'Dental practices', 'One agreement, the same for every practice', 'It speaks about patients, keeps every patient detail in the practice’s own accounts, leaves advice to their dentists, and sends pain to a person.'],
  ['general', 'Every other business', 'A template, and you switch off what a client doesn’t need', 'It speaks about customers. Choose the parts on each client’s card, before you send it. You can add your own words there too.'],
  ['free', 'The free audit', 'A short one, for your first dental practices', 'Their audit is free, for an honest review and their results as numbers. They see every word before it’s published, and a patient is never shown.'],
];
/** The agreements for one side, to read before any client gets one. */
export function Agreements({ side }: { side: Pathway }) {
  const [see, setSee] = useState<Example | null>(null), [cut, setCut] = useState<string[]>([]);
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 lg:grid-cols-2">{KINDS.filter(([k]) => (k === 'general') === (side === 'general')).map(([key, name, line, words]) => <Card key={key}><CardContent className="flex h-full flex-col pt-6">
        <p className="text-sm text-muted-foreground">{name}</p><h2 className="mt-1 text-lg font-semibold leading-snug">{line}</h2><p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{words}</p>
        <Button size="sm" variant="outline" className="mt-5 self-start" onClick={() => setSee(key)}><Eye className="mr-1.5 h-4 w-4" />Read it</Button></CardContent></Card>)}</div>
      {side === 'general' && <Card><CardContent className="pt-6"><h2 className="text-lg font-semibold">Try the template</h2><p className="mb-5 mt-1 text-sm text-muted-foreground">Switch parts off and read it again. This is a made-up client, so nothing here changes a real one.</p><Parts parts={templateParts(cut)} onCut={setCut} />
        <Button size="sm" className="mt-5" onClick={() => setSee('general')}><Eye className="mr-1.5 h-4 w-4" />Read it like this</Button></CardContent></Card>}
      <Dialog open={Boolean(see)} onOpenChange={(o) => { if (!o) setSee(null); }}><DialogContent className="max-h-[94vh] max-w-[900px] overflow-y-auto border-0 bg-[#EFE9DB] p-0 sm:p-6 [&>button]:z-10 [&>button]:text-[#FAF8F3] sm:[&>button]:right-9 sm:[&>button]:top-9">
        <DialogTitle className="sr-only">The agreement</DialogTitle><DialogDescription className="sr-only">With a made-up client</DialogDescription>{see && <PaperSheet view={exampleView(see, see === 'general' ? cut : undefined) as Shown} />}</DialogContent></Dialog>
    </div>
  );
}
