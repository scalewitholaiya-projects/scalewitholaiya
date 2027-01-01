'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { seriesList } from '@/content/series';
import { cn } from '@/lib/utils';
import SeriesArt from './SeriesArt';

/** The four series, one at a time. It moves on by itself until the visitor picks one. */
const SeriesPlaybook = () => {
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (picked || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setActive((i) => (i + 1) % seriesList.length), 5500);
    return () => clearInterval(timer);
  }, [picked]);

  const series = seriesList[active];

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">What Still Follows You Home?</h2>
        <p className="mt-5 text-lg text-muted-foreground">The messages. The prices. The follow-up you meant to send. Each series takes one of those jobs off your evenings in its own way. Pick one to see what it’s about.</p>
        <div className="mt-8 space-y-2">
          {seriesList.map((s, i) => (
            <button key={s.slug} type="button" aria-pressed={active === i} onClick={() => { setActive(i); setPicked(true); }} className={cn('flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition-colors', active === i ? 'bg-primary/10' : 'hover:bg-muted')}>
              <span className={cn('h-8 w-1 flex-shrink-0 rounded-full transition-colors', active === i ? 'bg-primary' : 'bg-border')} />
              <span className={cn('font-medium', active === i ? 'text-foreground' : 'text-muted-foreground')}>{s.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
        <SeriesArt name={series.slug} className="aspect-[8/5] w-full" />
        <div className="p-6 md:p-8 lg:min-h-[15.5rem]">
          <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{series.title}</h3>
          <p className="mt-3 leading-relaxed text-muted-foreground">{series.intro}</p>
          <Link href={`/diary/${series.slug}`} className="mt-5 inline-flex items-center font-medium text-primary hover:underline">
            About this series <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SeriesPlaybook;
