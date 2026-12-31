import { BOOKING_LINK } from '@/content/booking';
import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SeriesArt, { DiaryBook } from '@/components/SeriesArt';
import SeriesPlaybook from '@/components/SeriesPlaybook';
import { Button } from '@/components/ui/button';
import { channels, diaryLinks } from '@/content/series';

const DiaryPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow pt-16">
      <section className="top-band overflow-hidden">
        <div className="container mx-auto grid items-center gap-10 px-6 py-14 md:py-20 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-foreground/20 px-4 py-2 text-sm font-medium">
              <span className="h-2 w-2 rounded-full bg-[#C9A227]" />Three new series coming soon
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Diary of a Principled Strategist</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-quiet">
              The patient who messaged at night. The price question that went quiet. This is where I show practice owners what those moments cost, and how to put them right.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg"><a href="#explore"><Play className="mr-2 h-4 w-4" aria-hidden="true" />Explore the Series</a></Button>
              <Button asChild size="lg" variant="outline" className="border-foreground/60 bg-transparent text-foreground hover:bg-foreground hover:text-background">
                <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a>
              </Button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl lg:max-w-none"><DiaryBook /></div>
        </div>
      </section>

      <section id="explore" className="container mx-auto scroll-mt-20 px-6 py-16 md:py-24"><SeriesPlaybook /></section>

      <section className="bg-secondary/30 py-16 md:py-24">
        <div className="container mx-auto px-6">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">A Peek Into The Diary</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">Three series I’m preparing, and what clients say in their own words.</p>
          </header>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {diaryLinks.map((item) => (
              <Link key={item.href} href={item.href} className="glow group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl">
                <div className="relative overflow-hidden">
                  <SeriesArt name={item.art} className="aspect-[8/5] w-full transition-transform duration-500 group-hover:scale-105" />
                  {item.status && <span className="absolute right-3 top-3 rounded-full bg-[#0F1B2D]/90 px-3 py-1 text-xs font-medium text-[#FAF8F3]">{item.status}</span>}
                </div>
                <div className="flex flex-grow flex-col p-6">
                  <h3 className="text-2xl font-semibold tracking-tight">{item.label}</h3>
                  <p className="mb-5 mt-2 text-muted-foreground">{item.description}</p>
                  <span className="mt-auto inline-flex items-center text-sm font-medium text-primary">{item.action}<ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-6 py-16 text-center md:py-20">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Be There for the First Episode</h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">Join the newsletter and I’ll tell you when each series starts, or follow along where you already spend time.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Button asChild size="lg"><Link href="/#contact">Tell Me When It Starts</Link></Button>
          <Button asChild size="lg" variant="outline"><a href={channels.youtube.href} target="_blank" rel="noopener noreferrer">Follow on YouTube</a></Button>
          <Button asChild size="lg" variant="outline"><a href={channels.instagram.href} target="_blank" rel="noopener noreferrer">Follow on Instagram</a></Button>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default DiaryPage;
