'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import { onHomepage, siteReviews, type Review } from '@/content/reviews';
import { loadReviews } from '@/lib/reviews';
import { cn } from '@/lib/utils';
import { Bracket, Pearl, toothFace } from './dental/Drawings';
import { edgeOf, frameOf, onScreen, onWire, rowOf, slideFor, type Frame } from './dental/row';

// The 3D part loads when the reviews are close, and the flat drawing shows until then.
const ReviewArch = dynamic(() => import('./dental/ReviewArch'), { ssr: false });
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Starts with the website's own reviews, then adds any from the admin. */
export function useReviews(): Review[] {
  const [reviews, setReviews] = useState(siteReviews);
  useEffect(() => { loadReviews().then(setReviews).catch(() => {}); }, []);
  return useMemo(() => reviews.filter((r) => !r.hidden), [reviews]);
}

export const Stars = ({ rating }: { rating: number }) => (
  <span className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn('h-4 w-4', n <= rating ? 'fill-[#C9A227] text-[#C9A227]' : 'text-current opacity-30')} aria-hidden="true" />)}
  </span>
);

/** The review word for word, with the key words marked. */
export const Quote = ({ review, className }: { review: Review; className?: string }) => {
  const at = review.highlight ? review.quote.indexOf(review.highlight) : -1;
  if (at < 0) return <p className={className}>“{review.quote}”</p>;
  const end = at + review.highlight.length;
  return <p className={className}>“{review.quote.slice(0, at)}<mark className="review-mark">{review.quote.slice(at, end)}</mark>{review.quote.slice(end)}”</p>;
};

type Lines = { width: number; height: number; into: string; out: string; thread: string };
const n = (v: number) => v.toFixed(1);

