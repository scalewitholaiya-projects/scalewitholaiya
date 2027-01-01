'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { LeadDesk } from '@/components/leads/LeadDesk';
import { PracticeDesk } from '@/components/leads/PracticeDesk';
import { useAsk } from '@/components/leads/useAsk';

const Leads = () => {
  const { ask, connected } = useAsk(), id = useSearchParams().get('open') ?? undefined;
  return connected ? <LeadDesk ask={ask} first={{ id }} /> : <PracticeDesk why="It turns into your real list once FIREBASE_SERVICE_ACCOUNT and CRON_SECRET are added in Vercel and the site is redeployed." />;
};
const LeadsPage = () => <Suspense><Leads /></Suspense>;

export default LeadsPage;
