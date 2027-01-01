import type { Pathway } from '@/content/pathways';
import Image from 'next/image';
import Link from 'next/link';
import { Check, EyeOff, ExternalLink, MessageCircleOff, Minus, Smartphone } from 'lucide-react';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import Lean from '@/components/Lean';
import { LeadLine } from '@/components/LeadLine';
import NetField from '@/components/NetField';
import { SmileWire } from '@/components/dental/Drawings';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { giftFrom } from '@/content/brand-kits';
import { BOOKING_LINK } from '@/content/booking';
import { bare, mid } from '@/content/names';
import { WEBSITES_WORDS, forGeneral } from '@/content/for-general';
import { cn } from '@/lib/utils';

const whatsapp = (message: string) => `https://wa.me/2348100985574?text=${encodeURIComponent(message)}`;
const heading = 'text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl';

const Ticks = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items.map((item) => <li key={item} className="flex items-start gap-3"><Check className="mt-1 h-5 w-5 flex-none text-primary" aria-hidden="true" /><LeadLine text={item} /></li>)}
  </ul>
);

const Cell = ({ value }: { value: boolean | string }) => {
  if (typeof value === 'string') return <span className="lining-nums">{value}</span>;
  return value
    ? <><Check className="mx-auto h-5 w-5 text-primary" aria-hidden="true" /><span className="sr-only">Included</span></>
    : <><Minus className="mx-auto h-5 w-5 text-muted-foreground/60" aria-hidden="true" /><span className="sr-only">Not included</span></>;
};
const lossIcons = [EyeOff, Smartphone, MessageCircleOff];

const Screens = ({ name, computer, phone, first }: { name: string; computer: string; phone: string; first?: boolean }) => (
  <div className="relative pb-8 pr-6 [transform-style:preserve-3d] sm:pr-10">
    <div className="overflow-hidden rounded-xl border border-foreground/15 bg-white dark:bg-[#1B2C43] shadow-2xl">
      <div className="flex gap-1.5 px-4 py-2.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-foreground/25 dark:bg-[#B9C4D0]/40" />)}</div>
      <Image src={computer} alt={`${name} on a computer`} width={1600} height={1000} priority={first} sizes="(min-width: 1024px) 40rem, 95vw" className="w-full" />
    </div>
    <div className="absolute bottom-0 right-0 w-[24%] [transform:translateZ(70px)] overflow-hidden rounded-[1rem] border-4 border-[#C9A227] bg-background shadow-2xl sm:rounded-[1.4rem]">
      <Image src={phone} alt={`${name} on a phone`} width={780} height={1600} priority={first} sizes="(min-width: 1024px) 10rem, 24vw" className="w-full" />
    </div>
  </div>
);

