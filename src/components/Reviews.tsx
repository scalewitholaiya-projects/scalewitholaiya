import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import MotionWrap from './MotionWrap';
import ReviewWall from './ReviewWall';

const Reviews = () => (
  <MotionWrap>
    <section id="testimonials" className="ambient overflow-hidden pb-28 pt-24">
      <header className="mx-auto mb-2 max-w-3xl px-8 text-center">
        <h2 className="text-4xl font-semibold tracking-tight [text-wrap:balance] sm:text-5xl">What People Say After Working With Me</h2>
        <p className="mt-4 text-lg text-muted-foreground">Tap a tooth to read what each one said, word for word.</p>
      </header>
      <ReviewWall home />
      <div className="mt-10 px-8 text-center">
        <Button asChild size="lg" variant="outline"><Link href="/diary/reviews">Read every review <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
        <p className="mx-auto mt-5 max-w-xs text-sm text-muted-foreground sm:max-w-none">We built this ourselves, like every free tool on this website.</p>
      </div>
    </section>
  </MotionWrap>
);

export default Reviews;
