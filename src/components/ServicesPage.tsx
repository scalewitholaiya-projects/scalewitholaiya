import type { Pathway } from '@/content/pathways';
import { BOOKING_LINK } from '@/content/booking';
import { numbers } from '@/content/numbers';
import Link from 'next/link';
import { ArrowDown, Check, Globe, Minus, StarIcon } from 'lucide-react';
import BrandLogos from '@/components/BrandLogos';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { GuaranteeBox } from '@/components/GuaranteeBox';
import { LeadLine } from '@/components/LeadLine';
import NetField from '@/components/NetField';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { GoogleIcon } from '@/components/ui/icons';
import { SERVICES_WORDS, forGeneral } from '@/content/for-general';
import { AUDIT_PRICE } from '@/content/pricing';
import { cn } from '@/lib/utils';

const CallButton = ({ children = 'Book a Growth Call', ...props }: React.ComponentProps<typeof Button>) => (
  <Button asChild {...props}><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">{children}</a></Button>
);

const Ticks = ({ items }: { items: string[] }) => (
  <ul className="space-y-3 text-sm">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-3"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" /><LeadLine text={item} /></li>
    ))}
  </ul>
);

const Price = ({ children, className }: { children: string; className?: string }) => (
  <span className={cn('font-display font-semibold lining-nums leading-none', className)}>{children}</span>
);

const SectionHead = ({ step, title, text }: { step: string; title: string; text: string }) => (
  <header className="mx-auto mb-12 max-w-3xl text-center">
    <p className="text-sm font-medium text-primary">{step}</p>
    <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
    <p className="mt-4 text-lg text-muted-foreground">{text}</p>
  </header>
);

const Cell = ({ value }: { value: boolean | string }) => {
  if (typeof value === 'string') return <span className="lining-nums">{value}</span>;
  return value
    ? <><Check className="mx-auto h-5 w-5 text-primary" aria-hidden="true" /><span className="sr-only">Included</span></>
    : <><Minus className="mx-auto h-5 w-5 text-muted-foreground/60" aria-hidden="true" /><span className="sr-only">Not included</span></>;
};

