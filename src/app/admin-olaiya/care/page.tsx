'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAsk } from '@/components/leads/useAsk';
import { CareDesk } from '@/components/care/CareDesk';

const Care = () => {
  const { ask, connected } = useAsk(), id = useSearchParams().get('open') ?? undefined;
  return connected ? <CareDesk ask={ask} first={{ id }} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is no Monthly Care to show.</p>;
};
const CarePage = () => <Suspense><Care /></Suspense>;

export default CarePage;
