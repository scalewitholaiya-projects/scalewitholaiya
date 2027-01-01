import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Play } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CheckBand from '@/components/CheckBand';
import Diary3D from '@/components/Diary3D';
import NetField from '@/components/NetField';
import SeriesArt from '@/components/SeriesArt';
import SeriesPlaybook from '@/components/SeriesPlaybook';
import { Button } from '@/components/ui/button';
import { channels, diaryLinks } from '@/content/series';
import { OTHER } from '@/content/tool-state';
import { diaryMeta } from './meta';

export const metadata: Metadata = diaryMeta({ title: 'Diary of a Principled Strategist | Scale with Olaiya', description: 'You run everything yourself, and the work follows you home. Four series on handing those jobs to AI, one at a time, and getting your evenings back.', path: '/diary' });

const DiaryPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow pt-16">
      <section className="dark top-band relative overflow-hidden">
        <NetField />
        <div className="container relative mx-auto grid items-center gap-10 px-6 py-14 md:py-20 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-foreground/20 px-4 py-2 text-sm font-medium">
              <span className="h-2 w-2 rounded-full bg-[#C9A227]" />Four new series coming soon
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Diary of a Principled Strategist</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-quiet">
              It’s 10 PM. You closed hours ago, and you’re still answering messages. This is where I show owners who run everything themselves how to get their evenings back with AI, one job at a time.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg"><a href={`/${OTHER}`}>See What Last Month Cost You</a></Button>
              <Button asChild size="lg" variant="outline" className="border-foreground/60 bg-transparent text-foreground hover:bg-foreground hover:text-background">
                <a href="#explore"><Play className="mr-2 h-4 w-4" aria-hidden="true" />Explore the Series</a>
              </Button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xl lg:max-w-none"><Diary3D /></div>
        </div>
      </section>

      <section id="explore" className="container mx-auto scroll-mt-20 px-6 py-16 md:py-24"><SeriesPlaybook /></section>

      <section className="bg-secondary/30 py-16 md:py-24">
        <div className="container mx-auto px-6">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">A Peek Into The Diary</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">Four series I’m preparing, and what clients say in their own words.</p>
          </header>
          <div className="flex flex-wrap justify-center gap-6">
            {diaryLinks.map((item) => (
              <Link key={item.href} href={item.href} className="glow group flex w-full flex-col overflow-hidden md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)] rounded-2xl border border-border bg-card transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl">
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
        <CheckBand className="mx-auto mb-16 max-w-5xl" text="They asked your price, then went quiet. Seven quick questions show you what that cost last month, and which mistake to fix first." />
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Be There for the First Episode</h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">Join the newsletter and I’ll tell you when each series starts, or follow along where you already spend time.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Button asChild size="lg"><a href="#newsletter">Tell Me When It Starts</a></Button>
          <Button asChild size="lg" variant="outline"><a href={channels.youtube.href} target="_blank" rel="noopener noreferrer">Follow on YouTube</a></Button>
          <Button asChild size="lg" variant="outline"><a href={channels.instagram.href} target="_blank" rel="noopener noreferrer">Follow on Instagram</a></Button>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default DiaryPage;
