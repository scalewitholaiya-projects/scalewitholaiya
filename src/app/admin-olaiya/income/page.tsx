'use client';

import { useAsk } from '@/components/leads/useAsk';
import { IncomeDesk } from '@/components/income/IncomeDesk';

const IncomePage = () => {
  const { ask, connected } = useAsk();
  return connected ? <IncomeDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no payments to show.</p>;
};

export default IncomePage;
