'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { WaysDesk, isWaysTab } from '@/components/business/WaysDesk';
import { useAsk } from '@/components/leads/useAsk';

const Ways = () => {
  const { ask, connected } = useAsk(), got = useSearchParams().get('tab'), tab = isWaysTab(got) ? got : 'jobs';
  return connected ? <WaysDesk key={tab} ask={ask} first={tab} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};
const WaysPage = () => <Suspense><Ways /></Suspense>;

export default WaysPage;
