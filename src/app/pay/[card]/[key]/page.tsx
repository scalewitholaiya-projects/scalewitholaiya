import type { Metadata } from 'next';
import { PayPage } from '@/components/pay/PayPage';
import { viewPayment, type View } from '@/lib/leads/pay';

/** The address holds a private key, so it is kept out of search and out of the address other sites are told. */
export const metadata: Metadata = { title: 'Payment | Scale with Olaiya', robots: { index: false, follow: false }, referrer: 'same-origin' };
export const dynamic = 'force-dynamic';

export default async function Pay({ params }: { params: Promise<{ card: string; key: string }> }) {
  const { card, key } = await params;
  let view: View = { state: 'error' };
  try { view = await viewPayment(card, key); } catch (error) { console.error('Payments: a payment page could not be shown', error instanceof Error ? error.message : 'error'); }
  return <PayPage view={view} pay={{ card, link: key }} />;
}
