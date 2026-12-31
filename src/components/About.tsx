'use client';

import Image from 'next/image';
import { User } from 'lucide-react';
import MotionWrap from './MotionWrap';

const About = () => {
  return (
    <MotionWrap>
      <section id="about" className="relative bg-background/50 border-t border-b border-white/10 pt-32 pb-32">
        <div className="container mx-auto px-6">
          <div className="max-w-7xl mx-auto">
            <article className="grid lg:grid-cols-2 gap-16 items-center">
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
                  I’m Ismail Olaiya. I help dental practices keep the patients who already asked.
                </h2>
                <div className="space-y-6 text-lg text-muted-foreground leading-relaxed">
                  <p>For over five years I’ve helped businesses turn interest into sales. The same problem kept coming up: people asked, the reply came late, and nobody followed up.</p>
                  <p>I now focus on dental practices, where one lost braces or implant enquiry costs so much. My team sets up the system, tests it with you and trains your front desk.</p>
                  <p>I’m a practising Muslim, and that’s how I work: I tell the truth, deal fairly and do excellent work.</p>
                  <p><a href="/about" className="text-primary hover:underline">Read my full story</a></p>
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
