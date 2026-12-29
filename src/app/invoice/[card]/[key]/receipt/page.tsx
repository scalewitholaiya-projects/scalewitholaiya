import type { Metadata } from 'next';
import { InvoicePage } from '@/components/invoice/InvoiceSheet';
import { viewInvoice } from '@/lib/leads/billing';
import type { InvoiceView } from '@/lib/leads/invoice';

export const metadata: Metadata = { title: 'Receipt | Scale with Olaiya', robots: { index: false, follow: false }, referrer: 'same-origin' };
export const dynamic = 'force-dynamic';

/** The receipt for an invoice that is paid. Until then, this shows the invoice. */
export default async function Receipt({ params }: { params: Promise<{ card: string; key: string }> }) {
  const { card, key } = await params;
  let view: InvoiceView = { state: 'error' };
  try { view = await viewInvoice(card, key); } catch (error) { console.error('Invoices: a receipt could not be shown', error instanceof Error ? error.message : 'error'); }
  return <InvoicePage view={view} here={`/invoice/${card}/${key}`} receipt={'doc' in view && Boolean(view.doc.receipt)} />;
}
