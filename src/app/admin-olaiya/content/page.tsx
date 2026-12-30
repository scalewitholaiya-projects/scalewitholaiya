'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ContentDesk, isContentTab } from '@/components/business/ContentDesk';
import { useAsk } from '@/components/leads/useAsk';

const Content = () => {
  const { ask, connected } = useAsk(), got = useSearchParams().get('tab'), tab = isContentTab(got) ? got : 'week';
  return connected ? <ContentDesk key={tab} ask={ask} first={tab} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};
const ContentPage = () => <Suspense><Content /></Suspense>;

export default ContentPage;
