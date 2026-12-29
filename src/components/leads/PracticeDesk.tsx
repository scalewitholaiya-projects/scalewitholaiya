'use client';

import { LeadDesk } from './LeadDesk';
import type { Act } from './shared';
import { practiceLeads } from '@/lib/leads/practice';
import { PRACTICE } from '@/components/brand-brief/BriefForm';
import { putBrand } from '@/lib/brand/card';
import type { Lead } from '@/lib/leads/types';
import { DEFAULT_SETTINGS } from '@/lib/leads/types';

/** What this browser typed on a practice copy of /build-my-brand, as the card it would have made. */
function mine(): Omit<Lead, 'stopKey'>[] {
  try {
    const given = JSON.parse(localStorage.getItem(PRACTICE) ?? 'null');
    if (!given?.answers) return [];
    const now = new Date().toISOString();
    const lead = { id: 'mine', name: given.name, email: given.email, business: {}, answers: {}, tools: {}, source: { first: 'Build My Brand', latest: 'Build My Brand' }, may: {}, stage: 'new', stageAt: now, readiness: {}, checks: { problem: false, number: false, decider: false, realistic: false }, sent: {}, followUps: 0, lastActivityAt: now, createdAt: now, updatedAt: now, history: [] } as unknown as Lead;
    putBrand(lead, given, true, { id: 'mine', key: 'mine' }, now);
    return [lead];
  } catch { return []; }
}

const ask: Act = async (action) => {
  if (action === 'load') return { settings: DEFAULT_SETTINGS, leads: [...mine(), ...practiceLeads()], ready: { email: false, takeBack: false, calendly: false } };
  throw new Error('This is a practice page, so nothing is saved or sent.');
};

export const PracticeDesk = ({ why }: { why: string }) => <LeadDesk ask={ask} banner={`Practice page. Everyone here is made up, and nothing is saved or sent. ${why}`} />;
