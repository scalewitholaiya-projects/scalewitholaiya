'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { ArrowRight, CalendarCheck, ClipboardList, Clock, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BOOKING_LINK } from '@/content/booking';
import { MAIN, OTHER } from '@/content/tool-state';
import { useAutoStep } from '@/hooks/use-auto-step';
import { trackClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { BrandWord } from './brand/BrandMark';
import NetField from './NetField';
import { SmileRow } from './dental/Drawings';

// The 3D part loads after the words, so the page still opens quickly on a phone.
const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false });

const jobs = [
  { name: 'Answer', icon: MessageCircle, title: 'Answer quickly', text: 'AI replies with answers you’ve approved, even after hours.' },
  { name: 'Track', icon: ClipboardList, title: 'Track every enquiry', text: 'Names, treatments and next steps sit in one place.' },
  { name: 'Follow up', icon: Clock, title: 'Follow up on time', text: 'Messages go out until people book or say no.' },
  { name: 'Book', icon: CalendarCheck, title: 'Book the visit', text: 'Your team steps in when someone is ready to come in.' },
];
const COUNT = jobs.length;
const icons = [
  'M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5zM8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01',
  'M9 3h6v4H9zM15 5h4v16H5V5h4M9 12h6M9 16h6',
  'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3.5 2',
  'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
];

const Hero = () => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(4200);
  const [ready, setReady] = useState(false);
  const { resolvedTheme } = useTheme();
  const active = ((step % COUNT) + COUNT) % COUNT;
  const job = jobs[active];

  /** Turn the short way round. */
  const goTo = (i: number) => choose((now) => {
    const move = (((i - now) % COUNT) + COUNT) % COUNT;
    return now + (move > COUNT / 2 ? move - COUNT : move);
  });

  return (
    <section className="top-band relative isolate overflow-hidden">
      <div className="hero-3d-light" aria-hidden="true" />
      <div className="absolute inset-0 -z-10" aria-hidden="true"><NetField /></div>
      <BrandWord className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 mx-auto w-[96vw] translate-y-[12%] text-foreground/[0.035]" />
      <div className="container mx-auto grid items-center gap-4 px-6 pb-14 pt-28 lg:min-h-[max(100svh,46rem)] lg:grid-cols-[1fr_1.1fr] lg:pb-16 lg:pt-24">
        <div className="hero-3d-words relative z-10 min-w-0">
          <span className="inline-flex max-w-[17.5rem] items-center gap-2.5 rounded-3xl bg-foreground/5 px-4 py-1.5 text-[0.8rem] font-medium sm:max-w-none sm:text-sm ring-1 ring-inset ring-foreground/15">
            <span className="h-2 w-2 flex-none rounded-full bg-[#C9A227]" />For dental practice owners in Dubai, the UAE and Saudi Arabia
          </span>
          <h1 className="mt-6 text-[2.9rem] font-semibold leading-[0.98] sm:text-6xl xl:text-7xl">
            Stop losing <span className="font-accent font-medium italic text-primary">braces, aligner and implant</span> enquiries.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">
            We set up a system in your practice that answers every braces, aligner and implant enquiry quickly, and follows up until they book or say no.
          </p>
          {/* The check is for people who have just met us. The call is for people who already know us, so it is quieter. */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="h-14 px-7 text-base font-semibold" onClick={() => trackClick('hero_lost_patient_check')}>
              <a href={`/${MAIN}`}>See what last month cost you<ArrowRight className="h-5 w-5" aria-hidden="true" /></a>
            </Button>
            <Button asChild variant="outline" className="h-11 bg-transparent px-5 text-sm font-semibold" onClick={() => trackClick('hero_growth_call')}>
              <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer"><CalendarCheck className="h-4 w-4" aria-hidden="true" />Book a Growth Call</a>
            </Button>
          </div>
          <p className="mt-3 text-sm text-soft">The check is free and takes two minutes. You see your number before we ask who you are.</p>
          <p className="mt-2 text-sm text-soft">Not a dentist? <a href={`/${OTHER}`} onClick={() => trackClick('hero_lost_customer_check')} className="inline-block py-1 font-semibold text-foreground underline decoration-[#C9A227] decoration-2 underline-offset-4 hover:text-primary">Start here</a></p>
          <p className="mt-8 font-display text-2xl font-semibold">Practical AI. <span className="font-accent font-medium italic text-primary">Principled growth.</span></p>
        </div>

        <div ref={ref} className="relative min-w-0">
          <div className={cn('hero-3d', ready && 'is-ready')} aria-hidden="true">
            <SmileRow className="hero-3d-flat" />
            <HeroScene step={step} light={resolvedTheme !== 'dark'} icons={icons} onTurn={(by) => choose((now) => now + by)} onPick={goTo} onReady={() => setReady(true)} />
          </div>
          <div className="relative z-10 mx-auto max-w-md">
            <div key={active} className="hero-3d-caption min-h-[5.75rem] text-center">
              <p className="font-display text-3xl font-semibold">{job.title}</p>
              <p className="mt-1 text-soft">{job.text}</p>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-1 rounded-full border border-foreground/15 bg-foreground/5 p-1 backdrop-blur" role="group" aria-label="See how AI helps at each step">
              {jobs.map((j, i) => (
                <button key={j.name} type="button" aria-pressed={active === i} onClick={() => goTo(i)} className={cn('flex min-h-11 items-center justify-center gap-1.5 rounded-full px-1 text-sm font-semibold transition-colors', active === i ? 'bg-primary text-primary-foreground' : 'text-soft hover:bg-foreground/10')}>
                  <j.icon className="hidden h-4 w-4 sm:block" aria-hidden="true" />{j.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