/** The Websites page. Dental practices and every other business each have their own, with the same prices and limits. */
const WebsitesPage = ({ side }: { side: Pathway }) => {
  const general = side === 'general', say = general ? forGeneral : <T,>(words: T): T => words;
  const { offers, compareSites, clientPrices, discountRule, websites, quietLosses, steps, faqs: websiteFaqs } = WEBSITES_WORDS[side];
  const ASK = say('Hi Ismail, I’d like a website for my dental practice.');
  return (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow">
      <section className={cn('top-band relative overflow-hidden', general && 'dark')}>
        <NetField />
        <div className="container relative mx-auto grid items-center gap-12 px-6 pb-16 pt-28 md:pb-20 lg:min-h-[44rem] lg:grid-cols-[1fr_1.15fr]">
          <div className="min-w-0">
            <p className="inline-flex max-w-[17.5rem] items-center gap-2.5 rounded-3xl bg-foreground/5 px-4 py-1.5 text-[0.8rem] font-medium ring-1 ring-inset ring-foreground/15 sm:max-w-none sm:text-sm">
              <span className="h-2 w-2 flex-none rounded-full bg-[#C9A227]" />{general ? 'Websites for owners whose customers look them up first' : 'Websites for dental practices in Dubai, the UAE and Saudi Arabia'}
            </p>
            <h1 className="mt-6 text-balance text-5xl font-semibold leading-[1.02] tracking-tight md:text-6xl">Before they call you, <span className="font-accent font-medium italic text-primary">they look you up.</span></h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-quiet">{general ? 'Someone who’s nearly ready to buy opens your website on their phone. If it doesn’t feel right, they close it, and you never know they were there.' : 'A patient thinking about braces or implants opens your website on their phone. If it doesn’t feel right, they close it, and you never know they were there.'} We build the one that shows them why they can trust you, and makes it easy to ask.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-14 px-8 text-base font-semibold"><a href={whatsapp(ASK)} target="_blank" rel="noopener noreferrer">Start on WhatsApp</a></Button>
              <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base"><a href="#price">See the Three Websites</a></Button>
            </div>
          </div>
          <figure className="min-w-0"><Lean turn={-13} tip={5}><Screens {...websites[0]} first /></Lean><figcaption className="mt-4 text-sm text-quiet">Our own website, on a computer and on a phone.</figcaption></figure>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <header className="mx-auto max-w-3xl text-center">
            <h2 className={heading}>{say('The patients you never hear about')}</h2>
            <p className="mt-4 text-lg text-muted-foreground">Nobody calls to say your website put them off. They just ask someone else.</p>
            {!general && <SmileWire className="mt-6" />}
          </header>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {quietLosses.map((loss, i) => {
              const Icon = lossIcons[i];
              return (
                <li key={loss.title} className="glow rounded-3xl border border-border bg-card p-6 sm:p-8">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                  <h3 className="mt-5 text-2xl font-semibold leading-tight">{loss.title}</h3>
                  <p className="mt-3 text-muted-foreground">{loss.text}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-10 text-center text-lg">Every website below puts all three right.</p>
        </div>
      </section>

      <section id="price" className="scroll-mt-16 border-y border-border bg-muted/40 py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <h2 className={heading}>{say('Three websites for your practice')}</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Everyone pays the same price, in US dollars.</p>
          <div className="mt-10 grid gap-6 lg:grid-cols-3 lg:grid-rows-[repeat(5,auto)] lg:gap-y-0">
            {offers.map((offer) => (
              <article key={offer.key} className={cn('glow flex flex-col rounded-3xl bg-card p-6 sm:p-8 lg:row-span-5 lg:grid lg:grid-rows-subgrid', offer.main ? 'border-2 border-[#C9A227]' : 'border border-border')}>
                <p className="font-accent text-xl italic leading-snug text-primary">{offer.hook}</p>
                <div className="mt-5">
                  <h3 className="font-display text-3xl font-semibold leading-tight">{offer.name}</h3>
                  <p className="mt-4 text-muted-foreground">{offer.bestFor}</p>
                </div>
                <div className="mt-6">
                  <p className="font-display text-5xl font-semibold lining-nums leading-none">{offer.price}</p>
                  <p className="mt-3 text-sm text-muted-foreground">{offer.time}, once we have what we need from you</p>
                </div>
                <div className="mt-6 border-t border-border pt-6">
                  {offer.plus && <p className="mb-4 text-sm font-semibold">{offer.plus}</p>}
                  <Ticks items={offer.includes} />
                </div>
                <div className="mt-auto pt-8">
                  {offer.note && <p className="mb-4 text-sm text-muted-foreground">{offer.note}</p>}
                  <Button asChild size="lg" variant={offer.main ? 'default' : 'outline'} className="w-full"><a href={whatsapp(offer.ask)} target="_blank" rel="noopener noreferrer">Ask for This Website</a></Button>
                </div>
              </article>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-3xl text-center text-muted-foreground">Each website has set limits, such as how many pages you get. <a href="#compare" className="font-semibold text-primary underline underline-offset-4">See exactly what’s in each one</a></p>
          <article className="glow mt-8 flex flex-col items-start gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex-grow">
              <h3 className="text-2xl font-semibold">Free with a package or workshop</h3>
              <p className="mt-2 max-w-3xl text-muted-foreground">Any package or workshop of {giftFrom} comes with a one-page website as our gift, like {mid(offers[0].name)}. {general ? 'Customers see your work before they ever call. One for each business.' : 'Patients see your smiles before they ever call. One for each practice.'}</p>
            </div>
            <Button asChild size="lg" variant="outline" className="flex-shrink-0"><Link href={general ? '/services' : '/pricing'}>See the Packages</Link></Button>
          </article>

          <div id="compare" className="mt-16 scroll-mt-24">
            <h3 className="text-3xl font-semibold tracking-tight sm:text-4xl">What’s in each one</h3>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">The exact limits, side by side, so you know what you’re paying for.</p>
            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
              <table className="w-full table-fixed border-collapse text-xs sm:text-sm md:text-base">
                <thead><tr className="border-b border-border"><th scope="col" className="w-[34%] p-3 text-left font-semibold sm:p-4">What you get</th>{offers.map((offer) => <th key={offer.key} scope="col" className={cn('px-1.5 py-4 text-center font-semibold max-[359px]:px-0.5 max-[359px]:text-[0.65rem] sm:px-4', offer.main && 'bg-primary/10 text-primary')}>{bare(offer.name)}</th>)}</tr></thead>
                <tbody>
                  {compareSites.map(([name, ...values]) => (
                    <tr key={name} className="border-b border-border last:border-0">
                      <th scope="row" className="p-3 text-left font-medium sm:p-4">{name}</th>
                      {values.map((value, i) => <td key={offers[i].key} className={cn('px-1.5 py-3 text-center sm:p-4', offers[i].main && 'bg-primary/5')}><Cell value={value} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div id="client-prices" className="mt-16 scroll-mt-24">
            <h3 className="text-3xl font-semibold tracking-tight sm:text-4xl">Our clients pay less</h3>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Bought a workshop or a package from us? You don’t pay the full price for a bigger website.</p>
            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
              <table className="w-full table-fixed border-collapse text-sm sm:text-base">
                <thead><tr className="border-b border-border"><th scope="col" className="w-[38%] p-3 sm:w-[42%] text-left font-semibold sm:p-4">Who it’s for</th>{(['site-full', 'site-crm'] as const).map((key) => <th key={key} scope="col" className="p-3 text-right font-semibold max-[359px]:px-1.5 sm:p-4">{offers.find((offer) => offer.key === key)!.name}</th>)}</tr></thead>
                <tbody>
                  {clientPrices.map((row) => (
                    <tr key={row.who} className="border-b border-border last:border-0">
                      <th scope="row" className="p-3 text-left font-normal [hyphens:auto] [overflow-wrap:anywhere] sm:p-4">{row.who}</th>
                      {row.prices.map((p) => <td key={p.site} className="p-3 text-right sm:p-4"><span className={cn('block text-sm tabular-nums sm:text-lg', p.off > 0 && 'font-semibold text-primary')}>{p.price}</span>{p.off > 0 && <span className="block text-xs text-muted-foreground sm:text-sm">{p.off}% off</span>}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 max-w-3xl text-sm text-muted-foreground">{discountRule}</p>
          </div>
          <p className="mx-auto mt-10 max-w-3xl text-center text-sm text-muted-foreground">Your web address, hosting and later changes are separate. We agree what’s included, the price and the date in writing before any work starts.</p>
        </div>
      </section>

      <section id="our-websites" className="scroll-mt-16 py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <h2 className={heading}>Judge our work on your own phone</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{general ? 'This one is ours. Open it the way a customer would open yours, and decide if you’d like us to build it.' : 'This one is ours, not a dental practice’s. Open it the way a patient would open yours, and decide if you’d like us to build it.'}</p>
          <div className="mt-10 space-y-8">
            {websites.map((site) => (
              <article key={site.address} className="glow grid gap-8 rounded-3xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-12">
                <Screens {...site} />
                <div>
                  <h3 className="text-3xl font-semibold">{site.name}</h3>
                  <p className="mb-6 mt-3 text-lg text-muted-foreground">{site.about}</p>
                  <Ticks items={site.built} />
                  <Button asChild variant="outline" className="mt-8"><a href={site.address} target="_blank" rel="noopener noreferrer">Open the website<ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" /></a></Button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <h2 className={heading}>How it works</h2>
          <ol className="relative mt-10 grid gap-8 before:absolute before:left-0 before:right-1/4 before:top-[1.4rem] before:hidden before:h-[3px] before:rounded-full before:bg-gradient-to-r before:from-[#8C6F14] before:via-[#F0D98A] before:to-[#A8861B] sm:grid-cols-2 lg:grid-cols-4 lg:before:block">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-[#C9A227] ring-8 ring-background font-display text-2xl font-semibold lining-nums text-[#0F1B2D]" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-4 text-2xl font-semibold leading-tight">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={cn('top-band relative overflow-hidden py-16', general && 'dark')}>
        <NetField />
        <div className="container relative mx-auto max-w-4xl px-6 text-center">
          <h2 className={heading}>Already have a website?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-quiet">{say('See it the way a new patient does.')} Type your address to find out what they’d notice, and what to fix first. It’s free.</p>
          <Button asChild size="lg" className="mt-8 h-14 px-8 text-base font-semibold"><a href={general ? '/website-check' : '/website-check/dental'}>Check My Website Free</a></Button>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto max-w-3xl px-6">
          <h2 className={heading}>Common questions</h2>
          <Accordion type="single" collapsible className="mt-8">
            {websiteFaqs.map((faq) => (
              <AccordionItem key={faq.question} value={faq.question}>
                <AccordionTrigger className="text-left text-lg">{faq.question}</AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg"><a href={whatsapp(ASK)} target="_blank" rel="noopener noreferrer">Start on WhatsApp</a></Button>
            <Button asChild size="lg" variant="outline"><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">Book a Growth Call</a></Button>
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
  );
};

export default WebsitesPage;
