'use client';

import type { PointerEvent } from 'react';
import { CalendarCheck, Check, Hand, MessagesSquare, MonitorPlay, Presentation, type LucideIcon } from 'lucide-react';
import { useAutoStep } from '@/hooks/use-auto-step';
import { cn } from '@/lib/utils';

type Page = { id: string; tab: string; icon: LucideIcon; title: string; big: string; lines: string[] };

const kinds: Page[] = [
  { id: 'webinar', tab: 'Webinar', icon: MonitorPlay, title: 'AI webinar', big: 'Learn from anywhere', lines: ['Watch AI do real work', 'Simple steps to copy'] },
  { id: 'workshop', tab: 'Workshop', icon: Hand, title: 'AI workshop', big: 'Try it yourself', lines: ['Work on your own business', 'Get help while you try'] },
  { id: 'masterclass', tab: 'Masterclass', icon: Presentation, title: 'AI masterclass', big: 'Go deeper on one topic', lines: ['One topic, explained fully', 'Real business examples'] },
  { id: 'questions', tab: 'Open Q&A', icon: MessagesSquare, title: 'Open Q&A', big: 'Bring your questions', lines: ['Ask about your business', 'Get plain answers'] },
];

export type NextEvent = { title: string; date: string; time?: string; place?: string };

/** A desk calendar whose pages turn over in 3D. If an event is booked, its real date is the first page. */
const FlipCalendar = ({ next }: { next?: NextEvent }) => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(4000);
  const pages: Page[] = next
    ? [{ id: 'next', tab: 'Next event', icon: CalendarCheck, title: 'Next event', big: next.title, lines: [next.date, [next.time && `${next.time}, Lagos time`, next.place].filter(Boolean).join(' · ')].filter(Boolean) }, ...kinds]
    : kinds;
  const at = (n: number) => ((n % pages.length) + pages.length) % pages.length;
  const active = at(step);

  /** Always turn forwards, straight to the chosen page. */
  const goTo = (i: number) => choose((now) => now + at(i - now));

  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--ly', `${((event.clientX - box.left) / box.width - 0.5) * 30}deg`);
    event.currentTarget.style.setProperty('--lx', `${((event.clientY - box.top) / box.height - 0.5) * -12}deg`);
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty('--ly');
    event.currentTarget.style.removeProperty('--lx');
  };

  const face = (page: Page) => (
    <>
      <p className="flex items-center gap-2 rounded-t-xl bg-[#0E7C66] px-5 pb-3 pt-6 font-semibold text-white sm:px-7 sm:text-lg"><page.icon className="h-5 w-5 flex-none" />{page.title}</p>
      <div className="px-5 pt-5 sm:px-7 sm:pt-6">
        <p className="line-clamp-3 font-display text-3xl font-semibold leading-tight sm:text-[2.6rem]">{page.big}</p>
        <ul className="mt-4 space-y-2.5">
          {page.lines.map((line) => <li key={line} className="flex items-start gap-2.5 font-medium sm:text-lg"><Check className="mt-1 h-4 w-4 flex-none text-[#0E7C66]" />{line}</li>)}
        </ul>
      </div>
    </>
  );

  return (
    <div ref={ref}>
      <div className="desk-3d" aria-hidden="true" onPointerMove={lean} onPointerLeave={rest}>
        <div className="desk-3d-shadow" />
        <div className="desk-3d-body">
          <div className="desk-3d-back" />
          <div className="desk-3d-page">{face(pages[active])}</div>
          {step !== 0 && <div key={step} className="desk-3d-page is-turning">{face(pages[at(step - 1)])}</div>}
          <div className="desk-3d-rings">{Array.from({ length: 9 }, (_, i) => <span key={i} />)}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Choose a kind of event">
        {pages.map((page, i) => (
          <button key={page.id} type="button" onClick={() => goTo(i)} aria-pressed={active === i} className={cn('min-h-10 rounded-full border px-4 py-2 text-sm font-medium transition-colors', active === i ? 'border-[#C9A227] bg-[#C9A227] text-[#0F1B2D]' : 'border-foreground/25 text-soft hover:border-[#C9A227] hover:text-foreground')}>{page.tab}</button>
        ))}
      </div>
    </div>
  );
};

export default FlipCalendar;
