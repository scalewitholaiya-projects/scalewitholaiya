import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PayPage } from '@/components/pay/PayPage';
import { practice } from '@/lib/leads/config';
import type { Shown, View } from '@/lib/leads/pay';

export const metadata: Metadata = { title: 'Practice: the payment page', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** The payment page with a made-up client. Not on the live website. Add ?show=paid, dollars, checking, stopped, error or gone. */
export default async function PracticePay({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  if (!practice()) notFound();
  const { show } = await searchParams;
  const shown: Shown = { what: 'First half of the Never-Closed Front Desk', amount: show === 'dollars' ? 1607 : 2_249_800, currency: show === 'dollars' ? 'USD' : 'NGN', number: 'SWO-2027-000', name: 'Bright Rooms Cleaning (made up)' };
  const view: View = show === 'gone' || show === 'stopped' || show === 'error' ? { state: show }
    : show === 'checking' ? { state: 'checking', shown }
      : show === 'paid' ? { state: 'paid', shown, paid: { at: new Date().toISOString(), ref: 'made-up-reference', amount: shown.amount, how: 'paystack' } }
        : { state: 'open', shown, test: false };
  return <PayPage view={view} />;
}
