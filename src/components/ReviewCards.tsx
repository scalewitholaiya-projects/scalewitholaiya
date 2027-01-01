'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAutoStep } from '@/hooks/use-auto-step';
import { cn } from '@/lib/utils';
import { Quote, Stars, useReviews } from './ReviewWall';

const round = 'grid h-12 w-12 place-items-center rounded-full border border-border bg-card transition-colors hover:border-primary';

/** The reviews as a stack of cards, for the pages that every business owner reads. The homepage has its own row. */
const ReviewCards = () => {
  const reviews = useReviews();
  const calm = useReducedMotion();
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(8000);
  const [way, setWay] = useState(1);
  const count = reviews.length;
  if (!count) return null;

  const at = ((step % count) + count) % count, review = reviews[at];
  const move = (by: number) => { setWay(by); choose((n) => n + by); };

  return (
    <div ref={ref} className="mx-auto max-w-3xl">
      <div className="review-3d">
        {count > 2 && <span className="review-3d-behind is-far" aria-hidden="true" />}
        {count > 1 && <span className="review-3d-behind" aria-hidden="true" />}
        <AnimatePresence initial={false} mode="popLayout" custom={way}>
          <motion.article
            key={review.id}
            className="review-3d-card"
            drag={count > 1 ? 'x' : false}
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
            {review.rating && <div className="self-end"><Stars rating={review.rating} /></div>}
            <div className="my-4 flex min-h-0 flex-1 overflow-y-auto"><Quote review={review} className={cn('my-auto leading-relaxed', review.quote.length < 130 ? 'font-display text-2xl sm:text-3xl' : review.quote.length < 260 ? 'text-lg sm:text-xl' : 'text-base sm:text-lg')} /></div>
            <div className="flex items-center gap-3 border-t border-[#E4DFD2] pt-4">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#0F1B2D] font-display text-lg font-semibold text-[#C9A227]" aria-hidden="true">{review.name.replace(/^[^\p{L}]+/u, '').charAt(0)}</span>
              <div className="min-w-0"><p className="font-semibold">{review.name}</p>{review.title && <p className="text-sm text-[#55606E]">{review.title}</p>}</div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button type="button" onClick={() => move(-1)} aria-label="Previous review" className={round}><ArrowLeft className="h-5 w-5" /></button>
          <span className="min-w-20 text-center text-sm lining-nums text-muted-foreground">{at + 1} of {count}</span>
          <button type="button" onClick={() => move(1)} aria-label="Next review" className={round}><ArrowRight className="h-5 w-5" /></button>
        </div>
      )}
    </div>
  );
};

export default ReviewCards;
