'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MessageCircleQuestion, Star } from 'lucide-react';
import { onHomepage, siteReviews, topics, type Review, type Topic } from '@/content/reviews';
import { loadReviews } from '@/lib/reviews';
import { useAutoStep } from '@/hooks/use-auto-step';
import { cn } from '@/lib/utils';

/** Starts with the website's own reviews, then adds any from the admin. */
export function useReviews(): Review[] {
  const [reviews, setReviews] = useState(siteReviews);
  useEffect(() => { loadReviews().then(setReviews).catch(() => {}); }, []);
  return reviews.filter((r) => !r.hidden);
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

/** The Reviews page shows everything. The homepage shows a few, plus any the owner adds later. */
const ReviewWall = ({ home = false }: { home?: boolean }) => {
  const every = useReviews();
  const reviews = home ? every.filter(onHomepage) : every;
  const calm = useReducedMotion();
  const [topic, setTopic] = useState<Topic | null>(null);
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(8000);
  const [way, setWay] = useState(1);

  const list = topic ? reviews.filter((r) => r.topics.includes(topic)) : reviews;
  if (!list.length) return null;
  const at = ((step % list.length) + list.length) % list.length;
  const review = list[at];
  const move = (by: number) => { setWay(by); choose((n) => n + by); };
  const pick = (next: Topic | null) => { setTopic(next); setWay(1); choose(0); };

  return (
    <div ref={ref} className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
      <div>
        <p className="flex items-center gap-2 font-semibold"><MessageCircleQuestion className="h-5 w-5 text-primary" aria-hidden="true" />What would you like to know?</p>
        <div className="mt-4 flex flex-wrap gap-2 lg:flex-col" role="group" aria-label="Choose a question">
          {[{ id: null, question: 'Show me everything' }, ...topics].map((t) => {
            const count = t.id ? reviews.filter((r) => r.topics.includes(t.id as Topic)).length : reviews.length;
            if (!count) return null;
            return (
              <button key={t.question} type="button" aria-pressed={topic === t.id} onClick={() => pick(t.id)} className={cn('flex min-h-11 items-center justify-between gap-3 rounded-full border px-4 py-2 text-left text-sm font-semibold transition-colors lg:px-5 lg:py-3 lg:text-base', topic === t.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary')}>
                {t.question}<span className="lining-nums text-xs opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-w-0">
        <div className="review-3d">
          {list.length > 2 && <span className="review-3d-behind is-far" aria-hidden="true" />}
          {list.length > 1 && <span className="review-3d-behind" aria-hidden="true" />}
          <AnimatePresence initial={false} mode="popLayout" custom={way}>
            <motion.article
              key={`${topic}-${review.id}`}
              className="review-3d-card"
              drag={list.length > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 70) move(info.offset.x < 0 ? 1 : -1); }}
              custom={way}
              variants={{
                enter: { opacity: 0, y: calm ? 0 : -24, scale: calm ? 1 : 0.94 },
                show: { opacity: 1, y: 0, x: 0, scale: 1, rotate: 0 },
                leave: (dir: number) => ({ opacity: 0, x: calm ? 0 : dir * -260, rotate: calm ? 0 : dir * -9 }),
              }}
              initial="enter" animate="show" exit="leave"
              transition={{ duration: calm ? 0 : 0.45, ease: [0.3, 0.8, 0.3, 1] }}
            >
              <div className="flex items-center justify-between gap-3 text-sm text-[#55606E]">
                <span className="flex flex-wrap gap-1.5">{topics.filter((t) => review.topics.includes(t.id)).map((t) => <span key={t.id} className="rounded-full bg-[#0E7C66]/10 px-3 py-1 text-xs font-semibold text-[#0B6353]">{t.short}</span>)}</span>
                {review.rating && <Stars rating={review.rating} />}
              </div>
              <div className="my-4 flex min-h-0 flex-1 overflow-y-auto"><Quote review={review} className={cn('my-auto leading-relaxed', review.quote.length < 130 ? 'font-display text-2xl sm:text-3xl' : review.quote.length < 260 ? 'text-lg sm:text-xl' : 'text-base sm:text-lg')} /></div>
              <div className="flex items-center gap-3 border-t border-[#E4DFD2] pt-4">
                <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#0F1B2D] font-display text-lg font-semibold text-[#C9A227]" aria-hidden="true">{review.name.replace(/^[^\p{L}]+/u, '').charAt(0)}</span>
                <div className="min-w-0"><p className="font-semibold">{review.name}</p>{review.title && <p className="text-sm text-[#55606E]">{review.title}</p>}</div>
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
        {list.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button type="button" onClick={() => move(-1)} aria-label="Previous review" className="grid h-12 w-12 place-items-center rounded-full border border-border bg-card transition-colors hover:border-primary"><ArrowLeft className="h-5 w-5" /></button>
            <span className="min-w-20 text-center text-sm lining-nums text-muted-foreground">{at + 1} of {list.length}</span>
            <button type="button" onClick={() => move(1)} aria-label="Next review" className="grid h-12 w-12 place-items-center rounded-full border border-border bg-card transition-colors hover:border-primary"><ArrowRight className="h-5 w-5" /></button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewWall;
