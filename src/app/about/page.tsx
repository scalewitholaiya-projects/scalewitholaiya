
import BrandLogos from '@/components/BrandLogos';
import { User } from 'lucide-react';
import Image from 'next/image';
import FunFacts from '@/components/FunFacts';
import { Bookshelf, Thinkers } from '@/components/Influences';
import { numbers } from '@/content/numbers';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export const metadata: Metadata = {
    title: 'About Ismail Olaiya | AI Business Growth Strategist & Educator',
    description: 'Ismail Olaiya helps small and medium businesses use AI to attract more customers, follow up faster and close more sales, guided by principles of trust, truthfulness, fairness and excellence.',
    keywords: ['about Ismail Olaiya', 'Ismail Adekunle-Olaiya', 'AI business growth strategist', 'AI consultant Nigeria', 'AI sales automation', 'Scale with Olaiya'],
};



const AboutPage = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow pt-16">
        <section className="dark relative isolate flex flex-col-reverse overflow-hidden bg-[#0F1B2D] md:block md:h-[80vh] md:min-h-[560px]">
          <div className="relative h-80 w-full sm:h-[28rem] md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[62%]">
            <Image
              src="/images/about-welcome.jpg"
              alt="Ismail Olaiya smiling at the camera"
              className="object-cover object-[50%_35%]"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 62vw"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0F1B2D] via-transparent via-30% to-transparent md:bg-gradient-to-r md:via-[#0F1B2D]/40"></div>
          </div>
          <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center px-6 pb-8 pt-16 md:py-0">
            <div className="max-w-xl text-white md:max-w-md lg:max-w-lg">
              <p className="text-sm/6 uppercase tracking-widest opacity-80 anim d-1">Strategist. Educator. Builder.</p>
              <h1 className="mt-3 text-5xl md:text-6xl tracking-tight font-semibold anim d-2">About Me</h1>
              <p className="text-base/7 md:text-lg/8 opacity-90 mt-4 anim d-3">
                I make AI practical and profitable for businesses, and I run my business on principle.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3 anim d-4">
                  <Button size="lg" asChild>
                      <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer">Book a Session</a>
                  </Button>
                  <Button size="lg" variant="outline" asChild className="bg-transparent text-white border-white hover:bg-white hover:text-black">
                      <Link href="#about-full">Learn More</Link>
                  </Button>
              </div>
            </div>
          </div>
        </section>

        <section id="about-full" className="relative bg-background/50 border-t border-b border-white/10 pt-24 pb-24">
          <div className="container mx-auto px-6">
            <div className="max-w-7xl mx-auto">
              <article className="grid lg:grid-cols-2 gap-16 items-start mb-24">
                <div className="anim d-1">
                  <div className="relative">
                    <div className="relative overflow-hidden rounded-2xl aspect-[4/5] ring-1 ring-border">
                      <Image
                        src="/images/about-portrait.jpg"
                        alt="Ismail Olaiya, AI business growth strategist and educator"
                        fill
                        className="absolute inset-0 w-full h-full object-cover object-top"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/30 to-transparent"></div>
                    </div>
                    <div className="absolute -bottom-6 right-2 sm:-right-6 rounded-xl border border-border bg-background p-4 shadow-lg">
                      <div className="text-center">
                        <div className="font-display lining-nums text-3xl font-semibold leading-none text-primary mb-1">5+</div>
                        <div className="text-xs text-muted-foreground">Years Experience</div>
                      </div>
                    </div>
                    <div className="absolute -top-6 left-2 sm:-left-6 rounded-xl border border-border bg-background p-4 shadow-lg">
                      <div className="text-center">
                        <div className="font-display lining-nums text-3xl font-semibold leading-none text-primary mb-1">{numbers.brands}</div>
                        <div className="text-xs text-muted-foreground">Brands Guided</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-12 grid grid-cols-2 gap-4">
                    <div className="relative aspect-square overflow-hidden rounded-2xl ring-1 ring-border">
                      <Image src="/images/about-smile.jpg" alt="Ismail Olaiya smiling during a meeting" fill className="object-cover object-top" sizes="(max-width: 1024px) 50vw, 25vw" />
                    </div>
                    <div className="relative aspect-square overflow-hidden rounded-2xl ring-1 ring-border">
                      <Image src="/images/about-office.jpg" alt="The meeting room, with a round table and four chairs" fill className="object-cover" sizes="(max-width: 1024px) 50vw, 25vw" />
                    </div>
                  </div>
                  <p className="mt-3 text-center text-sm text-muted-foreground">Where we sit down and plan the work.</p>
                </div>

                <div className="anim d-2 lg:pl-8">
                  <span className="inline-flex items-center gap-2 px-4 py-1 bg-primary/10 ring-1 ring-inset ring-primary/20 rounded-full text-sm mb-6 font-medium text-primary">
                    <User size={16} />
                    About Your Growth Strategist
                  </span>
                  <h2 className="text-4xl md:text-5xl font-semibold tracking-tight mb-4 text-foreground" style={{ letterSpacing: '-0.03em' }}>
                    Meet Ismail Adekunle-Olaiya
                  </h2>
                   <h3 className="text-xl md:text-2xl font-medium tracking-tight mb-8 text-muted-foreground">
                    AI Business Growth Strategist &amp; Educator
                  </h3>
                  <div className="space-y-6 text-muted-foreground leading-relaxed mb-10">
                     <h4>Business strategy first</h4>
                     <p>
                        For over five years I’ve helped businesses get clear on their offer, find the right customers and turn interest into sales. I’ve worked with {numbers.brands} brands so far, across real estate, engineering, food, retail and professional services.
                    </p>
                    <p>
                      The same problem kept coming up. Businesses weren’t short of interest; they were losing it through slow replies, forgotten follow-ups and manual work. AI can fix most of that today, but owners are either overwhelmed by tools or burned by people selling hype.
                    </p>
                    <h4>Then AI, taught in plain words</h4>
                    <p>
                      So I do two things. I teach business owners how AI can help them, through street interviews, tutorials and workshops. And for businesses that want it done, my team designs, builds and runs the AI systems for them. The free tools on this website are ours too.
                    </p>
                    <h4>Always learning</h4>
                    <p>
                        I studied English and public administration at Obafemi Awolowo University. Most of what I use every day, though, I learned by studying <a href="#thinking" className="text-primary hover:underline">people who have done it</a>, then testing it in real businesses. I also train people in psychological behavioural analysis, which helps me understand how customers think and decide.
                    </p>
                    <h4>More than a strategist</h4>
                    <p>
                        Beyond strategy, I co-founded The Agrivantage Afrika, an initiative that helps Africans see the power of agriculture in reclaiming economic independence. I also lead an advisory body for Muslim undergraduates, helping them earn from their skills before they graduate. Mentoring the next generation is a big part of who I am.
                    </p>
                    <p>
                      I’m a practising Muslim, and Islam is the code I run my business by: be trustworthy, tell the truth, deal fairly and do excellent work. I serve businesses of every background, I won’t take on work that conflicts with those principles, and I’ll always tell you honestly what AI can and can’t do for you. Ready to grow? <a href="https://calendly.com/scalewitholaiya/20-minute-discovery-call" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Contact your business strategist today</a>.
                    </p>
                  </div>
                </div>
              </article>

              <div className="border-t border-border pt-12">
                <h3 className="text-center text-sm uppercase tracking-[0.2em] text-muted-foreground anim-fade d-0">The Names Behind the Numbers</h3>
                <BrandLogos className="mt-8" />
              </div>
            </div>
          </div>
        </section>

        <section id="thinking" className="dark scroll-mt-16 overflow-hidden bg-[#0F1B2D] py-20 text-white sm:py-24">
          <div className="container mx-auto max-w-7xl px-6">
            <header className="mx-auto mb-12 max-w-3xl text-center">
              <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">The People Who Shaped My Thinking</h2>
              <p className="mt-4 text-lg text-[#D5DCE4]">I learned a lot from these six. Tap a name to see what I took from each one.</p>
            </header>
            <Thinkers />
            <p className="mt-10 text-center text-sm text-[#B9C4D0]">This is my thanks to them. They haven’t endorsed me or this website.</p>
          </div>
        </section>

        <section className="ambient py-20 sm:py-28">
          <div className="container mx-auto max-w-3xl px-6 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Above them all</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">The Principles That Guide My Life</h2>
            <p className="mt-8 font-display text-2xl leading-relaxed sm:text-3xl">
              How I live, what brings me joy, what I do and what I won’t do: I took these from the best of mankind, Muhammad <span lang="ar" title="peace and blessings be upon him">ﷺ</span>.
            </p>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              When the American author Michael H. Hart ranked the 100 most influential people in history, he put him first.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-secondary/30 py-20 sm:py-24">
          <div className="container mx-auto max-w-4xl px-6">
            <header className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">Books That Changed My View</h2>
              <p className="mt-4 text-lg text-muted-foreground">There are more, but these sit at the front of my mind.</p>
            </header>
            <Bookshelf />
          </div>
        </section>
        <FunFacts />
      </main>
      <Footer />
    </div>
  );
};

export default AboutPage;
