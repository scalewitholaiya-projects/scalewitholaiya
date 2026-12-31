'use client';

import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { BarChart3, BookOpen, Check, GraduationCap, RotateCcw, Sparkles, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Bracket, ImplantBuild, Pearl, toothFace } from './dental/Drawings';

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
          {onReset && <button type="button" onClick={onReset} className="flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[#B9C4D0] hover:text-white"><RotateCcw className="h-4 w-4" aria-hidden="true" />Start again</button>}
        </div>
        {children}
      </div>
    </div>
  );
};

const leaks = [{ x: 25, before: 'Slow reply', after: 'Fast reply' }, { x: 75, before: 'No follow-up', after: 'Followed up' }];
// Nine teeth from the front, on the curve of a smile. The brackets on the third and the seventh are loose.
const LOOSE = [2, 6];
const teeth = (['premolar', 'premolar', 'canine', 'incisor', 'incisor', 'incisor', 'canine', 'premolar', 'premolar'] as const).map((kind, i) => {
  const x = i * 50, far = (x - 200) / 200;
  return { x, y: 26 - far * far * 16, d: toothFace(kind, [48, 49, 51, 48, 54, 48, 51, 49, 48][i], [68, 72, 84, 78, 86, 78, 84, 72, 68][i]) };
});
const hold = (i: number) => teeth[i].y + 40;
/** The wire between two teeth, by way of those in between. */
const wire = (from: number, to: number) => `M${teeth.slice(from, to + 1).map((t, i) => `${t.x} ${hold(from + i)}`).join('L')}`;
const stretches = [wire(0, 2), wire(2, 6), wire(6, 8)];

/** Enquiries run along the wire of a set of braces. Fixing a loose bracket stops them slipping off. */
export const FindLeaks = () => {
  const [fixed, setFixed] = useState<number[]>([]);
  const left = leaks.length - fixed.length;
  // Fewer enquiries get past each loose bracket.
  const lost = [0, Number(!fixed.includes(0)), left];
  return (
    <Panel title={left ? `Try it: tap ${left === 2 ? 'the two loose brackets' : 'the last loose bracket'}` : 'Every enquiry gets through'} onReset={fixed.length ? () => setFixed([]) : undefined}>
      <div className="mt-3 flex justify-between text-sm font-semibold text-[#B9C4D0]"><span>Enquiries</span><span>Booked visits</span></div>
      <div className="relative mx-auto mt-2 h-[14.5rem] max-w-[27rem]">
        <svg viewBox="-12 0 424 150" className="play-smile" aria-hidden="true">
          <Pearl id="play-pearl" />
          {teeth.map((t, i) => <path key={i} d={t.d} transform={`translate(${t.x} ${t.y})`} fill="url(#play-pearl)" />)}
          {stretches.map((d, i) => <path key={i} d={d} fill="none" stroke="#C9A227" strokeWidth="3.5" strokeLinejoin="round" />)}
          {stretches.map((d, i) => <path key={i} d={d} className="play-beads" strokeDasharray={`0 ${[48, 96, 192][lost[i]]}`} />)}
          {teeth.map((t, i) => {
            const at = LOOSE.indexOf(i), open = at >= 0 && !fixed.includes(at);
            return (
              <g key={i} transform={`translate(${t.x} ${hold(i)})`}>
                {open && <g className="play-slips">{[0, 1, 2].map((n) => <circle key={n} r="5" style={{ animationDelay: `${n * -0.55 - at * 0.3}s` }} />)}</g>}
                <g className={cn('play-bracket', open && 'is-loose')}><g transform="scale(1.5)"><Bracket tie={open ? '#E2725B' : at >= 0 ? '#7FD8BE' : '#0E7C66'} /></g></g>
              </g>
            );
          })}
        </svg>
        {leaks.map((leak, i) => {
          const done = fixed.includes(i);
          return (
            <button key={leak.before} type="button" disabled={done} onClick={() => setFixed((now) => [...now, i])} style={{ left: `${leak.x}%` }} className={cn('play-3d-pop absolute bottom-0 flex min-h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-2xl px-3 text-sm font-bold transition-colors', done ? 'bg-[#0E7C66] text-white' : 'play-hint bg-[#FAF8F3] text-[#0F1B2D] hover:bg-white')}>
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Wrench className="h-4 w-4 text-[#B4452F]" aria-hidden="true" />}{done ? leak.after : leak.before}
            </button>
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

/** One enquiry on its way along the wire, a bracket at a time. */
const Track = ({ at }: { at: number }) => (
  <div className="play-track" aria-hidden="true">
    <span className="play-track-wire" style={{ transform: `scaleX(${Math.max(0, at - 1) / 2})` }} />
    {['Asked', 'Answered', 'Follow-up set'].map((name, i) => <span key={name} className={cn('play-track-stop', at > i && 'is-on')}><span className="bracket" />{name}</span>)}
  </div>
);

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
      <Track at={sent === null ? 0 : stage + 1} />
      <div className="mt-3 flex h-[14.5rem] flex-col justify-end gap-3" aria-live="polite">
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

/** Ticking the three things builds an implant: the post, the joint, then the crown. */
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
        <ImplantBuild built={done.length} />
      </div>
    </Panel>
  );
};
