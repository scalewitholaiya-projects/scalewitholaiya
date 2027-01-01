'use client';

import { useMemo } from 'react';
import type { Act } from '@/components/leads/shared';
import { isPathway } from '@/content/pathways';
import { refresh } from '@/lib/leads/card';
import { businessStep, type Docs } from '@/lib/leads/business';
import { madeUpPath } from '@/lib/leads/practice';
import { practiceBusiness } from '@/lib/leads/practice-business';
import { cardsOf, prospectAnswered } from '@/lib/leads/prospects';
import { PRACTICE_BILLING, takeFrom } from '@/lib/leads/practice-invoices';
import type { Lead } from '@/lib/leads/types';
import { toFields } from '@/lib/leads/values';
import { CheckDesk } from './CheckDesk';
import { ContentDesk } from './ContentDesk';
import { CopyDesk, type Fetch } from './CopyDesk';
import { HoursDesk } from './HoursDesk';
import { LinksDesk } from './LinksDesk';
import { NumbersDesk } from './NumbersDesk';
import { ProspectsDesk } from './ProspectsDesk';
import { SortDesk } from './SortDesk';
import { WaysDesk } from './WaysDesk';

/** A made-up card with nothing on it but a name. */
export const blank = (name: string, business: string, days: number) => {
  const at = new Date(Date.now() - days * 86_400_000).toISOString();
  return { id: name.toLowerCase().replace(/\W+/g, '-'), name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, business: { name: business }, pathway: madeUpPath(business), answers: {}, tools: {}, source: { first: 'Referral', latest: 'Referral' }, may: {}, stage: 'ready', stageAt: at, readiness: {}, checks: { problem: true, number: true, decider: true, realistic: true }, sent: {}, followUps: 0, lastActivityAt: at, createdAt: at, updatedAt: at, history: [] } as unknown as Lead;
};
/** The made-up records live in this browser tab only. The same steps really work on them, and a reload starts again. */
export function practiceBusinessAsk(): { ask: Act; fetch: Fetch } {
  let made: { leads: Lead[]; docs: Docs } | undefined;
  const all = () => (made ??= practiceBusiness(blank, PRACTICE_BILLING(), takeFrom({})));
  const lists = (): Record<string, [string, object][]> => ({ crmBusiness: Object.entries(all().docs), crmLeads: all().leads.map(({ id, ...rest }) => [id, rest]) });
  return {
    async ask(action, body = {}) {
      const { leads, docs } = all();
      if (action === 'numbers') return { leads, docs, rate: { value: 1400, date: new Date().toISOString().slice(0, 10) } };
      if (action === 'prospectLead') { const copy = structuredClone(docs.prospects ?? {}); prospectAnswered(body.id)(copy); docs.prospects = copy; return { docs: { prospects: copy } }; }
      const change_ = (body as { change?: { pathway?: string } }).change?.pathway;
      if (action === 'update' && isPathway(change_)) { const lead = structuredClone(leads.find((l) => l.id === body.id)!); lead.pathway = change_; refresh(lead); all().leads = leads.map((l) => (l.id === lead.id ? lead : l)); return lead; }
      const { doc, change } = businessStep(action, { ...body, cards: cardsOf(leads) }), copy = structuredClone(docs[doc] ?? {});
      change(copy); docs[doc] = copy;
      return { docs: { [doc]: copy } };
    },
    async fetch(b) {
      if (b.step === 'start') return { project: 'made-up', made: new Date().toISOString(), lists: Object.entries(lists()).map(([name, l]) => ({ name, count: l.length })) };
      const at = Number(b.page) || 0, list = lists()[b.list as string], many = Number(b.size) || 20, records = list.slice(at, at + many).map(([id, fields]) => ({ in: b.list, id, fields: toFields(fields) }));
      return { records, next: at + many < list.length ? String(at + many) : '', size: many };
    },
  };
}
const SAYS = 'Practice page. Every person, hour and amount here is made up, and nothing is saved or sent. A reload starts again.';
export function PracticeBusiness({ page }: { page: 'numbers' | 'hours' | 'links' | 'copy' | 'ways' | 'check' | 'content' | 'prospects' | 'sort' }) {
  const { ask, fetch } = useMemo(practiceBusinessAsk, []);
  return page === 'numbers' ? <NumbersDesk ask={ask} banner={SAYS} /> : page === 'hours' ? <HoursDesk ask={ask} banner={SAYS} /> : page === 'links' ? <LinksDesk ask={ask} banner={SAYS} /> : page === 'ways' ? <WaysDesk ask={ask} banner={SAYS} /> : page === 'content' ? <ContentDesk ask={ask} banner={SAYS} /> : page === 'prospects' ? <ProspectsDesk ask={ask} banner={SAYS} /> : page === 'sort' ? <SortDesk ask={ask} banner={SAYS} /> : page === 'check' ? <CheckDesk ask={ask} banner={SAYS} /> : <CopyDesk ask={ask} fetch={fetch} banner={`${SAYS} The file you get holds only made-up records.`} />;
}
