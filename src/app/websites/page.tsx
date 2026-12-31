import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ExternalLink } from 'lucide-react';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { giftFrom } from '@/content/brand-kits';
import { BOOKING_LINK } from '@/content/booking';
import { clientPrices, discountRule, offers, steps, websiteFaqs, websites } from '@/content/websites';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Websites | Scale with Olaiya',
  description: 'Let us help you build a clear website that works well on phones and makes it easy for customers to contact you. See what we built for ourselves.',
};

const whatsapp = (message: string) => `https://wa.me/2348100985574?text=${encodeURIComponent(message)}`;
const ASK = 'Hi Ismail, I’d like your team to help me build a website.';
const heading = 'text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl';

const Ticks = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items.map((item) => <li key={item} className="flex items-start gap-3"><Check className="mt-1 h-5 w-5 flex-none text-primary" aria-hidden="true" /><span>{item}</span></li>)}
  </ul>
);

const Screens = ({ name, computer, phone, first }: { name: string; computer: string; phone: string; first?: boolean }) => (
  <div className="relative pb-8 pr-6 sm:pr-10">
    <div className="overflow-hidden rounded-xl border border-white/15 bg-[#1B2C43] shadow-2xl">
      <div className="flex gap-1.5 px-4 py-2.5" aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-[#B9C4D0]/40" />)}</div>
      <Image src={computer} alt={`${name} on a computer`} width={1600} height={1000} priority={first} sizes="(min-width: 1024px) 40rem, 95vw" className="w-full" />
    </div>
    <div className="absolute bottom-0 right-0 w-[24%] overflow-hidden rounded-[1rem] border-4 border-[#C9A227] bg-[#0F1B2D] shadow-2xl sm:rounded-[1.4rem]">
      <Image src={phone} alt={`${name} on a phone`} width={780} height={1600} priority={first} sizes="(min-width: 1024px) 10rem, 24vw" className="w-full" />
    </div>
  </div>
);

const WebsitesPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow">
      <section className="dark overflow-hidden bg-[#0F1B2D] text-white">
        <div className="container mx-auto grid items-center gap-12 px-6 pb-16 pt-28 md:pb-20 lg:min-h-[44rem] lg:grid-cols-[1fr_1.15fr]">
          <div className="min-w-0">
            <p className="text-sm/6 text-[#B9C4D0]">Websites for small and medium businesses</p>
            <h1 className="mt-3 text-balance text-5xl font-semibold tracking-tight md:text-6xl">Let’s help you build one</h1>
            <p className="mt-4 max-w-xl text-lg text-[#B9C4D0]">A clear website that looks good on every phone and makes it easy for people to contact you. See what we built for ourselves.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-14 px-8 text-base font-semibold"><a href={whatsapp(ASK)} target="_blank" rel="noopener noreferrer">Start on WhatsApp</a></Button>
              <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base"><a href="#our-websites">See our websites</a></Button>
            </div>
          </div>
          <div className="min-w-0"><Screens {...websites[0]} first /></div>
        </div>
      </section>

      <section id="our-websites" className="scroll-mt-16 py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <h2 className={heading}>Websites we’ve built</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">Open one, try it on your phone, and decide if you’d like us to build yours.</p>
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

      <section id="price" className="scroll-mt-16 border-y border-border bg-muted/40 py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <h2 className={heading}>Three websites to choose from</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">One price for everyone, wherever you live. If your business is in Nigeria, you pay the same price in naira.</p>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {offers.map((offer) => (
              <article key={offer.key} className={cn('glow flex flex-col rounded-3xl bg-card p-6 sm:p-8', offer.main ? 'border-2 border-[#C9A227]' : 'border border-border')}>
                <h3 className="text-2xl font-semibold">{offer.name}</h3>
                <p className="mt-2 text-muted-foreground lg:min-h-12">{offer.bestFor}</p>
                <p className="mt-5 font-display text-5xl font-semibold lining-nums leading-none">{offer.price}</p>
                <p className="mb-6 mt-3 text-sm text-muted-foreground">{offer.time}, once we have what we need from you</p>
                {offer.plus && <p className="mb-4 text-sm font-semibold">{offer.plus}</p>}
                <Ticks items={offer.includes} />
                <div className="mt-auto pt-8">
                  {offer.note && <p className="mb-4 text-sm text-muted-foreground">{offer.note}</p>}
                  <Button asChild size="lg" variant={offer.main ? 'default' : 'outline'} className="w-full"><a href={whatsapp(offer.ask)} target="_blank" rel="noopener noreferrer">Ask for This Website</a></Button>
                </div>
              </article>
            ))}
          </div>
          <article className="glow mt-6 flex flex-col items-start gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex-grow">
              <h3 className="text-2xl font-semibold">Free with a package or workshop</h3>
              <p className="mt-2 max-w-3xl text-muted-foreground">Any package or workshop of {giftFrom} comes with a one-page website as our gift, like the Landing Page. One for each business.</p>
            </div>
            <Button asChild size="lg" variant="outline" className="flex-shrink-0"><Link href="/pricing">See the Packages</Link></Button>
          </article>

          <div id="client-prices" className="mt-16 scroll-mt-24">
            <h3 className="text-3xl font-semibold tracking-tight sm:text-4xl">Our clients pay less</h3>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Bought a workshop or a package from us? Here’s your price.</p>
            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
              <table className="w-full table-fixed border-collapse text-sm sm:text-base">
                <thead><tr className="border-b border-border"><th scope="col" className="w-[38%] p-3 sm:w-[42%] text-left font-semibold sm:p-4">Who it’s for</th>{(['site-full', 'site-crm'] as const).map((key) => <th key={key} scope="col" className="p-3 text-right font-semibold sm:p-4">{offers.find((offer) => offer.key === key)!.name}</th>)}</tr></thead>
                <tbody>
                  {clientPrices.map((row) => (
                    <tr key={row.who} className="border-b border-border last:border-0">
                      <th scope="row" className="p-3 text-left font-normal sm:p-4">{row.who}</th>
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

      <section className="py-16 md:py-24">
        <div className="container mx-auto max-w-6xl px-6">
          <h2 className={heading}>How it works</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-[#C9A227] font-display text-2xl font-semibold lining-nums text-[#0F1B2D]" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-4 text-2xl font-semibold leading-tight">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="dark relative overflow-hidden bg-[#0F1B2D] py-16 text-white">
        <div className="container mx-auto max-w-4xl px-6 text-center">
          <h2 className={heading}>Already have a website?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[#B9C4D0]">Type your address and see what a new customer would notice, and what to fix first. It’s free.</p>
          <Button asChild size="lg" className="mt-8 h-14 px-8 text-base font-semibold"><a href="/website-check">Check My Website Free</a></Button>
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

export default WebsitesPage;
