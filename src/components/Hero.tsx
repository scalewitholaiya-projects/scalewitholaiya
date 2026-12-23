'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { BadgeCheck, Clock, MessageCircle, Sparkles, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAutoStep } from '@/hooks/use-auto-step';
import { trackClick } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { BrandMark, BrandWord } from './brand/BrandMark';

// The 3D part loads after the words, so the page still opens quickly on a phone.
const HeroScene = dynamic(() => import('./HeroScene'), { ssr: false });

const jobs = [
  { name: 'Attract', icon: UserPlus, title: 'Attract more customers', text: 'A clear offer and a simple way for people to reach you.' },
  { name: 'Reply', icon: MessageCircle, title: 'Answer every enquiry', text: 'AI helps you reply fast, in your own voice, even after hours.' },
  { name: 'Follow up', icon: Clock, title: 'Follow up on time', text: 'Reminders and messages go out, so nobody is forgotten.' },
  { name: 'Close', icon: BadgeCheck, title: 'Close more sales', text: 'You step in when a customer is ready to talk or buy.' },
];
const COUNT = jobs.length;
const icons = [
  'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M19 8v6M22 11h-6',
  'M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5zM8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01',
  'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3.5 2',
  'M20 6 9 17l-5-5',
];

const Hero = () => {
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(4200);
  const [ready, setReady] = useState(false);
  const active = ((step % COUNT) + COUNT) % COUNT;
  const job = jobs[active];

  /** Turn the short way round. */
  const goTo = (i: number) => choose((now) => {
    const move = (((i - now) % COUNT) + COUNT) % COUNT;
    return now + (move > COUNT / 2 ? move - COUNT : move);
  });

  return (
    <section className="dark relative isolate overflow-hidden bg-[#0F1B2D] text-white">
      <div className="hero-3d-light" aria-hidden="true" />
      <BrandWord className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 mx-auto w-[96vw] translate-y-[12%] text-[rgba(250,248,243,0.035)]" />
      <div className="container mx-auto grid items-center gap-4 px-6 pb-14 pt-28 lg:min-h-[max(100svh,46rem)] lg:grid-cols-[1fr_1.1fr] lg:pb-16 lg:pt-24">
        <div className="hero-3d-words relative z-10 min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-1 text-sm font-medium ring-1 ring-inset ring-white/15">
            <span className="h-2 w-2 rounded-full bg-[#C9A227]" />AI Business Growth Strategist &amp; Educator
          </span>
          <h1 className="mt-6 text-6xl font-semibold leading-[0.95] sm:text-7xl lg:text-6xl xl:text-7xl 2xl:text-8xl">
            Practical AI.
            <span className="mt-2 block font-accent font-medium italic text-[#C9A227]">Principled growth.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#D5DCE4]">
            I help service businesses use AI to attract more customers, answer every enquiry, follow up automatically and close more sales, without you becoming an AI expert.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-14 px-7 text-base font-semibold" onClick={() => trackClick('hero_book_session')}>
              <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer"><Sparkles className="h-5 w-5" aria-hidden="true" />Book a Growth Call</a>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-14 border-white/40 bg-transparent px-7 text-base text-white hover:bg-white/10"><a href="/offer">Build Your Offer Free</a></Button>
          </div>
        </div>

        <div ref={ref} className="relative min-w-0">
          <div className={cn('hero-3d', ready && 'is-ready')} aria-hidden="true">
            <BrandMark className="hero-3d-flat" arrowClassName="fill-[#C9A227]" title="" />
            <HeroScene step={step} icons={icons} onTurn={(by) => choose((now) => now + by)} onPick={goTo} onReady={() => setReady(true)} />
          </div>
          <div className="relative z-10 mx-auto max-w-md">
            <div key={active} className="hero-3d-caption min-h-[5.75rem] text-center">
              <p className="font-display text-3xl font-semibold">{job.title}</p>
              <p className="mt-1 text-[#D5DCE4]">{job.text}</p>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-1 rounded-full border border-white/15 bg-white/5 p-1 backdrop-blur" role="group" aria-label="See how AI helps at each step">
              {jobs.map((j, i) => (
                <button key={j.name} type="button" aria-pressed={active === i} onClick={() => goTo(i)} className={cn('flex min-h-11 items-center justify-center gap-1.5 rounded-full px-1 text-sm font-semibold transition-colors', active === i ? 'bg-[#C9A227] text-[#0F1B2D]' : 'text-[#D5DCE4] hover:bg-white/10')}>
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
