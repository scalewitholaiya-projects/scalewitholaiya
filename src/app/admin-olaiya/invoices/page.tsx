'use client';

import { InvoiceDesk } from '@/components/invoice/InvoiceDesk';
import { useAsk } from '@/components/leads/useAsk';

const InvoicesPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <InvoiceDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no invoices to show.</p>;
};

export default InvoicesPage;
