'use client';

import { useMemo } from 'react';
import { LeadDesk } from './LeadDesk';
import type { Act } from './shared';
import { PRACTICE } from '@/components/brand-brief/BriefForm';
import { putBrand } from '@/lib/brand/card';
import { DEAL_ACTIONS, dealStep, wroteBack, wroteTo } from '@/lib/leads/deal';
import { PRACTICE_RATE, practiceLeads } from '@/lib/leads/practice';
import { DEFAULT_SETTINGS, SALES, type Lead } from '@/lib/leads/types';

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

/** The made-up cards live in this browser tab only. The sales steps really work on them, and a reload starts again. */
function practiceAsk(sales: boolean): Act {
  let leads: Omit<Lead, 'stopKey'>[] | undefined;
  return async (action, body = {}) => {
    leads ??= [...mine(), ...practiceLeads()].filter((l) => sales || !SALES.includes(l.stage));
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
