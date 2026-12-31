'use client';

import type { PointerEvent } from 'react';
import Link from 'next/link';
import { Gem, MessageSquareQuote, Scale, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlignerShape } from './dental/Drawings';
import { useAutoStep } from '@/hooks/use-auto-step';
import { cn } from '@/lib/utils';

// Listed from the top layer of the stack to the bottom one.
const principles = [
  { name: 'Trust', icon: ShieldCheck, text: 'Your data, access and money are handled with care.' },
  { name: 'Truthfulness', icon: MessageSquareQuote, text: 'No inflated promises, fake results or false deadlines.' },
  { name: 'Fairness', icon: Scale, text: 'Clear scope and clear prices.' },
  { name: 'Excellence', icon: Gem, text: 'Every system is tested, documented and handed over properly.' },
];
const COUNT = principles.length;

/** How we work: four principles as a set of clear aligners, one tray on another. Choosing one lifts its tray. */
const Vision = () => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(3600);
  const active = step % COUNT;

  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ly', `${((e.clientX - box.left) / box.width - 0.5) * -26}deg`);
    e.currentTarget.style.setProperty('--lx', `${((e.clientY - box.top) / box.height - 0.5) * -10}deg`);
  };
  const rest = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.style.removeProperty('--ly'); e.currentTarget.style.removeProperty('--lx'); };

  return (
    <section id="how-we-work" className="ambient py-20 md:py-28">
      <div ref={ref} className="container mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <div className="stack-3d order-last lg:order-first" aria-hidden="true" onPointerMove={lean} onPointerLeave={rest}>
          <div className="stack-3d-beam" />
          <AlignerShape id="tray" />
          <div className="stack-3d-body">
            <div className="stack-3d-base" />
            {principles.map((p, i) => (
              <button key={p.name} type="button" tabIndex={-1} onClick={() => choose(i)} className={cn('stack-3d-slab', active === i && 'is-on')} style={{ '--level': COUNT - 1 - i, '--lift': i < active ? 1.5 : i === active ? 0.75 : 0 } as React.CSSProperties}>
                <svg className="stack-3d-tray" viewBox="-40 -40 80 72">
                  {[6, 5, 4, 3, 2, 1].map((n) => <use key={n} href="#tray" x="-40" y="-40" width="80" height="72" className="is-side" transform={`translate(${-0.2 * n} ${0.62 * n})`} />)}
                  <use href="#tray" x="-40" y="-40" width="80" height="72" className="is-top" />
                  <use href="#tray-teeth" x="-40" y="-40" width="80" height="72" className="is-teeth" />
                </svg>
                <p.icon className="stack-3d-icon" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">How We Work</h2>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">I’m a Muslim, and my faith shapes how I do business. Here’s what that means for you.</p>
          <ul className="mt-8 space-y-2">
            {principles.map((p, i) => (
              <li key={p.name}>
                <button type="button" aria-pressed={active === i} onClick={() => choose(i)} className={cn('glow flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-colors', active === i ? 'border-primary/60 bg-primary/10' : 'border-transparent hover:bg-muted/50')}>
                  <span className={cn('grid h-11 w-11 flex-none place-items-center rounded-xl transition-colors', active === i ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary')}><p.icon className="h-5 w-5" aria-hidden="true" /></span>
                  <span><span className="block font-display text-2xl font-semibold leading-tight">{p.name}</span><span className="mt-0.5 block text-muted-foreground">{p.text}</span></span>
                </button>
              </li>
            ))}
          </ul>
          <Button size="lg" asChild className="mt-8"><Link href="#contact">Work With Me</Link></Button>
        </div>
      </div>
    </section>
  );
};

export default Vision;
