import type { Metadata } from 'next';
import { InvoicePage } from '@/components/invoice/InvoiceSheet';
import { viewInvoice } from '@/lib/leads/billing';
import type { InvoiceView } from '@/lib/leads/invoice';

/** The address holds a private key, so it is kept out of search and out of the address other sites are told. */
export const metadata: Metadata = { title: 'Invoice | Scale with Olaiya', robots: { index: false, follow: false }, referrer: 'same-origin' };
export const dynamic = 'force-dynamic';

export default async function Invoice({ params }: { params: Promise<{ card: string; key: string }> }) {
  const { card, key } = await params;
  let view: InvoiceView = { state: 'error' };
  try { view = await viewInvoice(card, key); } catch (error) { console.error('Invoices: an invoice page could not be shown', error instanceof Error ? error.message : 'error'); }
  const next = 'doc' in view ? view.doc.replacedBy : undefined;
  return <InvoicePage view={view} here={`/invoice/${card}/${key}`} replaced={next && `/invoice/${card}/${next.key}`} />;
}
