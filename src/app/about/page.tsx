import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Lock, MessageCircleQuestion, Users } from 'lucide-react';
import BrandLogos from '@/components/BrandLogos';
import { MirrorIcon, SmileWire } from '@/components/dental/Drawings';
import Footer from '@/components/Footer';
import FunFacts from '@/components/FunFacts';
import Header from '@/components/Header';
import { Bookshelf, Thinkers } from '@/components/Influences';
import Lean from '@/components/Lean';
import NetField from '@/components/NetField';
import { Button } from '@/components/ui/button';
import { BOOKING_LINK } from '@/content/booking';
import { numbers } from '@/content/numbers';

// This page speaks to owners of private dental practices who are deciding whether to trust Ismail.
// He has no dental clients yet, so nothing here may claim dental experience or dental results.
const title = 'About Ismail Olaiya | AI for Dental Practices in Dubai, the UAE and Saudi Arabia';
const description = 'I help private dental practices in Dubai, the UAE and Saudi Arabia keep the braces, aligner and implant patients who already asked. Here’s who I am, what I promise you and what I won’t.';
export const metadata: Metadata = {
  title,
  description,
  keywords: ['about Ismail Olaiya', 'Ismail Adekunle-Olaiya', 'Scale with Olaiya', 'AI for dental practices', 'dental practice Dubai', 'dental practice UAE', 'dental practice Saudi Arabia', 'dental patient enquiries', 'AI front desk for dentists'],
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/about', images: [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['https://www.scalewitholaiya.com/share.png'] },
};

const heading = 'text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl';
const link = 'font-medium text-primary underline-offset-4 hover:underline';

/** What an owner worries about before letting a stranger near the practice. The answers match the questions on the home and Services pages. */
const worries = [
  { Icon: MirrorIcon, worry: 'I’ve heard big promises about AI before.', answer: 'Then don’t take mine on trust. You see what you’re getting, and the price, in writing before any work starts. I won’t promise you a number of new patients, because nobody honestly can. And if AI isn’t the right fix, I’ll tell you.' },
  { Icon: Users, worry: 'Will this replace my front desk?', answer: 'That isn’t the aim. Your front desk looks after the person standing in front of them. The system answers the one who wrote at 10 PM, and passes them to your team when it matters. We train your team to run it.' },
  { Icon: MessageCircleQuestion, worry: 'What if it tells a patient something wrong?', answer: 'It only uses answers you’ve approved, and it doesn’t give dental advice. When it doesn’t know, it hands the patient to a person. You test it with us before a real patient ever meets it.' },
  { Icon: Lock, worry: 'Where do my patients’ details go?', answer: 'They stay in your practice’s own system. We don’t collect them for ourselves, and we build and test with made-up patients. If we ever need to look inside your system to fix something, our agreement says how we protect what we see.' },
];

const AboutPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow">
      <section className="top-band relative overflow-hidden">
        <NetField />
        <div className="container relative mx-auto grid max-w-7xl items-center gap-12 px-6 pb-16 pt-28 md:pb-20 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <div className="min-w-0">
            <p className="inline-flex max-w-[17.5rem] items-center gap-2.5 rounded-3xl bg-foreground/5 px-4 py-1.5 text-[0.8rem] font-medium ring-1 ring-inset ring-foreground/15 sm:max-w-none sm:text-sm">
              <span className="h-2 w-2 flex-none rounded-full bg-[#C9A227]" />For dental practice owners in Dubai, the UAE and Saudi Arabia
            </p>
            <h1 className="mt-6 text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">I’m Ismail Olaiya. I help dental practices <span className="font-accent font-medium italic text-primary">keep the patients who already asked.</span></h1>
            <p className="mt-6 max-w-xl text-balance text-lg leading-relaxed text-quiet">You’ve spent years earning your patients’ trust. Before you let me near it, you should know who I am, what I’ll promise you, and what I won’t.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-14 px-8 text-base font-semibold"><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a></Button>
              <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base"><a href="#promises">What I Promise You</a></Button>
            </div>
          </div>
          <figure className="mx-auto w-full min-w-0 max-w-md">
            <Lean turn={-11} tip={3}>
              <div className="relative">
                <span className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#F0D98A] to-[#A8861B] [transform:translate3d(1.1rem,1.1rem,-50px)]" aria-hidden="true" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-3xl shadow-2xl ring-1 ring-border">
                  <Image src="/images/about-portrait.jpg" alt="Ismail Olaiya at his desk" fill priority className="object-cover object-top" sizes="(max-width: 1024px) 28rem, 40vw" />
                </div>
              </div>
            </Lean>
            <figcaption className="mt-4 text-center text-sm text-quiet"><span className="block font-semibold text-foreground">Ismail Adekunle-Olaiya</span>AI Business Growth Strategist &amp; Educator</figcaption>
          </figure>
        </div>
      </section>

      <section id="promises" className="scroll-mt-16 py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <header className="mx-auto max-w-3xl text-center">
            <h2 className={heading}>If it were my practice, I’d ask these four things</h2>
            <p className="mt-4 text-lg text-muted-foreground">So here are my answers, before you have to ask.</p>
            <SmileWire className="mt-6" />
          </header>
          {/* The four questions sit on one gold wire, each held by a bracket. */}
          <ol className="relative mt-14 space-y-12 before:absolute before:bottom-6 before:left-[1.4rem] before:top-6 before:w-[3px] before:rounded-full before:bg-gradient-to-b before:from-[#8C6F14] before:via-[#F0D98A] before:to-[#A8861B] md:space-y-16 md:before:left-1/2 md:before:-translate-x-1/2">
            {worries.map(({ Icon, worry, answer }) => (
              <li key={worry} className="relative grid gap-3 pl-[4.5rem] md:grid-cols-2 md:items-center md:gap-32 md:pl-0">
                <span className="absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-2xl border-2 border-primary bg-background text-primary ring-8 ring-background before:absolute before:-left-1.5 before:h-5 before:w-1 before:rounded-full before:bg-primary after:absolute after:-right-1.5 after:h-5 after:w-1 after:rounded-full after:bg-primary md:left-1/2 md:top-1/2 md:h-14 md:w-14 md:-translate-x-1/2 md:-translate-y-1/2" aria-hidden="true"><Icon className="h-6 w-6" /></span>
                <h3 className="text-balance text-2xl font-semibold leading-tight sm:text-3xl md:text-right">“{worry}”</h3>
                <p className="text-pretty text-lg leading-relaxed text-muted-foreground">{answer}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-border bg-muted/40 py-16 md:py-24">
        <div className="container mx-auto max-w-7xl px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="min-w-0">
              <h2 className={heading}>What I know, and what I don’t</h2>
              <div className="mt-6 space-y-5 text-pretty text-lg leading-relaxed text-muted-foreground">
                <p>I’m not a dentist. Dental practices are my new focus, so I have no dental results to show you yet, and I’d rather tell you that myself.</p>
                <p>What I do know is what happens after someone asks. For over five years I’ve helped businesses get clear on their offer, find the right customers and turn interest into sales.</p>
                <p>The same problem kept coming up. They weren’t short of interest. People asked, the reply came late, and nobody followed up.</p>
                <p>In a dental practice, one lost braces or implant enquiry costs so much. That’s why I chose dental practices.</p>
              </div>
              <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
                <div className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">years helping businesses sell</dt><dd className="font-display text-5xl font-semibold lining-nums leading-none text-primary">5+</dd></div>
                <div className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">brands guided, in other fields</dt><dd className="font-display text-5xl font-semibold lining-nums leading-none text-primary">{numbers.brands}</dd></div>
              </dl>
            </div>
            <figure className="min-w-0">
              <div className="relative aspect-[3/2] overflow-hidden rounded-3xl ring-1 ring-border">
                <Image src="/images/about-office.jpg" alt="The meeting room, with a round table and four chairs" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
              </div>
              <figcaption className="mt-3 text-center text-sm text-muted-foreground">Where we sit down and plan the work.</figcaption>
            </figure>
          </div>
          <div className="mt-16 border-t border-border pt-12">
            <h3 className="text-center text-sm uppercase tracking-[0.2em] text-muted-foreground">The Names Behind the Numbers</h3>
            <BrandLogos className="mt-8" />
          </div>
        </div>
      </section>

      <section id="story" className="scroll-mt-16 py-16 md:py-24">
        <div className="container mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-3xl ring-1 ring-border lg:sticky lg:top-28 lg:self-start">
            <Image src="/images/about-welcome.jpg" alt="Ismail Olaiya smiling at the camera" fill className="object-cover object-[50%_35%]" sizes="(max-width: 1024px) 28rem, 40vw" />
          </div>
          <div className="min-w-0">
            <h2 className={heading}>The person you’d be working with</h2>
            <div className="mt-8 space-y-8 text-pretty text-lg leading-relaxed text-muted-foreground">
              <div>
                <h3 className="text-2xl font-semibold text-foreground">I run my business on principle</h3>
                <p className="mt-2">I’m a practising Muslim, and Islam is the code I run my business by: be trustworthy, tell the truth, deal fairly and do excellent work. I work with owners of every background, and I turn down work that goes against those principles.</p>
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-foreground">I study how people decide</h3>
                <p className="mt-2">I train people in psychological behavioural analysis. It helps me understand what may be going on when someone says “let me think about it”, and what to say next.</p>
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-foreground">I never stop learning</h3>
                <p className="mt-2">I have two degrees, first in public administration, then in English. Most of what I use every day, though, I learned by studying <a href="#thinking" className={link}>people who have done it</a>, then testing it in real businesses.</p>
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-foreground">I teach what I know</h3>
                <p className="mt-2">I’m preparing four video series for owners who run everything themselves, on getting their evenings back with AI. See what’s coming in <Link href="/diary" className={link}>my Diary</Link>. Until then, our <Link href="/shop" className={link}>free tools</Link> are ready for you to use today.</p>
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-foreground">I give some of it back</h3>
                <p className="mt-2">I co-founded The Agrivantage Afrika, which helps Africans see the power of agriculture. I also lead an advisory body for Muslim undergraduates, helping them earn from their skills before they graduate.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto mt-16 max-w-5xl px-6 md:mt-24">
          <div className="glow rounded-3xl border-2 border-[#C9A227] bg-card p-8 text-center sm:p-12">
            <h2 className={heading}>Talk to me before you decide</h2>
            <p className="mx-auto mt-4 max-w-2xl text-balance text-lg text-muted-foreground">Book a free 20-minute call. Tell me how patients reach you and who answers them. We’ll look at where they slip away, and I’ll tell you honestly what AI can and can’t do for you.</p>
            <Button asChild size="lg" className="mt-8 h-14 px-8 text-base font-semibold"><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a></Button>
          </div>
        </div>
      </section>

      <section id="thinking" className="top-band relative scroll-mt-16 overflow-hidden py-20 sm:py-24">
        <NetField />
        <div className="container relative mx-auto max-w-7xl px-6">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">The People Who Shaped My Thinking</h2>
            <p className="mt-4 text-lg text-soft">I learned a lot from these six. Tap a name to see what I took from each one.</p>
          </header>
          <Thinkers />
          <p className="mt-10 text-center text-sm text-quiet">This is my thanks to them. They haven’t endorsed me or this website.</p>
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

export default AboutPage;
