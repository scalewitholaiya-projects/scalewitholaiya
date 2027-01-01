'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { InvoiceDesk } from '@/components/invoice/InvoiceDesk';
import { useAsk } from '@/components/leads/useAsk';

const Invoices = () => {
  const { ask, connected } = useAsk(), id = useSearchParams().get('open') ?? undefined;
  return connected ? <InvoiceDesk ask={ask} first={{ id }} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no invoices to show.</p>;
};
const InvoicesPage = () => <Suspense><Invoices /></Suspense>;

export default InvoicesPage;
