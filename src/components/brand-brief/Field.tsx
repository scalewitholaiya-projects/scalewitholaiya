'use client';

import { useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { MOST_LETTERS, type Answer, type Question } from '@/content/brand-brief';
import { cn } from '@/lib/utils';

export const box = 'w-full rounded-lg border border-input bg-background px-4 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-red-500';
export const Wrong = ({ id, children }: { id: string; children?: string }) => (children ? <p id={id} className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">{children}</p> : null);
/** Words of their own, beside the ready ones. Commas part them. */
function Own({ id, label, value, room, onChange }: { id: string; label: string; value: string[]; room: number; onChange: (v: string[]) => void }) {
  const [typed, setTyped] = useState(value.join(', '));
  return <input id={id} aria-label={label} placeholder={`${label}, with a comma between them`} value={typed} disabled={room <= 0 && !value.length} maxLength={160} autoComplete="off" onChange={(e) => { setTyped(e.target.value); onChange(e.target.value.split(',').map((w) => w.trim()).filter(Boolean)); }} className={cn(box, 'mt-3 h-12 disabled:opacity-45')} />;
}
const Hint = ({ id, children }: { id: string; children?: ReactNode }) => (children ? <p id={id} className="mt-1 text-sm leading-relaxed text-muted-foreground">{children}</p> : null);

/** Everything a question can be: words, one choice, or a few. */
export function Field({ q, value, onChange, problem }: { q: Question; value?: Answer; onChange: (v: Answer | undefined) => void; problem?: string }) {
  const id = `q-${q.id}`;
  const hint = q.hint ? `${id}-hint` : undefined;
  const told = [hint, problem && `${id}-wrong`].filter(Boolean).join(' ') || undefined;
  const title = <>{q.ask}{!q.need && <span className="font-normal text-muted-foreground"> (optional)</span>}</>;

  if (q.kind === 'text' || q.kind === 'area') {
    const shared = { id, name: q.id, value: (value as string) ?? '', placeholder: q.example, 'aria-invalid': Boolean(problem), 'aria-describedby': told, required: Boolean(q.need), maxLength: q.most ?? MOST_LETTERS };
    return (
      <div className="sm:col-span-2">
        <label htmlFor={id} className="block font-medium">{title}</label>
        <Hint id={`${id}-hint`}>{q.hint}</Hint>
        {q.kind === 'text'
          ? <input {...shared} type="text" inputMode={q.keyboard} autoCapitalize={q.keyboard ? 'none' : undefined} autoComplete="off" onChange={(e) => onChange(e.target.value)} className={cn(box, 'mt-2 h-12')} />
          : <textarea {...shared} rows={3} onChange={(e) => onChange(e.target.value)} className={cn(box, 'mt-2 min-h-24 py-3 [field-sizing:content]')} />}
        <Wrong id={`${id}-wrong`}>{problem}</Wrong>
      </div>
    );
  }

  const many = q.kind !== 'one';
  const picked = many ? ((value as string[]) ?? []) : value ? [value as string] : [];
  const own = q.own ? picked.filter((v) => !q.options!.some((o) => o.value === v)) : [];
  const full = many && Boolean(q.most) && picked.length >= q.most!;
  const choose = (v: string) => {
    if (!many) return onChange(v);
    let next = picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v];
    // "Nothing yet", "Not sure" and "You choose for me" can't stand beside other answers.
    const alone = ['Nothing yet', 'none', 'choose', 'unsure'];
    if (!picked.includes(v)) next = alone.includes(v) ? [v] : next.filter((x) => !alone.includes(x));
    onChange(next.length ? next : undefined);
  };
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={told} aria-invalid={Boolean(problem)} className="min-w-0 focus:outline-none sm:col-span-2">
      <legend className="font-medium">{title}</legend>
      <Hint id={`${id}-hint`}>{q.hint}</Hint>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {q.options!.map((o) => {
          const on = picked.includes(o.value);
          const off = full && !on;
          return (
            <label key={o.value} className={cn('relative inline-flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card',
              on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-background hover:border-primary', off && 'cursor-not-allowed opacity-45')}>
              <input type={many ? 'checkbox' : 'radio'} name={q.id} value={o.value} checked={on} disabled={off} onChange={() => choose(o.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
              {o.colour ? <span className="grid h-5 w-5 place-items-center rounded-full border border-black/20 dark:border-white/40" style={{ backgroundColor: o.colour }}>{on && <Check className="h-3.5 w-3.5" style={{ color: ['yellow', 'gold', 'cream', 'white', 'grey', 'pink'].includes(o.value) ? '#0F1B2D' : '#fff' }} aria-hidden="true" />}</span>
                : on && <Check className="h-4 w-4" aria-hidden="true" />}
              {o.label}
            </label>
          );
        })}
      </div>
      {q.own && <Own id={`${id}-own`} label={q.own} value={own} room={q.most! - picked.length} onChange={(mine) => { const next = [...picked.filter((v) => !own.includes(v)), ...mine]; onChange(next.length ? next : undefined); }} />}
      {full && <p className="mt-2 text-sm text-muted-foreground" role="status">That’s {picked.length}. Untick one to change your pick.</p>}
      <Wrong id={`${id}-wrong`}>{problem}</Wrong>
    </fieldset>
  );
}
