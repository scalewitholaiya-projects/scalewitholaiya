import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandMark';
import { dateText, money } from '@/lib/leads/deal';
import type { View } from '@/lib/leads/pay';
import { lagosDay } from '@/lib/leads/score';
import { PayButton } from './PayButton';
import { PrintButton } from './PrintButton';

const HELP = 'https://wa.me/2348100985574';
const Row = ({ name, children }: { name: string; children: ReactNode }) => <div className="flex items-baseline justify-between gap-6 border-b py-3 text-sm last:border-0"><dt className="text-muted-foreground">{name}</dt><dd className="text-right font-medium tabular-nums">{children}</dd></div>;

const Frame = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-5 py-10 sm:py-16">
    <BrandLogo className="mb-10 h-12 w-auto self-start text-foreground" title="Scale with Olaiya" />
    <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
    {children}
    <footer className="mt-auto border-t pt-6 text-sm text-muted-foreground print:mt-10">
      <p>Scale with Olaiya Limited, RC 8910856, Lagos, Nigeria</p>
      <p className="mt-1">Questions? <a className="font-medium text-primary underline underline-offset-4" href={HELP}>Message Ismail on WhatsApp</a> or email info@scalewitholaiya.com</p>
    </footer>
  </main>
);
const PLAIN: Record<'gone' | 'stopped' | 'error', [string, string]> = {
  gone: ['This payment link isn’t open', 'It may have been cancelled, or copied without its last letters. Message Ismail and he’ll send you the right one.'],
  stopped: ['You can’t pay here just now', 'The page is paused. Please message Ismail, and he’ll tell you when it’s open or send you another way to pay.'],
  error: ['This page didn’t load', 'If you’ve just paid, please don’t pay again. Open your link once more in a few minutes, or message Ismail and he’ll check it for you.'],
};

/** What a client sees at their payment link. "pay" says which payment the button is for, and is left out on the practice page. */
export function PayPage({ view, pay }: { view: View; pay?: { card: string; link: string } }) {
  if (view.state === 'gone' || view.state === 'stopped' || view.state === 'error') return <Frame title={PLAIN[view.state][0]}><p className="mb-10 mt-4 text-muted-foreground">{PLAIN[view.state][1]}</p></Frame>;
  const { shown } = view;
  const total = money(shown.amount, shown.currency);
  if (view.state === 'checking') return (
    <Frame title="We’re checking your payment"><p className="mb-10 mt-4 text-muted-foreground">Paystack hasn’t told us yet whether your payment of {total} went through. Please don’t pay again. A bank transfer can take a few minutes, so open this link again soon, or message Ismail.</p></Frame>
  );
  if (view.state === 'paid') {
    const { paid } = view;
    return (
      <Frame title={paid.test ? 'Test payment received' : 'Thank you. Your payment has arrived'}>
        <p className="mt-4 text-muted-foreground">{paid.test ? 'This was a test. No money moved, and this isn’t a receipt.' : 'This is your receipt. Keep this page, or save it as a PDF.'}</p>
        <dl className="my-8 rounded-xl border px-5 py-2">
          <Row name="Paid by">{shown.name}</Row>
          <Row name="For">{shown.what}</Row>
          {shown.number && <Row name="Invoice">{shown.number}</Row>}
          <Row name="Amount paid"><span className="text-lg font-semibold">{money(paid.amount, shown.currency)}</span></Row>
          <Row name="Date">{dateText(lagosDay(paid.at))}</Row>
          <Row name="Reference"><span className="break-all text-xs">{paid.ref}</span></Row>
        </dl>
        {!paid.test && <PrintButton />}
      </Frame>
    );
  }
  return (
    <Frame title={shown.what}>
      <p className="mt-3 text-muted-foreground">For {shown.name}{shown.number ? `. Invoice ${shown.number}` : ''}{shown.due ? `. Due ${dateText(shown.due)}` : ''}</p>
      {view.test && <p className="mt-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">Test mode. No money will move.</p>}
      <section className="my-8 rounded-xl border p-5 sm:p-6">
        <p className="text-sm text-muted-foreground">To pay</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums sm:text-5xl">{total}</p>
        <p className="mt-3 text-sm text-muted-foreground">{shown.currency === 'NGN' ? 'The amount on your invoice, in naira. It’s fixed, and we add nothing to it.' : 'The amount on your invoice, in United States dollars. We add nothing to it.'}</p>
      </section>
      <PayButton {...pay} label={`Pay ${total}`} />
      <ul className="mb-10 mt-6 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        <li>You’ll pay on Paystack’s secure page. We never see your card.</li>
        <li>Your signed agreement applies, or our <Link className="font-medium text-primary underline underline-offset-4" href="/terms">Terms of Service</Link> if there isn’t one.</li>
      </ul>
    </Frame>
  );
}
