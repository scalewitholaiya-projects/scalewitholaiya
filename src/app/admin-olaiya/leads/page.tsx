'use client';

import { useCallback, useState } from 'react';
import { LeadDesk } from '@/components/leads/LeadDesk';
import { PracticeDesk } from '@/components/leads/PracticeDesk';
import type { Act } from '@/components/leads/shared';
import { auth } from '@/lib/firebase';

const LeadsPage = () => {
  const [connected, setConnected] = useState(true);
  const ask: Act = useCallback(async (action, body) => {
    const token = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/leads/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? ''}` }, body: JSON.stringify({ ...body, action }) });
    const got = await response.json().catch(() => ({}));
    if (got.error === 'not-connected') { setConnected(false); return new Promise(() => {}); }
    if (!response.ok) throw new Error(got.error ?? 'Something went wrong. Please try again.');
    return got.result;
  }, []);
  return connected ? <LeadDesk ask={ask} /> : <PracticeDesk why="It turns into your real list once FIREBASE_SERVICE_ACCOUNT and CRON_SECRET are added in Vercel and the site is redeployed." />;
};

export default LeadsPage;
