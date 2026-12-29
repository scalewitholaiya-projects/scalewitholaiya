'use client';

import { LeadDesk } from '@/components/leads/LeadDesk';
import { PracticeDesk } from '@/components/leads/PracticeDesk';
import { useAsk } from '@/components/leads/useAsk';

const LeadsPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <LeadDesk ask={ask} /> : <PracticeDesk why="It turns into your real list once FIREBASE_SERVICE_ACCOUNT and CRON_SECRET are added in Vercel and the site is redeployed." />;
};

export default LeadsPage;
