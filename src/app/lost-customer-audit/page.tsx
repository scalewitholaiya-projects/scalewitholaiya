import type { Metadata } from 'next';
import { ArrowRight, CalendarCheck, Check } from 'lucide-react';
import Flow3D from '@/components/Flow3D';
import Footer from '@/components/Footer';
import { GuaranteeBox } from '@/components/GuaranteeBox';
import Header from '@/components/Header';
import { LeadLine } from '@/components/LeadLine';
import NetField from '@/components/NetField';
import { Button } from '@/components/ui/button';
import { BOOKING_LINK } from '@/content/booking';
import { auditGuaranteeGeneral, generalAudit as a } from '@/content/general-audit';
import { OTHER } from '@/content/tool-state';

const title = `${a.name} | Scale with Olaiya`, description = a.promise;
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: 'website', url: `https://www.scalewitholaiya.com${a.path}`, images: [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }] },
};

const heading = 'text-3xl font-semibold tracking-tight md:text-4xl';
const Call = ({ gold }: { gold?: boolean }) => (
  <Button asChild size="lg" className={`h-14 px-7 text-base font-semibold ${gold ? 'bg-[#C9A227] text-[#0F1B2D] hover:bg-[#D9B544]' : ''}`}><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer"><CalendarCheck aria-hidden="true" />Book a free Growth Call</a></Button>
);

export default function LostCustomerAuditPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        <section className="dark top-band relative overflow-hidden">
          <NetField />
          <div className="container relative mx-auto grid items-center gap-x-10 gap-y-6 px-6 pb-14 pt-28 md:pb-20 lg:grid-cols-2">
            <div className="min-w-0">
            <p className="inline-flex items-center gap-2.5 rounded-3xl bg-foreground/5 px-4 py-1.5 text-sm font-medium ring-1 ring-inset ring-foreground/15"><span className="h-2 w-2 flex-none rounded-full bg-[#C9A227]" />{a.name}</p>
            <h1 className="mt-6 text-balance text-5xl font-semibold leading-[1.02] tracking-tight md:text-6xl">Find out where your customers <span className="font-accent font-medium italic text-primary">slip away.</span></h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">{a.feel}</p>
            <p className="mt-4 max-w-2xl text-lg font-medium leading-relaxed">{a.promise}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Call />
              <Button asChild variant="outline" className="h-12 bg-transparent px-6"><a href={`/${OTHER}`}>See what last month cost you<ArrowRight aria-hidden="true" /></a></Button>
            </div>
            <p className="mt-4 text-sm text-soft">The audit is {a.price}, paid once. The call comes first, and it’s free.</p>
            </div>
            <Flow3D kind="audit" className="mx-auto w-full min-w-0 max-w-xl lg:max-w-none" />
          </div>
        </section>

        <div className="container mx-auto max-w-4xl px-6 py-14 md:py-20">
          <h2 className={heading}>What you walk away with</h2>
          <ul className="mt-8 space-y-4">{a.includes.map((x) => <li key={x} className="flex items-start gap-3"><Check className="mt-1 h-5 w-5 flex-none text-primary" aria-hidden="true" /><LeadLine text={x} /></li>)}</ul>

          <h2 className={`mt-16 ${heading}`}>How it goes</h2>
          <ol className="mt-8 divide-y border-y">
            {a.steps.map(([name, text], i) => (
              <li key={name} className="flex gap-5 py-6"><span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-primary font-display text-lg font-semibold text-primary-foreground" aria-hidden="true">{i + 1}</span><div><h3 className="text-xl font-semibold">{name}</h3><p className="mt-1 text-muted-foreground">{text}</p></div></li>
            ))}
          </ol>

          <section id="guarantee" className="mt-16 scroll-mt-28">
            <h2 className={heading}>How the guarantee works</h2>
            <GuaranteeBox className="mt-6 text-lg">{auditGuaranteeGeneral}</GuaranteeBox>
            <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">{a.guarantee.map((x) => <p key={x}>{x}</p>)}</div>
          </section>

          <section className="mt-16 rounded-3xl bg-[#0F1B2D] dark:bg-[#0B5E4E] p-6 text-white sm:p-10">
            <h2 className="max-w-2xl text-balance text-3xl font-semibold leading-tight md:text-4xl">Someone asked you last night. Did they hear back?</h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#D5DCE4]">On a free 20-minute call, we look at your numbers with you, and you know the first thing to fix. {a.privacy}</p>
            <div className="mt-7"><Call gold /></div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
