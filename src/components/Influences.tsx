'use client';

import { useState } from 'react';
import { BrandMark } from './brand/BrandMark';
import { useAutoStep } from '@/hooks/use-auto-step';
import { books, people } from '@/content/influences';
import { cn } from '@/lib/utils';

const place = (i: number) => {
  const angle = (i / people.length) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + Math.cos(angle) * 38, y: 50 + Math.sin(angle) * 39 };
};

/** The people around the A mark. Choose one to see what Ismail took from them. */
export const Thinkers = () => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(5000);
  const active = step % people.length;
  const person = people[active];
  return (
    <div ref={ref} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <div className="mind-3d">
        <div className="mind-3d-plane">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <circle cx="50" cy="50" r="38.5" fill="none" stroke="#C9A227" strokeOpacity="0.35" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
            {people.map((p, i) => { const { x, y } = place(i); return <line key={p.name} x1={x} y1={y} x2="50" y2="50" stroke={i === active ? '#C9A227' : 'var(--mind-line)'} strokeWidth={i === active ? 0.9 : 0.4} className={i === active ? 'mind-line' : ''} />; })}
          </svg>
          <span className="mind-3d-core" aria-hidden="true"><BrandMark className="h-12 w-auto text-foreground sm:h-14" arrowClassName="fill-primary" title="" /></span>
          {people.map((p, i) => {
            const { x, y } = place(i);
            return (
              <button key={p.name} type="button" aria-pressed={i === active} aria-label={`What I took from ${p.name}`} onClick={() => choose(i)} style={{ left: `${x}%`, top: `${y}%` }} className={cn('mind-3d-node', i === active && 'is-on')}>
                {p.short}
              </button>
            );
          })}
        </div>
      </div>
      <div key={active} className="mind-3d-words min-h-[17rem]">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">{person.field}</p>
        <h3 className="mt-2 font-display text-4xl font-semibold sm:text-5xl">{person.name}</h3>
        <p className="mt-4 text-xl leading-relaxed text-soft">{person.lesson}</p>
        {person.took.length > 0 && <ul className="mt-6 flex flex-wrap gap-2" aria-label="What I took">{person.took.map((t) => <li key={t} className="rounded-full border border-[#C9A227]/50 bg-[#C9A227]/10 px-4 py-2 text-sm font-medium">{t}</li>)}</ul>}
      </div>
    </div>
  );
};

/** A shelf of plain spines. Choosing one pulls it out. */
export const Bookshelf = () => {
  const [open, setOpen] = useState(0);
  const book = books[open];
  return (
    <div>
      <div className="shelf-3d" role="group" aria-label="Choose a book">
        {books.map((b, i) => (
          <button key={b.title} type="button" aria-pressed={i === open} aria-label={`${b.title} by ${b.author}`} onClick={() => setOpen(i)} style={{ height: `${b.height}%`, background: b.color, color: b.ink }} className={cn('shelf-3d-book', i === open && 'is-out')}>
            <span>{b.title}</span>
          </button>
        ))}
      </div>
      <div className="shelf-3d-board" aria-hidden="true" />
      <p key={open} className="mind-3d-words mt-6 text-center" aria-live="polite"><strong className="font-display text-2xl font-semibold">{book.title}</strong><span className="mt-1 block text-muted-foreground">{book.author}</span></p>
    </div>
  );
};
