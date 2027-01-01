'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PapersDesk } from '@/components/paper/PapersDesk';
import { useAsk } from '@/components/leads/useAsk';

const Papers = () => {
  const { ask, connected } = useAsk(), id = useSearchParams().get('open') ?? undefined;
  return connected ? <PapersDesk ask={ask} first={{ id }} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no papers to show.</p>;
};
const PapersPage = () => <Suspense><Papers /></Suspense>;

export default PapersPage;
