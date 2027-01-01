import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, Check } from 'lucide-react';
import { BrandsBuilt } from '@/components/brand-brief/BrandsBuilt';
import { BrandFan } from '@/components/brand-brief/BrandFan';
import { BriefForm } from '@/components/brand-brief/BriefForm';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import NetField from '@/components/NetField';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { freeBrandingAnswer, giftFrom, kitCostAnswer, kitTermsAnswer, kits } from '@/content/brand-kits';

const description = 'See the brands we’ve built, then tell us about yours. We use your answers to design your logo, colours, fonts and everything you print or post.';
export const metadata: Metadata = {
  title: 'Build My Brand | Scale with Olaiya',
  description,
  alternates: { canonical: 'https://www.scalewitholaiya.com/build-my-brand' },
  openGraph: { title: 'Build My Brand', description, url: 'https://www.scalewitholaiya.com/build-my-brand', siteName: 'Scale with Olaiya', type: 'website' },
};

const steps = [
  ['You tell us', 'Register your brand and answer what you can. You can stop and come back.'],
  ['We agree the work', 'Ismail reads your answers. You agree what we’ll make and the price, in writing, before anything starts.'],
  ['You choose a direction', 'We show you different logo ideas, each on real things like a phone screen and a business card. You pick one.'],
  ['You get your files', 'We build the rest around your choice, sorted into folders and ready for screen and print.'],
];
const kit = [
  ['Logo', 'Every version you need, for light, dark, tiny and huge.'], ['Brand guide', 'How to use your logo, colours, fonts and words.'],
  ['Social media', 'Profile pictures, covers and post designs to reuse.'], ['Stationery', 'Business cards, letterhead, invoices and email signature.'],
  ['Packaging', 'Labels, bags, boxes and tags, if you sell products.'], ['Signs and prints', 'Flyers, banners, menus and shop signs.'],
];
const faqs = [
  ['What does it cost?', kitCostAnswer],
  ['How do I pay for a kit, and how long does it take?', kitTermsAnswer],
  ['Can I get a brand kit for free?', freeBrandingAnswer],
  ['I don’t know what I want it to look like. Is that a problem?', 'No. Tell us about your customers and how you’d like to be described, and leave the design questions empty. Choosing the look is our job.'],
  ['I already have a logo. Can you work with it?', 'Yes. Choose “I have a brand and want a new look” or “I like my brand and need more made from it”, and tell us what should stay.'],
  ['Will you check that my name is free to use?', 'We search the web for brands that could be confused with yours. That isn’t a company or trademark search, so please have one done before you print in large numbers.'],
  ['Who can see my answers?', 'They’re stored privately, and only our administrator account can open them. We never sell them, and we don’t publish them.'],
];

const BuildMyBrandPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow pt-16">
      <section className="dark top-band relative overflow-hidden">
        <div className="hero-glow" aria-hidden="true" />
        <NetField />
        <div className="container relative mx-auto px-6 pb-14 pt-14 md:pb-16 md:pt-20">
          <div className="mx-auto grid max-w-6xl items-center gap-x-10 gap-y-8 lg:grid-cols-[1.05fr_1fr]">
            <div className="min-w-0">
            <p className="font-medium text-primary">Build My Brand</p>
            <h1 className="mt-3 max-w-3xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">Tell us about your business. <span className="text-primary">We’ll build the brand.</span></h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-quiet">Your brand should look as good as what you sell. Seven short steps tell us who you serve, what they love about you and how you want to feel. Most questions are optional, and you can stop and come back.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg"><a href="#questions">Register my brand<ArrowDown /></a></Button><Button asChild size="lg" variant="outline"><a href="#brands">See brands we’ve built</a></Button></div>
            </div>
            <div className="min-w-0"><BrandFan /></div>
          </div>
        </div>
      </section>

      <BrandsBuilt />

      <section id="questions" className="ambient scroll-mt-16 py-10 sm:py-16">
        <div className="container mx-auto px-4 sm:px-6"><div className="mx-auto max-w-6xl"><BriefForm /></div></div>
      </section>

      <section className="border-t border-border bg-secondary/30 py-16 sm:py-20">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-3xl font-semibold sm:text-4xl">What happens after you send it</h2>
            <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(([name, text], i) => <li key={name} className="border-t-2 border-primary pt-5"><h3 className="text-2xl font-semibold"><span className="mr-2 text-primary">{i + 1}</span>{name}</h3><p className="mt-2 leading-relaxed text-muted-foreground">{text}</p></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[20rem_1fr] lg:gap-16">
            <div><h2 className="text-3xl font-semibold sm:text-4xl">What a brand kit can hold</h2><p className="mt-4 leading-relaxed text-muted-foreground">The full kit has the first four, and either packaging or signs. The small kit has a logo and the parts you need every day.</p></div>
            <dl className="grid gap-x-10 sm:grid-cols-2">{kit.map(([name, text]) => <div key={name} className="border-t border-border py-5"><dt className="font-display text-2xl font-semibold">{name}</dt><dd className="mt-1 leading-relaxed text-muted-foreground">{text}</dd></div>)}</dl>
          </div>
        </div>
      </section>

      <section id="prices" className="scroll-mt-16 border-t border-border py-16 sm:py-20">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-3xl font-semibold sm:text-4xl">Two kits, two prices</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {kits.map((k) => (
                <article key={k.name} className="glow rounded-2xl border border-border bg-card p-6 sm:p-8">
                  <h3 className="text-2xl font-semibold">{k.name}</h3>
                  <p className="mt-2 text-muted-foreground">{k.bestFor}</p>
                  <p className="mt-5 font-display text-5xl font-semibold lining-nums leading-none">{k.price}</p>
                  <ul className="mt-6 space-y-3 border-t border-border pt-6">{k.includes.map((item) => <li key={item} className="flex items-start gap-3"><Check className="mt-1 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" /><span>{item}</span></li>)}</ul>
                  <p className="mt-6 text-muted-foreground">{k.terms}</p>
                </article>
              ))}
            </div>
            <p className="mt-6 max-w-3xl leading-relaxed text-muted-foreground">Paying {giftFrom} at once for another service? If your branding needs fixing, the Small Brand Kit is free. One for each business.</p>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-secondary/30 py-16 sm:py-20">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-semibold sm:text-4xl">Questions people ask first</h2>
            <Accordion type="single" collapsible className="mt-6">
              {faqs.map(([q, a]) => <AccordionItem key={q} value={q}><AccordionTrigger className="text-left text-base">{q}</AccordionTrigger><AccordionContent className="text-base leading-relaxed text-muted-foreground">{a}</AccordionContent></AccordionItem>)}
            </Accordion>
            <p className="mt-8 text-muted-foreground">Read how we handle your details in our <Link href="/privacy-policy" className="font-medium text-primary hover:underline">Privacy Policy</Link>.</p>
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default BuildMyBrandPage;