/** The Reviews page shows everything. The homepage shows a few, plus any the owner adds later. */
const ReviewWall = ({ home = false }: { home?: boolean }) => {
  const every = useReviews();
  const reviews = useMemo(() => (home ? every.filter(onHomepage) : every), [every, home]);
  const teeth = useMemo(() => rowOf(reviews.length), [reviews.length]);
  const { resolvedTheme } = useTheme();
  const [chosen, setChosen] = useState(0);
  const [way, setWay] = useState(1);
  const [frame, setFrame] = useState<Frame>(() => frameOf(teeth, 1200, 300));
  const [lines, setLines] = useState<Lines | null>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const arch = useRef<HTMLDivElement>(null), tray = useRef<HTMLDivElement>(null), buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null), swiped = useRef(false);
  const count = reviews.length, at = Math.min(chosen, count - 1);

  const go = useCallback((next: number, focus = false) => {
    const to = ((next % count) + count) % count;
    setWay(next < at ? -1 : 1);
    setChosen(to);
    if (focus) buttons.current[to]?.focus({ preventScroll: true });
  }, [at, count]);

  // Measures the row, then draws one gold line from the section above, through every bracket, to the section below.
  useBeforePaint(() => {
    const box = arch.current, card = tray.current, section = box?.closest<HTMLElement>('section');
    if (!box || !card || !section) return;
    const measure = () => {
      // Offsets, not screen positions, because the section may still be moving into place.
      const w = section.offsetWidth, h = section.offsetHeight, left = box.offsetLeft, top = box.offsetTop;
      if (!box.offsetWidth) return;
      const f = frameOf(teeth, box.offsetWidth, box.offsetHeight), mid = w / 2, side = Math.max(6, w * 0.02), turn = left - side, r = w - side;
      setFrame(f);
      const y = top + onScreen(onWire(edgeOf(f), f), f).y;
      const tooth = onScreen(onWire(teeth[at].at - slideFor(teeth, at, f), f), f), x = tooth.x + left;
      const from = top + tooth.y + teeth[at].height * 0.62 * f.scale + 8, to = card.offsetTop + 4;
      const land = Math.max(card.offsetLeft + 44, Math.min(card.offsetLeft + card.offsetWidth - 44, x));
      setLines({
        width: w, height: h,
        into: `M${n(mid)} 0C${n(mid)} 34 ${n(mid - 30)} 40 ${n(mid - 70)} 40H${n(side + turn)}Q${n(side)} 40 ${n(side)} ${n(40 + turn)}V${n(y - turn)}Q${n(side)} ${n(y)} ${n(side + turn)} ${n(y)}`,
        out: `M${n(r - turn)} ${n(y)}Q${n(r)} ${n(y)} ${n(r)} ${n(y + turn)}V${n(h - 40 - turn)}Q${n(r)} ${n(h - 40)} ${n(r - turn)} ${n(h - 40)}H${n(mid + 70)}C${n(mid + 30)} ${n(h - 40)} ${n(mid)} ${n(h - 34)} ${n(mid)} ${n(h)}`,
        thread: `M${n(x)} ${n(from)}C${n(x)} ${n((from + to) / 2)} ${n(land)} ${n((from + to) / 2)} ${n(land)} ${n(to)}`,
      });
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(section); sizes.observe(card);
    return () => sizes.disconnect();
  }, [teeth, at]);

  useEffect(() => {
    if (!arch.current) return;
    const watcher = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); watcher.disconnect(); } }, { rootMargin: '500px 0px' });
    watcher.observe(arch.current);
    return () => watcher.disconnect();
  }, []);

  if (!count) return null;
  const slide = slideFor(teeth, at, frame);
  const spots = teeth.map((t) => { const p = onWire(t.at - slide, frame); return { ...t, turn: p.turn, ...onScreen(p, frame) }; });
  const flatWire = Array.from({ length: 81 }, (_, i) => { const p = onScreen(onWire(edgeOf(frame) * (i / 40 - 1), frame), frame); return `${n(p.x)} ${n(p.y)}`; });

  const keys = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: count - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to, true);
  };
  // A swipe on the teeth or the card. The page still scrolls up and down as usual.
  const swipe = {
    onPointerDown: (e: PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; swiped.current = false; },
    onPointerUp: (e: PointerEvent) => {
      const from = start.current; start.current = null;
      if (!from || (e.pointerType === 'mouse' && window.getSelection()?.toString())) return;
      const x = e.clientX - from.x;
      if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(e.clientY - from.y) * 1.4) { swiped.current = true; go(at + (x < 0 ? 1 : -1)); }
    },
    onPointerCancel: () => { start.current = null; },
  };

  return (
    <>
      {lines && (
        <svg className="review-wires" width={lines.width} height={lines.height} aria-hidden="true">
          <defs><linearGradient id="review-gold" gradientUnits="userSpaceOnUse" x1="0" x2="60" y1="0" y2="60" spreadMethod="reflect"><stop offset="0" stopColor="#A8861B" /><stop offset=".5" stopColor="#E3C659" /><stop offset="1" stopColor="#A8861B" /></linearGradient></defs>
          <path d={lines.into} /><path d={lines.out} />
          <path key={at} d={lines.thread} className="review-thread" pathLength="1" />
        </svg>
      )}

      <div ref={arch} className={cn('review-arch', ready && 'is-ready')} {...swipe}>
        <svg className="review-arch-flat" viewBox={`0 0 ${n(frame.width)} ${n(frame.height)}`} aria-hidden="true">
          <Pearl id="review-pearl" />
          {spots.map((t, i) => <path key={i} d={toothFace(t.kind, t.width, t.height)} fill="url(#review-pearl)" transform={`translate(${n(t.x)} ${n(t.y)}) scale(${(frame.scale * t.near * (i === at ? 1.2 : 1)).toFixed(3)}) translate(0 ${n(-t.height / 2)}) scale(${Math.max(0.35, Math.cos(t.turn)).toFixed(2)} 1)`} />)}
          <path d={`M${flatWire.join('L')}`} fill="none" stroke="#C9A227" strokeWidth="3" />
          {spots.map((t, i) => <g key={i} transform={`translate(${n(t.x)} ${n(t.y)}) scale(${(frame.scale * t.near * 0.36 * (i === at ? 1.2 : 1)).toFixed(3)})`}><Bracket tie={i === at ? '#C9A227' : undefined} /></g>)}
        </svg>
        {near && <ReviewArch teeth={teeth} at={at} light={resolvedTheme !== 'dark'} onReady={() => setReady(true)} />}
        <div role="group" aria-label="Choose a review" onKeyDown={keys}>
          {spots.map((t, i) => (
            <button
              key={reviews[i].id} ref={(el) => { buttons.current[i] = el; }} type="button" tabIndex={i === at ? 0 : -1} aria-pressed={i === at} title={reviews[i].name}
              aria-label={`Read the review from ${reviews[i].name}`} onClick={() => { if (!swiped.current) go(i); }} className="review-tooth"
              style={{ left: t.x, top: t.y, width: t.width * frame.scale * t.near, height: Math.max(48, (t.height + 2) * frame.scale * t.near), visibility: t.x < -20 || t.x > frame.width + 20 ? 'hidden' : undefined }}
            />
          ))}
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div ref={tray} className="review-tray mx-auto max-w-3xl" {...swipe}>
          <div className="review-tray-card" aria-live="polite">
            {reviews.map((review, i) => (
              <article key={review.id} className={cn('review-words', i === at && 'is-on')} style={{ '--from': `${way * 26}px` } as React.CSSProperties} aria-hidden={i !== at}>
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0"><p className="font-display text-2xl font-semibold leading-tight">{review.name}</p>{review.title && <p className="text-sm text-quiet">{review.title}</p>}</div>
                  {review.rating && <Stars rating={review.rating} />}
                </div>
                <div className="my-auto pt-5"><Quote review={review} className={cn('leading-relaxed text-soft', review.quote.length < 130 ? 'font-display text-2xl text-foreground sm:text-3xl' : 'text-lg')} /></div>
              </article>
            ))}
          </div>
        </div>
        {count > 1 && (
          <div className="mt-7 flex items-center justify-center gap-4">
            <button type="button" onClick={() => go(at - 1)} aria-label="Previous review" className="review-step"><ArrowLeft className="h-5 w-5" /></button>
            <span className="min-w-20 text-center text-sm lining-nums text-quiet">{at + 1} of {count}</span>
            <button type="button" onClick={() => go(at + 1)} aria-label="Next review" className="review-step"><ArrowRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
    </>
  );
};

export default ReviewWall;
