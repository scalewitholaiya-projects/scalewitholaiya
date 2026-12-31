'use client';

import Image from 'next/image';
import { User } from 'lucide-react';
import { numbers } from '@/content/numbers';
import MotionWrap from './MotionWrap';

const About = () => {
  return (
    <MotionWrap>
      <section id="about" className="relative bg-background/50 border-t border-b border-white/10 pt-32 pb-32">
        <div className="container mx-auto px-6">
          <div className="max-w-7xl mx-auto">
            <article className="grid lg:grid-cols-2 gap-16 items-start">
              <div className="anim d-1">
                {/* A free stock photo by Pavel Danilyuk (pexels.com, 6812480), not a client’s practice. */}
                <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-secondary shadow-2xl ring-1 ring-white/10">
                  <Image
                    src="https://images.pexels.com/photos/6812480/pexels-photo-6812480.jpeg?cs=tinysrgb&w=1600&fit=max"
                    alt="A dental chair and equipment in a modern treatment room"
                    fill
                    className="object-cover object-bottom"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              </div>

              <div className="anim d-2 lg:pl-8">
                <span className="inline-flex items-center gap-2 px-4 py-1 bg-primary/10 ring-1 ring-inset ring-primary/20 rounded-full text-sm mb-6 font-medium text-primary">
                  <User size={16} />
                  About Your AI Growth Strategist
                </span>
                <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-8 text-foreground" style={{ letterSpacing: '-0.03em' }}>
                  I’m Ismail Olaiya. I make AI simple for practice owners.
                </h2>
                <div className="space-y-6 text-muted-foreground leading-relaxed mb-10">
                  <p className="text-lg">
                    For over five years I’ve helped businesses get clear on their offer, find the right customers and turn interest into sales, working with {numbers.brands} brands so far.
                  </p>
                  <p>
                    The same problem kept coming up: businesses weren’t short of interest, they were losing it through slow replies, forgotten follow-ups and manual work. My team and I design, build and run AI systems that fix that.
                  </p>
                  <p>
                    Now I’m putting that work into one kind of business: private dental practices in Dubai, the UAE and Saudi Arabia. Someone asking about braces, aligners or implants is making a big decision, so a slow reply or a missed follow-up can cost you the whole treatment.
                  </p>
                  <p>
                    I keep learning from people who have done it: Alex Hormozi on offers and sales, Vusi Thembekwayo on thinking bigger, and Nick Saraev and Iman Gadzhi on AI. <a href="/about#thinking" className="text-primary hover:underline">See what I took from each of them</a>.
                  </p>
                  <p>
                    I’m a practising Muslim, and Islam is the code I run my business by: be trustworthy, tell the truth, deal fairly and do excellent work. I work with owners of every background. Read more about <a href="/about" className="text-primary hover:underline">my story and how I work</a>.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </MotionWrap>
  );
};

export default About;
