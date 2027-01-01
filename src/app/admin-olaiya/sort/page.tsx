'use client';

import { SortDesk } from '@/components/business/SortDesk';
import { useAsk } from '@/components/leads/useAsk';

const SortPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <SortDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nobody to sort.</p>;
};

export default SortPage;