/** The Services page. Dental practices and every other business each have their own, with the same prices and limits. */
const ServicesPage = ({ side }: { side: Pathway }) => {
  const general = side === 'general', say = general ? forGeneral : <T,>(words: T): T => words;
  const { packages, paying, carePlans, startSmall, comparison, faqs: pricingFaqs } = SERVICES_WORDS[side];
  const paths = say([
    { href: '#growth-engine', title: 'Build it for me', text: 'We set up the full system in your practice.' },
    { href: '#monthly-care', title: 'Look after it for me', text: 'Monthly care once it’s running.' },
    { href: '#start-small', title: 'Let me start small', text: `The $${AUDIT_PRICE} Lost Patient Audit, a workshop or a website.` },
  ]);
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pricingFaqs.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer } })),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className={cn('flex-grow', !general && 'pt-16')}>
        <section className={cn('top-band relative overflow-hidden', general && 'dark')}>
          <div className="hero-glow" aria-hidden="true" />
          <NetField />
          <div className={cn('container relative mx-auto px-6 pb-14 text-center md:pb-20', general ? 'pt-28 md:pt-32' : 'pt-14 md:pt-20')}>
            <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight md:text-6xl">Services and Prices for <span className="text-primary">{general ? 'Your Business' : 'Your Dental Practice'}</span></h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-quiet">{general ? 'We set up a system in your business that answers every enquiry quickly, and follows up until they buy or say no.' : 'We set up a system in your practice that answers every braces, aligner and implant enquiry quickly, and follows up until they book or say no.'}</p>
            <p className="mx-auto mt-4 max-w-2xl text-quiet">Not sure where to start? <a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">Book the free 20-minute Growth Call</a>. If we’re a good fit, the ${AUDIT_PRICE} {say('Lost Patient Audit')} comes next.</p>
            <nav aria-label="Ways to work with me" className="mx-auto mt-10 grid max-w-4xl gap-4 text-left sm:grid-cols-3">
              {paths.map((p) => (
                <a key={p.href} href={p.href} className="glow group flex items-start justify-between gap-3 rounded-2xl border border-foreground/15 bg-white/90 dark:bg-[#1B2C43]/80 p-5 transition hover:border-primary">
                  <span><span className="block font-semibold">{p.title}</span><span className="mt-1 block text-sm text-quiet">{p.text}</span></span>
                  <ArrowDown className="mt-1 h-4 w-4 flex-shrink-0 text-primary transition-transform group-hover:translate-y-1" aria-hidden="true" />
                </a>
              ))}
            </nav>
          </div>
        </section>

        <section id="growth-engine" className="scroll-mt-16 py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHead step="Build it for me" title="The AI Business Growth Engine" text={general ? 'A customer who hears nothing asks someone else. This is the system that answers them, follows up and helps them buy, even when you’re busy.' : 'A patient who hears nothing asks another dentist. This is the system that answers them, follows up and helps them book, even when your front desk is busy.'} />
            <div className="mx-auto grid max-w-6xl items-stretch gap-8 lg:grid-cols-3 lg:grid-rows-[repeat(5,auto)] lg:gap-x-6 lg:gap-y-0">
              {packages.map((pkg) => (
                <article key={pkg.name} className={cn('glow relative flex flex-col rounded-2xl border bg-card p-6 sm:p-8 lg:row-span-5 lg:grid lg:grid-rows-subgrid', pkg.main ? 'border-2 border-primary shadow-xl' : 'border-border')}>
                  {pkg.main && <p className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-foreground">Our main package</p>}
                  <p className="font-accent text-xl italic leading-snug text-primary">{pkg.hook}</p>
                  <div className="mt-5">
                    <h3 className="font-display text-3xl font-semibold leading-tight">{pkg.name}</h3>
                    <p className="mt-4 font-semibold">{pkg.line}</p>
                  </div>
                  <div className="mt-6">
                    <p><span className="block text-sm text-muted-foreground">From</span><Price className="text-5xl">{pkg.price}</Price></p>
                    <p className="mt-3 text-sm text-muted-foreground">Estimated build time: <span className="text-foreground">{pkg.time.toLowerCase()}</span></p>
                  </div>
                  <CallButton className="mt-6 w-full" variant={pkg.main ? 'default' : 'outline'} />
                  <div className="mt-6 border-t border-border pt-6">
                    <p className="mb-5 text-muted-foreground">{pkg.bestFor}</p>
                    {pkg.plus && <p className="mb-4 text-sm font-semibold">{pkg.plus}</p>}
                    <Ticks items={pkg.includes} />
                  </div>
                </article>
              ))}
            </div>
            <p className="mx-auto mt-10 max-w-3xl text-center text-muted-foreground">Each package covers a set number of channels, assistants and forms. <a href="#comparison" className="font-semibold text-primary underline underline-offset-4">See exactly what’s in each one</a></p>
            <dl className="mx-auto mt-12 grid max-w-6xl gap-6 border-y border-border py-8 sm:grid-cols-3 lg:gap-10">
              {paying.map((item) => (
                <div key={item.title}><dt className="font-display text-2xl font-semibold lining-nums">{item.title}</dt><dd className="mt-2 text-muted-foreground">{item.text}</dd></div>
              ))}
            </dl>
            <p className="mx-auto mt-10 max-w-3xl text-center text-sm text-muted-foreground">
              We agree the scope and price in writing before any work starts. Advertising, software subscriptions, call minutes and messaging costs are separate, and we explain them up front.
            </p>
            <div className="glow mx-auto mt-10 flex max-w-4xl flex-col items-center gap-5 rounded-2xl border-2 border-[#C9A227] bg-card p-6 text-center sm:flex-row sm:p-8 sm:text-left">
              <Globe className="h-10 w-10 flex-shrink-0 text-primary" aria-hidden="true" />
              <p className="flex-grow"><span className="block font-display text-2xl font-semibold">A free one-page website with every package</span><span className="mt-1 block text-muted-foreground">{say('Patients look you up on their phone before they call. This page shows them your practice and makes it easy to contact you. Need more pages? Clients pay less for our bigger websites. If your branding needs fixing, you also get our Small Brand Kit free.')}</span></p>
              <Button asChild variant="outline" className="flex-shrink-0"><Link href={general ? '/services/websites' : '/websites'}>See Our Websites</Link></Button>
            </div>
          </div>
        </section>

        <section id="monthly-care" className="scroll-mt-16 bg-secondary/30 py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHead step="Look after it for me" title="Monthly Care" text={general ? 'Your products, prices and team will change. This optional support keeps your system right for your customers when they do.' : 'Your treatments, prices and team will change. This optional support keeps your system right for your patients when they do.'} />
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 xl:grid-cols-4">
              {carePlans.map((plan) => (
                <article key={plan.name} className="glow flex flex-col rounded-2xl border border-border bg-card p-6">
                  <h3 className="text-xl font-semibold">{plan.name}</h3>
                  <p className="mt-3"><Price className="text-3xl">{plan.price}</Price> <span className="whitespace-nowrap text-sm text-muted-foreground">a month</span></p>
                  <p className="mb-6 mt-3 text-muted-foreground">{plan.summary}</p>
                  <Ticks items={plan.includes} />
                </article>
              ))}
            </div>
            <p className="mt-8 text-center text-sm text-muted-foreground">Your price depends on the size of your system. You can stop on any day before the new month begins.</p>
          </div>
        </section>

        <section id="start-small" className="scroll-mt-16 py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHead step="Let me start small" title="Not Ready for a Full System?" text={say('You don’t have to guess where patients slip away. Start with the Lost Patient Audit, or teach your team to use AI themselves.')} />
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
              {startSmall.map((item) => (
                <article key={item.name} className="glow flex flex-col rounded-2xl border border-border bg-card p-6 md:last:odd:col-span-2">
                  <h3 className="text-xl font-semibold">{item.name}</h3>
                  <p className="mt-3 text-muted-foreground">{item.summary}</p>
                  <dl className="my-6 space-y-3 border-y border-border py-5">
                    {item.prices.map((p) => (
                      <div key={p.label} className="flex items-baseline justify-between gap-4">
                        <dt className="text-sm text-muted-foreground">{p.label}</dt>
                        <dd className="text-right">{p.price.startsWith('$') ? <Price className="text-2xl">{p.price}</Price> : <span className="text-sm font-semibold">{p.price}</span>}</dd>
                      </div>
                    ))}
                  </dl>
                  <Ticks items={item.includes} />
                  {item.guarantee && <GuaranteeBox className="mt-6">{item.guarantee} <a href="#audit-guarantee" className="font-medium text-primary hover:underline">How it works</a></GuaranteeBox>}
                  <div className="mt-auto pt-6">{item.link ? <Button asChild variant="outline" className="w-full"><Link href={item.link.href}>{item.link.label}</Link></Button> : <CallButton variant="outline" className="w-full" />}</div>
                </article>
              ))}
            </div>
            <p className="mt-8 text-center text-muted-foreground">Want to try something today? <Link href={general ? '/shop' : '/shop/dental'} className="font-medium text-primary hover:underline">Use the free tools</Link></p>
          </div>
        </section>

        <section id="comparison" className="scroll-mt-16 bg-secondary/30 py-20">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <header className="mb-10 text-center">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Compare All Plans</h2>
              <p className="mt-4 text-lg text-muted-foreground">The exact channels, assistants and forms in each package, side by side.</p>
            </header>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
              <table className="w-full table-fixed border-collapse text-xs sm:text-sm md:text-base">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="w-[31%] p-3 text-left font-semibold sm:w-[34%] sm:p-4">What you get</th>
                    {packages.map((p) => <th key={p.name} scope="col" className={cn('px-1 py-4 text-center text-[11px] font-semibold sm:px-4 sm:text-sm md:text-base', p.main && 'bg-primary/10 text-primary')}>{p.short}</th>)}
                  </tr>
                </thead>
                {comparison.map((group) => (
                  <tbody key={group.title}>
                    <tr className="bg-muted"><th scope="colgroup" colSpan={4} className="p-3 text-left font-display text-xl font-semibold sm:p-4">{group.title}</th></tr>
                    {group.rows.map(([name, ...values]) => (
                      <tr key={name} className="border-b border-border last:border-0">
                        <th scope="row" className="p-3 text-left font-medium sm:p-4">{name}</th>
                        {values.map((v, i) => <td key={packages[i].name} className={cn('px-1.5 py-3 text-center sm:p-4', packages[i].main && 'bg-primary/5')}><Cell value={v} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
            <div className="mt-8 text-center"><CallButton size="lg">Talk It Through on a Free Call</CallButton></div>
          </div>
        </section>

        {/* Social Proof Section */}
        <section className="py-20 bg-background">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">Businesses I’ve Worked With</h2>
                <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
                    {general ? <>Work with a strategist trusted by {numbers.brands} brands.</> : <>Work with a strategist trusted by {numbers.brands} brands, who now focuses on private dental practices.</>}
                </p>

                <BrandLogos className="mt-12" />

                <a href="https://g.page/r/CfmNlDiguvFYEBM/review" target="_blank" rel="noopener noreferrer" className="mt-16 max-w-2xl mx-auto block group">
                    <div className="glass-card p-6 md:p-8 rounded-2xl group-hover:bg-accent/50 transition-colors">
                        <div className="flex items-start gap-4">
                            <Avatar>
                                <AvatarFallback>PE</AvatarFallback>
                            </Avatar>
                            <div className="text-left">
                                <p className="font-semibold">Peritus Engineering</p>
                                 <div className="flex items-center gap-1.5 mt-1">
                                    <div className="flex items-center gap-0.5">
                                        {[...Array(5)].map((_,i) => <StarIcon key={i} className="w-4 h-4 text-yellow-400 fill-current" />)}
                                    </div>
                                </div>
                            </div>
                            <div className="ml-auto">
                                <GoogleIcon className="w-6 h-6"/>
                            </div>
                        </div>
                        <blockquote className="mt-4 text-left text-muted-foreground">
                            “I have been really impressed by the works of Olaiya. He stands out.”
                        </blockquote>
                    </div>
                </a>
            </div>
        </section>
        
        <section id="faq" className="bg-secondary/30 py-20">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <header className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Frequently Asked Questions</h2>
              <p className="mt-3 text-muted-foreground">Straight answers about the services, the prices and what happens next.</p>
            </header>
            <Accordion type="single" collapsible className="mx-auto mt-10 w-full max-w-4xl space-y-4">
              {pricingFaqs.map((faq, index) => (
                <AccordionItem id={faq.id} key={faq.question} value={`item-${index}`} className="scroll-mt-24 rounded-lg border border-border bg-card p-1">
                  <AccordionTrigger className="p-4 text-left text-lg font-semibold lining-nums hover:no-underline">{faq.question}</AccordionTrigger>
                  <AccordionContent className="p-4 pt-0"><p className="text-base text-muted-foreground">{faq.answer}</p></AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="mt-10 text-center text-muted-foreground">Still have a question? <a href="https://wa.me/2348100985574" target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">Ask me on WhatsApp</a></p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ServicesPage;
