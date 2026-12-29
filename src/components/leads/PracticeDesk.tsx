'use client';

import { useMemo } from 'react';
import { LeadDesk } from './LeadDesk';
import type { Act } from './shared';
import { DEAL_ACTIONS, dealStep, wroteBack, wroteTo } from '@/lib/leads/deal';
import { PRACTICE_RATE, practiceLeads } from '@/lib/leads/practice';
import { DEFAULT_SETTINGS, SALES, type Lead } from '@/lib/leads/types';

/** The made-up cards live in this browser tab only. The sales steps really work on them, and a reload starts again. */
function practiceAsk(sales: boolean): Act {
  let leads: ReturnType<typeof practiceLeads> | undefined;
  return async (action, body = {}) => {
    leads ??= practiceLeads().filter((l) => sales || !SALES.includes(l.stage));
    if (action === 'load') return { settings: { ...DEFAULT_SETTINGS, sales }, leads, ready: { email: false, takeBack: false, calendly: false, pay: '' } };
    const steps: Record<string, (lead: Lead) => void> = { ...Object.fromEntries(Object.keys(DEAL_ACTIONS).map((name) => [name, (lead: Lead) => dealStep(lead, name, name === 'naira' ? PRACTICE_RATE() : body)])), wrote: (lead) => wroteTo(lead, body), replied: (lead) => wroteBack(lead, body) };
    const found = leads.find((l) => l.id === body.id);
    if (!sales || !found || !Object.hasOwn(steps, action)) throw new Error('This is a practice page, so nothing is saved or sent.');
    const lead = structuredClone(found) as Lead;
    steps[action](lead);
    leads = leads.map((l) => (l.id === lead.id ? lead : l));
    return lead;
  };
}

export function PracticeDesk({ why, sales = false }: { why: string; sales?: boolean }) {
  const ask = useMemo(() => practiceAsk(sales), [sales]);
  return <LeadDesk ask={ask} banner={`Practice page. Everyone here is made up, and nothing is saved or sent. ${why}`} />;
}
