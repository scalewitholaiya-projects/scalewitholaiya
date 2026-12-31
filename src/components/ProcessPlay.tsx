'use client';

import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { BarChart3, BookOpen, Check, GraduationCap, KeyRound, RotateCcw, Sparkles, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A panel that leans towards the mouse in 3D. */
const Panel = ({ title, onReset, children }: { title: string; onReset?: () => void; children: ReactNode }) => {
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ly', `${((e.clientX - box.left) / box.width - 0.5) * 14}deg`);
    e.currentTarget.style.setProperty('--lx', `${((e.clientY - box.top) / box.height - 0.5) * -12}deg`);
  };
  const rest = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.style.removeProperty('--ly'); e.currentTarget.style.removeProperty('--lx'); };
  return (
    <div className="play-3d" onPointerMove={lean} onPointerLeave={rest}>
      <div className="play-3d-panel">
        <div className="play-3d-top flex min-h-11 items-center justify-between gap-3">
          <p className="font-semibold text-[#F0D98A]" aria-live="polite">{title}</p>
          {onReset && <button type="button" onClick={onReset} className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#B9C4D0] hover:text-white"><RotateCcw className="h-4 w-4" aria-hidden="true" />Start again</button>}
        </div>
        {children}
      </div>
    </div>
  );
};

const leaks = [{ x: 25, before: 'Slow reply', after: 'Fast reply' }, { x: 75, before: 'No follow-up', after: 'Followed up' }];

