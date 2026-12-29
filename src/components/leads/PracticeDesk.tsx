'use client';

import { LeadDesk } from './LeadDesk';
import type { Act } from './shared';
import { practiceLeads } from '@/lib/leads/practice';
import { DEFAULT_SETTINGS } from '@/lib/leads/types';

const ask: Act = async (action) => {
  if (action === 'load') return { settings: DEFAULT_SETTINGS, leads: practiceLeads(), ready: { email: false, takeBack: false, calendly: false } };
  throw new Error('This is a practice page, so nothing is saved or sent.');
};

export const PracticeDesk = ({ why }: { why: string }) => <LeadDesk ask={ask} banner={`Practice page. Everyone here is made up, and nothing is saved or sent. ${why}`} />;
