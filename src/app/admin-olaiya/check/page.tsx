'use client';

import { CheckDesk } from '@/components/business/CheckDesk';
import { useAsk } from '@/components/leads/useAsk';

const CheckPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <CheckDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};

export default CheckPage;
