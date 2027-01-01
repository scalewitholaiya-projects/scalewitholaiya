'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BRANDS_BUILT, type Built } from '@/content/brands-built';
import { cn } from '@/lib/utils';

// The pictures are small files already, so they go out as they are.
const Shot = ({ shot, first, className }: { shot: Built['shots'][0]; first?: boolean; className?: string }) => (
  <Image src={shot.src} alt={shot.alt} width={1600} height={1200} unoptimized priority={first} loading={first ? undefined : 'lazy'} draggable={false} className={cn('block aspect-[4/3] w-full object-cover', className)} />
);

/** The brands we've made, one board each. A finger, the arrows or a logo moves between them. */
export function BrandsBuilt() {
  const track = useRef<HTMLUListElement>(null);
  const [on, setOn] = useState(0);
  const last = BRANDS_BUILT.length - 1;

  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.at)); }), { root: box, threshold: 0.6 });
    [...box.children].forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  const go = (n: number) => {
    const box = track.current, to = box?.children[n] as HTMLElement | undefined;
    if (!box || !to) return;
    const gap = parseFloat(getComputedStyle(box).scrollPaddingLeft) || 0;
    box.scrollTo({ left: to.offsetLeft - gap, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return (
    <section id="brands" aria-labelledby="brands-title" className="scroll-mt-16 overflow-hidden border-b border-border py-14 sm:py-20">
      <div className="container mx-auto px-6">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-8">
          <div className="max-w-3xl">
            <h2 id="brands-title" className="text-balance text-4xl font-semibold leading-[1.08] sm:text-5xl">These brands have found their look. <span className="text-primary">Yours can be next.</span></h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">Each one is built around the people it serves. The pictures are design mockups.</p>
          </div>
          <div className="hidden shrink-0 gap-2 md:flex">
            <Button type="button" variant="outline" size="icon" className="h-12 w-12 rounded-full" aria-label="Brand before" disabled={on === 0} onClick={() => go(on - 1)}><ArrowLeft /></Button>
            <Button type="button" variant="outline" size="icon" className="h-12 w-12 rounded-full" aria-label="Next brand" disabled={on === last} onClick={() => go(on + 1)}><ArrowRight /></Button>
          </div>
        </div>
        <div className="mx-auto mt-8 hidden max-w-6xl gap-3 lg:grid" style={{ gridTemplateColumns: `repeat(${BRANDS_BUILT.length}, minmax(0, 1fr))` }}>
          {BRANDS_BUILT.map((b, i) => (
            <button key={b.id} type="button" onClick={() => go(i)} aria-label={`Show ${b.name}`} aria-current={i === on ? 'true' : undefined} style={{ backgroundColor: b.ground }}
              className={cn('grid h-[4.5rem] place-items-center rounded-xl ring-offset-background transition-[box-shadow,opacity] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', i === on ? 'ring-2 ring-primary ring-offset-2' : 'opacity-75 hover:opacity-100')}>
              <Image src={b.logo.src} alt="" width={b.logo.w} height={b.logo.h} unoptimized className="h-auto" style={{ width: b.logo.width }} />
            </button>
          ))}
        </div>
      </div>

      <ul ref={track} tabIndex={0} aria-label="Brands we’ve built" className="relative mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-6 pb-4 [scroll-padding-inline:1.5rem] [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:gap-6 xl:px-[calc((100vw-72rem)/2)] xl:[scroll-padding-inline:calc((100vw-72rem)/2)] [&::-webkit-scrollbar]:hidden">
        {BRANDS_BUILT.map((b, i) => (
          <li key={b.id} data-at={i} className="w-[86vw] shrink-0 snap-start md:w-[calc(100vw-7rem)] xl:w-[68rem]">
            <figure>
              <div className="grid overflow-hidden rounded-2xl border border-border shadow-xl md:grid-cols-[1.7fr_1fr]">
                <Shot shot={b.shots[0]} first={i === 0} className="order-2 h-full md:order-1" />
                <div className="contents md:order-2 md:flex md:flex-col">
                  <div className="relative order-1 flex min-h-32 flex-1 flex-col items-center justify-center gap-5 py-8 md:min-h-0" style={{ backgroundColor: b.ground }}>
                    <Image src={b.logo.src} alt={`${b.name} logo`} width={b.logo.w} height={b.logo.h} unoptimized className="h-auto" style={{ width: b.logo.width }} />
                    {b.before && <span className="flex items-center gap-2 rounded-lg bg-white py-1.5 pl-2 pr-3 text-xs font-medium text-[#0F1B2D] lg:absolute lg:bottom-3 lg:left-3"><Image src={b.before.src} alt="Our old logo, an arrow in a circle" width={b.before.w} height={b.before.h} unoptimized className="h-7 w-auto" />Before</span>}
                  </div>
                  <Shot shot={b.shots[1]} className="order-3" />
                </div>
              </div>
              <figcaption className="mt-5 max-w-2xl pr-4"><p className="font-display text-2xl font-semibold sm:text-3xl">{b.name}</p><p className="mt-1 leading-relaxed text-muted-foreground">{b.line}</p></figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex justify-center lg:hidden">
        {BRANDS_BUILT.map((b, i) => <button key={b.id} type="button" onClick={() => go(i)} aria-label={`Show ${b.name}`} aria-current={i === on ? 'true' : undefined} className="grid h-11 w-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><span className={cn('block h-2.5 rounded-full transition-all', i === on ? 'w-7 bg-primary' : 'w-2.5 bg-muted-foreground/40')} /></button>)}
      </div>
    </section>
  );
}
