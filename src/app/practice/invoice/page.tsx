import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InvoicePage } from '@/components/invoice/InvoiceSheet';
import { practice } from '@/lib/leads/config';
import { careNote, caresOf } from '@/lib/leads/care-plan';
import { giveReceipt, invoiceView, issue, lineUp, sampleLead } from '@/lib/leads/invoice';
import { practiceCare } from '@/lib/leads/practice-care';
import { PRACTICE_BILLING, takeFrom } from '@/lib/leads/practice-invoices';

export const metadata: Metadata = { title: 'Practice: an invoice', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** A client's invoice page with made-up details. Not on the live website. Add ?show=dollars, paid, receipt, paused, cancelled, replaced or gone. For Monthly Care: care or stopped. */
export default async function PracticeInvoice({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  if (!practice()) notFound();
  const { show = '' } = await searchParams;
  if (show === 'gone' || show === 'error') return <InvoicePage view={{ state: show }} here="/practice/invoice" />;
  const lead = sampleLead(), billing = PRACTICE_BILLING(), take = takeFrom({}), now = new Date().toISOString();
  if (show === 'care' || show === 'stopped') {
    const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
    const make = (name: string, business: string, days: number) => ({ ...sampleLead(), id: name, name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, business: { name: business }, createdAt: at(days), stage: 'ready', stageAt: at(days), deal: undefined, history: [] }) as unknown as ReturnType<typeof sampleLead>;
    const list = practiceCare(make, billing, take).flatMap((l) => caresOf(l)).filter((c) => (show === 'stopped') === Boolean(c.care.stop) && !c.care.ended), c = list[0], bill = c.deal.payments.filter((p) => p.bill && p.sale === c.sale.sale).at(-1)!, care = careNote(c.lead, bill);
    return <InvoicePage view={{ ...invoiceView(bill, billing), ...(care && { care }) } as ReturnType<typeof invoiceView>} here="/practice/invoice" />;
  }
  if (show === 'dollars') Object.assign(lead, { name: 'Tom Reed', email: 'tom@example.com', business: { name: 'Reed and Sons (made up)' }, deal: { ...lead.deal!, service: 'accelerator', price: 4999, currency: 'USD', auditOff: 499, billTo: { address: '22 Harbour Street, Bristol, United Kingdom' } } });
  const pay = issue(lead, lineUp(lead, billing)[0], take);
  if (show === 'paid' || show === 'receipt') { pay.status = 'paid'; pay.paid = { at: now, amount: pay.amount, how: 'transfer', ref: 'BRC-0120 (made up)' }; giveReceipt(lead, pay.id, billing, take); }
  if (show === 'paused') pay.bill!.paused = now;
  if (show === 'cancelled' || show === 'replaced') pay.status = 'cancelled';
  if (show === 'replaced') pay.bill!.replacedBy = { no: 'SWO-2027-002', key: '' };
  return <InvoicePage view={invoiceView(pay, billing)} here="/practice/invoice" receipt={show === 'receipt'} replaced={show === 'replaced' ? '/practice/invoice' : undefined} />;
}
