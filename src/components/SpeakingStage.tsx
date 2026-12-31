'use client';

import type { PointerEvent } from 'react';
import { Check, X } from 'lucide-react';
import { topics } from '@/content/speaking';
import { useAutoStep } from '@/hooks/use-auto-step';
import { cn } from '@/lib/utils';

const COUNT = topics.length;
const ROWS = [7, 8, 9];

/** A small 3D event: the screen turns to show each talk, and the audience sits in the curve of a smile. It leans towards the mouse. */
const SpeakingStage = () => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(4500);
  const active = ((step % COUNT) + COUNT) % COUNT;

  /** Turn the short way round. */
  const goTo = (i: number) => choose((now) => {
    const move = (((i - now) % COUNT) + COUNT) % COUNT;
    return now + (move > COUNT / 2 ? move - COUNT : move);
  });

  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--ly', `${((event.clientX - box.left) / box.width - 0.5) * 16}deg`);
    event.currentTarget.style.setProperty('--lx', `${((event.clientY - box.top) / box.height - 0.5) * -8}deg`);
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.removeProperty('--ly');
    event.currentTarget.style.removeProperty('--lx');
  };

  return (
    <div ref={ref}>
      <div className="stage-3d" aria-hidden="true" onPointerMove={lean} onPointerLeave={rest}>
        <div className="stage-3d-room">
          <span className="stage-3d-beam" /><span className="stage-3d-beam" />
          <div className="stage-3d-floor" />
          <div className="stage-3d-screen" style={{ transform: `translateZ(calc(var(--sw) / -2)) rotateY(${step * -90}deg)` }}>
            {topics.map((topic, i) => (
              <div key={topic.id} className={cn('stage-3d-slide', active === i && 'is-on')} style={{ transform: `rotateY(${i * 90}deg) translateZ(calc(var(--sw) / 2))` }}>
                <p className="flex items-center gap-2 text-xs font-semibold text-[#0E7C66] sm:text-sm"><topic.icon className="h-4 w-4 flex-none" />{topic.slide.label}</p>
                <p className="mt-1.5 font-display text-xl font-semibold leading-tight sm:text-3xl">{topic.question}</p>
                <ul className="mt-2.5 space-y-1.5 sm:mt-4 sm:space-y-2">
                  {topic.slide.lines.map((line) => (
                    <li key={line.text} className="stage-3d-line">
                      <span className={line.mark === 'good' ? 'bg-[#0E7C66]' : 'bg-[#B4452F]'}>{line.mark === 'good' ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}</span>{line.text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="stage-3d-crowd">
          {ROWS.map((seats, row) => (
            <div key={seats} className="stage-3d-row" style={{ transform: `scale(${1 + row * 0.1})` }}>
              {Array.from({ length: seats }, (_, seat) => <span key={seat} style={{ translate: `0 ${(1 - ((2 * seat) / (seats - 1) - 1) ** 2) * 1.1}rem` }} className={cn((seat * 5 + row * 3 + active * 4) % 9 === 0 && 'is-asking')} />)}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Choose a talk to see its slide">
        {topics.map((topic, i) => (
          <button key={topic.id} type="button" onClick={() => goTo(i)} aria-pressed={active === i} className={cn('min-h-10 rounded-full border px-4 py-2 text-sm font-medium transition-colors', active === i ? 'border-[#C9A227] bg-[#C9A227] text-[#0F1B2D]' : 'border-foreground/25 text-soft hover:border-[#C9A227] hover:text-foreground')}>
            {topic.short}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SpeakingStage;
