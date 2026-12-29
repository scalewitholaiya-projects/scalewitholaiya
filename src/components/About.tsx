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
                <div className="relative">
                  <div className="relative overflow-hidden h-96 md:h-[500px] ring-1 ring-white/10">
                    <Image
                      src="/images/about-portrait.jpg"
                      alt="Ismail Olaiya, AI business growth strategist, sitting in the office"
                      fill
                      className="absolute inset-0 w-full h-full object-cover object-top"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/30 to-transparent"></div>
                  </div>
                  <div className="absolute -bottom-6 -right-6 glass-card p-4 shadow-2xl bg-secondary/80 dark:bg-secondary/80">
                    <div className="text-center">
                      <div className="text-2xl font-semibold text-foreground mb-1">5+</div>
                      <div className="text-xs text-muted-foreground">Years Experience</div>
                    </div>
                  </div>
                  <div className="absolute -top-6 -left-6 glass-card p-4 shadow-2xl bg-secondary/80 dark:bg-secondary/80">
                    <div className="text-center">
                      <div className="text-2xl font-semibold text-foreground mb-1">{numbers.brands}</div>
                      <div className="text-xs text-muted-foreground">Brands Guided</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="anim d-2 lg:pl-8">
                <span className="inline-flex items-center gap-2 px-4 py-1 bg-primary/10 ring-1 ring-inset ring-primary/20 rounded-full text-sm mb-6 font-medium text-primary">
                  <User size={16} />
                  About Your AI Growth Strategist
                </span>
                <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-8 text-foreground" style={{ letterSpacing: '-0.03em' }}>
                  I’m Ismail Olaiya. I make AI practical and profitable for businesses.
                </h2>
                <div className="space-y-6 text-muted-foreground leading-relaxed mb-10">
                  <p className="text-lg">
                    For over five years I’ve helped businesses get clear on their offer, find the right customers and turn interest into sales, working with {numbers.brands} brands so far.
                  </p>
                  <p>
                    The same problem kept coming up: businesses weren’t short of interest, they were losing it through slow replies, forgotten follow-ups and manual work. Today I teach business owners how AI can fix that, and my team designs, builds and runs the AI systems for businesses that want it done.
                  </p>
                  <p>
                    I keep learning from people who have done it: Alex Hormozi on offers and sales, Vusi Thembekwayo on thinking bigger from Africa, and Nick Saraev and Iman Gadzhi on AI. <a href="/about#thinking" className="text-primary hover:underline">See what I took from each of them</a>.
                  </p>
                  <p>
                    I’m a practising Muslim, and Islam is the code I run my business by: be trustworthy, tell the truth, deal fairly and do excellent work. I serve businesses of every background. Read more about <a href="/about" className="text-primary hover:underline">my story and how I work</a>.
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
