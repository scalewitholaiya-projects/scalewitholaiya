'use client';

import { ProspectsDesk } from '@/components/business/ProspectsDesk';
import { useAsk } from '@/components/leads/useAsk';

const ProspectsPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <ProspectsDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};

export default ProspectsPage;
