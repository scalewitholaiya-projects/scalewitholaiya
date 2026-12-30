'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { HoursDesk } from '@/components/business/HoursDesk';
import { useAsk } from '@/components/leads/useAsk';

const Hours = () => {
  const { ask, connected } = useAsk(), tab = useSearchParams().get('tab') === 'costs' ? 'costs' : 'hours';
  return connected ? <HoursDesk key={tab} ask={ask} first={tab} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};
const HoursPage = () => <Suspense><Hours /></Suspense>;

export default HoursPage;
