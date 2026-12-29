'use client';

import { useAsk } from '@/components/leads/useAsk';
import { PapersDesk } from '@/components/paper/PapersDesk';

const PapersPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <PapersDesk ask={ask} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no papers to show.</p>;
};

export default PapersPage;
