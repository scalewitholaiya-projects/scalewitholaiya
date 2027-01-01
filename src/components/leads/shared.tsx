'use client';

import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Billing, Group, Lead, Settings } from '@/lib/leads/types';
import { GROUPS } from '@/lib/leads/types';
import { PATHWAYS, type Pathway } from '@/content/pathways';

/** A card as the browser sees it. The key for its stop link stays on the server. */
export type Card = Omit<Lead, 'stopKey'>;
export type Loaded = { settings: Settings; leads: Card[];
  /** With every account number hidden but its last four digits. */
  billing: Billing; numbers: Record<string, number>; ready: { email: boolean; takeBack: boolean; calendly: boolean; pay: '' | 'test' | 'live' } };
/** Asks the website to do something. Returns undefined after showing what went wrong. */
export type Act = (action: string, body?: Record<string, unknown>) => Promise<any>;

const TONE: Record<Group, string> = {
  hot: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
  warm: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  learning: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
  unknown: 'bg-muted text-muted-foreground',
};
export const GroupTag = ({ group, points }: { group: Group; points?: number }) => (
  <span className={cn('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-sans rounded-full px-2.5 py-0.5 text-xs font-semibold', TONE[group])}>
    {GROUPS[group]}{points !== undefined && group !== 'unknown' && <span className="font-normal">{points}</span>}
  </span>
);

/** Dental, general, or nobody has said yet. */
export const PathTag = ({ path }: { path?: Pathway }) => (
  <span className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 font-sans text-xs font-medium', path === 'dental' ? 'border-primary/50 text-primary' : path ? 'border-foreground/25' : 'border-dashed border-amber-600/70 text-amber-800 dark:text-amber-300')}>{path === 'dental' ? 'Dental' : path ? 'General' : 'Pathway not set'}</span>
);
/** One press, and the card, its messages and its papers use the right words. It is never filled in by a guess. */
export function ChoosePath({ card, act }: { card: Card; act: Act }) {
  return (
    <div className="mb-5 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="font-semibold">Which pathway is {card.name.split(/\s+/)[0]} on?</p>
      <p className="mt-1">This decides the words in your messages, your call notes, the proposal and the agreement.</p>
      <div className="mt-3 flex flex-wrap gap-2">{(Object.entries(PATHWAYS) as [Pathway, string][]).map(([k, name]) => <Button key={k} type="button" size="sm" onClick={() => void act('update', { id: card.id, change: { pathway: k } })}>{name}</Button>)}</div>
    </div>
  );
}

const Z = { timeZone: 'Africa/Lagos' } as const;
export const day = (t?: string) => (t ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...Z }).format(new Date(t)) : '');
export const dayTime = (t?: string) => (t ? `${day(t)}, ${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', ...Z }).format(new Date(t))}` : '');

export function CopyButton({ text, label = 'Copy', size = 'sm' }: { text: string; label?: string; size?: 'sm' | 'default' }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" size={size} variant="outline" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { window.prompt('Copy this:', text); }
    }}>{done ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{done ? 'Copied' : label}</Button>
  );
}

export const field = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

export function Pick({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; className?: string }) {
  return (
    <label className={cn('block text-sm font-medium', className)}>{label}
      <select className={cn(field, 'mt-1 font-normal')} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export const Part = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => (
  <section className="border-t py-5 first:border-t-0">
    <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-base font-semibold">{title}</h3>{action}</div>
    {children}
  </section>
);

/** Saves a box when he leaves it, and only if it changed. */
export function Box({ label, value, save, hint, area, type = 'text', className, again = true }: { label: string; value: string; save: (v: string) => unknown; hint?: string; area?: boolean; type?: string; className?: string; again?: boolean }) {
  const Field = area ? Textarea : Input;
  return (
    <label className={cn('block text-sm font-medium', className)}>{label}
      <Field key={`${value}${again}`} type={area ? undefined : type} inputMode={type === 'number' ? 'decimal' : undefined} rows={area ? 2 : undefined} className="mt-1 font-normal" defaultValue={value} placeholder={hint} onBlur={(e: React.FocusEvent<HTMLInputElement & HTMLTextAreaElement>) => { if (e.target.value !== value) save(e.target.value); }} />
    </label>
  );
}