/** Enquiries run along a pipe. Tapping a leak closes it. */
export const FindLeaks = () => {
  const [fixed, setFixed] = useState<number[]>([]);
  const left = leaks.length - fixed.length;
  return (
    <Panel title={left ? `Try it: tap ${left === 2 ? 'the two leaks' : 'the last leak'}` : 'Both leaks are fixed'} onReset={fixed.length ? () => setFixed([]) : undefined}>
      <div className="mt-3 flex justify-between text-sm font-semibold text-[#B9C4D0]"><span>Enquiries</span><span>Booked visits</span></div>
      <div className="relative mt-3 h-56">
        <div className="play-3d-pipe" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => <span key={i} className="play-flow" style={{ animationDelay: `${i * -1.2}s` }} />)}
        </div>
        {leaks.map((leak, i) => {
          const done = fixed.includes(i);
          return (
            <div key={leak.before} className="play-3d-pop absolute top-[3.1rem] flex w-36 -translate-x-1/2 flex-col items-center" style={{ left: `${leak.x}%` }}>
              <span className={cn('h-2.5 w-9 rounded-b-md', done ? 'bg-[#0E7C66]' : 'bg-[#E2725B]')} aria-hidden="true" />
              <span className="relative h-14 w-6" aria-hidden="true">{!done && [0, 1, 2].map((d) => <span key={d} className="play-drop" style={{ animationDelay: `${d * -0.55 - i * 0.3}s` }} />)}</span>
              <button type="button" disabled={done} onClick={() => setFixed((now) => [...now, i])} className={cn('flex min-h-11 items-center gap-2 rounded-2xl px-3 text-sm font-bold transition-colors', done ? 'bg-[#0E7C66] text-white' : 'play-hint bg-[#FAF8F3] text-[#0F1B2D] hover:bg-white')}>
                {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Wrench className="h-4 w-4 text-[#B4452F]" aria-hidden="true" />}{done ? leak.after : leak.before}
              </button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};

const samples = [
  { ask: 'How much are clear aligners?', reply: 'Hello! It depends on your teeth, so the dentist checks first. Would a morning or an evening visit suit you?' },
  { ask: 'Are you open on Saturday for implants?', reply: 'Hello! Let me check Saturday’s times for you. What time would suit you best?' },
];

/** Visitors send a test enquiry and watch the example reply arrive. */
export const BuildTest = () => {
  const [sent, setSent] = useState<number | null>(null);
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (sent === null) return;
    setStage(0);
    const timers = [setTimeout(() => setStage(1), 1300), setTimeout(() => setStage(2), 2500)];
    return () => timers.forEach(clearTimeout);
  }, [sent]);
  return (
    <Panel title={sent === null ? 'Try it: send a test enquiry' : stage < 2 ? 'Watch the reply' : 'Tested before patients see it'} onReset={sent !== null ? () => setSent(null) : undefined}>
      <div className="mt-3 flex h-[15.5rem] flex-col justify-end gap-3" aria-live="polite">
        {sent === null ? (
          <div className="play-3d-pop my-auto flex flex-col gap-3">
            {samples.map((s, i) => <button key={s.ask} type="button" onClick={() => setSent(i)} className={cn('min-h-12 rounded-2xl rounded-br-sm bg-[#FAF8F3] px-4 py-3 text-left font-semibold text-[#0F1B2D] hover:bg-white', i === 0 && 'play-hint')}>“{s.ask}”</button>)}
          </div>
        ) : (
          <div key={sent} className="play-3d-pop flex flex-col gap-3">
            <p className="play-in max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-[#2C4059] px-4 py-3 text-white">{samples[sent].ask}</p>
            {stage === 0
              ? <p className="play-dots self-end rounded-2xl rounded-br-sm bg-[#0E7C66] px-4 py-4" aria-label="AI is writing"><span /><span /><span /></p>
              : <p className="play-in max-w-[88%] self-end rounded-2xl rounded-br-sm bg-[#0E7C66] px-4 py-3 text-white"><Sparkles className="mr-1.5 inline h-4 w-4 text-[#F0D98A]" aria-hidden="true" />{samples[sent].reply}</p>}
            <p className={cn('flex items-center gap-2 self-end text-sm font-semibold text-[#F0D98A]', stage === 2 ? 'play-in' : 'invisible')}><Check className="h-4 w-4" aria-hidden="true" />Follow-up reminder set for tomorrow</p>
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-[#B9C4D0]">An example, to show how it works.</p>
    </Panel>
  );
};

const handover = [{ icon: GraduationCap, text: 'Your team is trained' }, { icon: BookOpen, text: 'The guide is written' }, { icon: BarChart3, text: 'The report is shared' }];

/** Ticking the three things turns the key over. */
export const HandOver = () => {
  const [done, setDone] = useState<number[]>([]);
  const all = done.length === handover.length;
  return (
    <Panel title={all ? 'The system is yours to run' : 'Try it: tick each one'} onReset={done.length ? () => setDone([]) : undefined}>
      <div className="mt-3 grid h-[15.5rem] grid-cols-[1fr_6.5rem] items-center gap-4 sm:grid-cols-[1fr_9rem]">
        <div className="space-y-3">
          {handover.map((item, i) => {
            const on = done.includes(i);
            return (
              <button key={item.text} type="button" aria-pressed={on} onClick={() => setDone((now) => (on ? now.filter((x) => x !== i) : [...now, i]))} className={cn('play-3d-pop flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-semibold transition-colors sm:px-4 sm:text-base', on ? 'bg-[#0E7C66] text-white' : 'bg-[#FAF8F3] text-[#0F1B2D] hover:bg-white', !on && done.length === i && 'play-hint')}>
                <item.icon className="h-5 w-5 flex-none" aria-hidden="true" /><span className="flex-1">{item.text}</span>
                <span className={cn('grid h-6 w-6 flex-none place-items-center rounded-full border-2', on ? 'border-white bg-white text-[#0E7C66]' : 'border-[#B9C4D0]')}>{on && <Check className="h-4 w-4" aria-hidden="true" />}</span>
              </button>
            );
          })}
        </div>
        <div className="play-key" aria-hidden="true"><div style={{ transform: `rotateY(${done.length * 120}deg)` }} className={cn(all && 'is-yours')}><KeyRound /></div></div>
      </div>
    </Panel>
  );
};
