import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from './ui/button';
import MotionWrap from './MotionWrap';
import ReviewWall from './ReviewWall';

const Reviews = () => (
  <MotionWrap>
    <section id="testimonials" className="ambient overflow-hidden py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-12 max-w-3xl text-center">
          <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Ask the People I’ve Worked With</h2>
          <p className="mt-4 text-lg text-muted-foreground">Pick a question. They’ll answer it in their own words.</p>
        </header>
        <ReviewWall home />
        <div className="mt-12 text-center">
          <Button asChild size="lg" variant="outline"><Link href="/diary/reviews">Read every review <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          <p className="mt-5 text-sm text-muted-foreground">We built this review wall ourselves, like every free tool on this website.</p>
        </div>
      </div>
    </section>
  </MotionWrap>
);

export default Reviews;
