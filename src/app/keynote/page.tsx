import type { Metadata } from 'next';
import Image from 'next/image';
import { doc, getDoc } from 'firebase/firestore';
import { Check } from 'lucide-react';
import Footer from '@/components/Footer';
import FormatCards from '@/components/FormatCards';
import Header from '@/components/Header';
import PodcastPlayer from '@/components/PodcastPlayer';
import SessionPlanner from '@/components/SessionPlanner';
import SpeakingStage from '@/components/SpeakingStage';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { speakingFaqs, steps, topics } from '@/content/speaking';
import { db } from '@/lib/firebase';
import { getAllPodcasts } from '@/lib/podcasts';

export const metadata: Metadata = {
  title: 'Speaking & Workshops | Scale with Olaiya',
  description: 'Book Ismail Olaiya to speak to your team or audience about using AI in business, with live demos and no jargon.',
};

// Pick up changes made in the admin within about five minutes, without republishing the site.
export const revalidate = 300;

const defaults = {
  title: 'Talks and workshops that make AI simple',
  subtitle: 'Speaking and workshops',
  description: 'Ismail speaks to business owners, teams and conferences about using AI to win more customers. Live demos, plain words and no jargon.',
  priceInfo: 'Tap your answers and we’ll write the message for you.',
};

/** The words at the top can be changed in the admin, under Keynote Page. */
async function getKeynoteContent(): Promise<typeof defaults> {
  try {
    const saved = await getDoc(doc(db, 'siteContent', 'keynotePage'));
    if (saved.exists()) return { ...defaults, ...saved.data() };
  } catch (error) {
    console.error('Error fetching keynote content: ', error);
  }
  return defaults;
}

const heading = 'text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl';

const KeynotePage = async () => {
  const [content, sessions] = await Promise.all([getKeynoteContent(), getAllPodcasts()]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        <section className="dark overflow-hidden bg-[#0F1B2D] text-white">
          <div className="container mx-auto grid items-center gap-12 px-6 pb-16 pt-28 md:pb-20 lg:min-h-[46rem] lg:grid-cols-2 lg:gap-8">
            <div className="min-w-0">
              <p className="text-sm/6 text-[#B9C4D0]">{content.subtitle}</p>
              <h1 className="mt-3 text-balance text-5xl font-semibold tracking-tight md:text-6xl">{content.title}</h1>
              <p className="mt-4 max-w-xl text-lg text-[#B9C4D0]">{content.description}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-14 px-8 text-base font-semibold"><a href="#plan">Plan your session</a></Button>
                <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base"><a href="#topics">See the topics</a></Button>
              </div>
              <div className="mt-8 flex items-center gap-4">
                <Image src="/images/about-smile.jpg" alt="Ismail Olaiya smiling" width={72} height={72} className="h-[4.5rem] w-[4.5rem] rounded-full border-2 border-[#C9A227] object-cover object-top" />
                <p><span className="block font-semibold">Ismail Olaiya</span><span className="text-[#B9C4D0]">Business strategist, Lagos</span></p>
              </div>
            </div>
            <div className="min-w-0"><SpeakingStage /></div>
          </div>
        </section>

        <section id="topics" className="scroll-mt-16 py-16 md:py-24">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className={heading}>Four topics to choose from</h2>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Pick one, or ask us to bring two together. Here’s what people will learn.</p>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {topics.map((topic) => (
                <article key={topic.id} className="glow rounded-3xl border border-border bg-card p-6 sm:p-8">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><topic.icon className="h-7 w-7" aria-hidden="true" /></span>
                  <h3 className="mt-5 text-2xl font-semibold leading-tight sm:text-3xl">{topic.title}</h3>
                  <ul className="mt-5 space-y-3">
                    {topic.learn.map((item) => <li key={item} className="flex items-start gap-3"><Check className="mt-0.5 h-5 w-5 flex-none text-primary" aria-hidden="true" />{item}</li>)}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-muted/40 py-16 md:py-24">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className={heading}>Three ways to work with your audience</h2>
            <p className="mb-10 mt-4 text-lg text-muted-foreground">Tap a card to turn it over.</p>
            <FormatCards />
          </div>
        </section>

        <section className="py-16 md:py-24">
          <div className="container mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <Image src="/images/about-portrait.jpg" alt="Ismail Olaiya in the office" width={960} height={1200} sizes="(min-width: 1024px) 28rem, 100vw" className="mx-auto max-h-[34rem] w-full max-w-md rounded-3xl object-cover object-top" />
            <div>
              <h2 className={heading}>How booking works</h2>
              <ol className="mt-8 space-y-7">
                {steps.map((step, i) => (
                  <li key={step.title} className="flex gap-5">
                    <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#C9A227] font-display text-2xl font-semibold text-[#0F1B2D]" aria-hidden="true">{i + 1}</span>
                    <div><h3 className="text-2xl font-semibold">{step.title}</h3><p className="mt-1 text-lg text-muted-foreground">{step.text}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="plan" className="dark relative scroll-mt-16 overflow-hidden bg-[#0F1B2D] py-16 text-white md:py-24">
          <div className="hero-glow" aria-hidden="true" />
          <div className="container relative mx-auto max-w-6xl px-6">
            <h2 className={heading}>Plan your session</h2>
            <p className="mb-10 mt-4 text-lg text-[#B9C4D0]">{content.priceInfo}</p>
            <SessionPlanner />
          </div>
        </section>

        {sessions.length > 0 && (
          <section className="py-16 md:py-24">
            <div className="container mx-auto max-w-4xl px-6">
              <h2 className={`${heading} mb-8`}>Listen to past sessions</h2>
              <PodcastPlayer />
            </div>
          </section>
        )}

        <section className="py-16 md:py-24">
          <div className="container mx-auto max-w-3xl px-6">
            <h2 className={heading}>Common questions</h2>
            <Accordion type="single" collapsible className="mt-8">
              {speakingFaqs.map((faq) => (
                <AccordionItem key={faq.question} value={faq.question}>
                  <AccordionTrigger className="text-left text-lg">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-base text-muted-foreground">{faq.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default KeynotePage;
