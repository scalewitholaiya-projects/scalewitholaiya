'use client';

import { useMemo } from 'react';
import { InvoiceDesk } from '@/components/invoice/InvoiceDesk';
import { PapersDesk } from '@/components/paper/PapersDesk';
import { CareDesk } from '@/components/care/CareDesk';
import { IncomeDesk } from '@/components/income/IncomeDesk';
import { ResultsDesk, type Wall } from '@/components/results/ResultsDesk';
import { ProjectsDesk } from '@/components/project/ProjectsDesk';
import { LeadDesk } from './LeadDesk';
import type { Act } from './shared';
import { PRACTICE } from '@/components/brand-brief/BriefForm';
import { isPathway } from '@/content/pathways';
import { putBrand } from '@/lib/brand/card';
import { DEAL_ACTIONS, dealStep, wroteBack, wroteTo } from '@/lib/leads/deal';
import { refresh } from '@/lib/leads/card';
import { maskBilling } from '@/lib/leads/invoice';
import { PRACTICE_RATE, madeUpPath, practiceLeads } from '@/lib/leads/practice';
import { PRACTICE_BILLING, PRACTICE_STEPS, practiceClients, practiceDue, practiceSee, takeFrom, type Counters } from '@/lib/leads/practice-invoices';
import { PRACTICE_PAPER_STEPS, practicePaperClients, practiceClientsAnswer, practicePaperSee, practiceScan } from '@/lib/leads/practice-papers';
import { byHand, freeFull, freeGiven } from '@/lib/leads/papers';
import { isFree } from '@/content/sales';
import { CARE_ACTIONS, careStep } from '@/lib/leads/care';
import { practiceCare } from '@/lib/leads/practice-care';
import { practiceProjects } from '@/lib/leads/practice-projects';
import { practiceResults } from '@/lib/leads/practice-results';
import { RESULT_ACTIONS, resultStep } from '@/lib/leads/results';
import { WORK_ACTIONS, workStep } from '@/lib/leads/work';
import { DEFAULT_BILLING, DEFAULT_SETTINGS, SALES, type Billing, type Lead } from '@/lib/leads/types';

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

/** A made-up card with nothing on it but a name. */
const blank = (name: string, business: string, days: number) => {
  const at = new Date(Date.now() - days * 86_400_000).toISOString();
  return { id: name.toLowerCase().replace(/\W+/g, '-'), name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, business: { name: business }, pathway: madeUpPath(business), answers: {}, tools: {}, source: { first: 'Referral', latest: 'Referral' }, may: {}, stage: 'ready', stageAt: at, readiness: {}, checks: { problem: true, number: true, decider: true, realistic: true }, sent: {}, followUps: 0, lastActivityAt: at, createdAt: at, updatedAt: at, history: [] } as unknown as Lead;
};

/** The made-up cards live in this browser tab only. The sales steps really work on them, and a reload starts again. */
function practiceAsk(sales: boolean, bills = false, everyone = true, only?: typeof practiceProjects): Act {
  let leads: Omit<Lead, 'stopKey'>[] | undefined;
  let billing: Billing = bills ? PRACTICE_BILLING() : DEFAULT_BILLING;
  let papers = true, freeAudits = DEFAULT_SETTINGS.freeAudits;
  const numbers: Counters = {}, take = takeFrom(numbers);
  return async (action, body = {}) => {
    leads ??= only ? only(blank, billing, take) : [...(bills ? [...practicePaperClients(blank, billing, take), ...practiceClients(blank, billing, take)] : []), ...(everyone ? [...mine(), ...practiceLeads()].filter((l) => sales || !SALES.includes(l.stage)) : [])];
    const settings = { ...DEFAULT_SETTINGS, sales, ...(bills && { sending: 'on' as const, papers, freeAudits }) };
    if (bills && action === 'settings' && typeof body.papers === 'boolean') { papers = body.papers; return { settings: { ...settings, papers } }; }
    if (bills && action === 'settings' && 'freeAudits' in body) { freeAudits = Number(body.freeAudits) || 0; return { settings: { ...settings, freeAudits } }; }
    if (bills && action === 'paperSend' && isFree((leads.find((l) => l.id === body.id) as Lead | undefined)?.deal?.service)) { const given = freeGiven(leads.filter((l) => l.id !== body.id) as Lead[]); if (given >= freeAudits) throw new Error(freeFull(given, freeAudits)); }
    if (action === 'load') return { settings, billing: maskBilling(billing), numbers, leads, ready: { email: bills, takeBack: false, calendly: false, pay: '' } };
    const found = leads.find((l) => l.id === body.id) as Lead | undefined;
    if (bills && action === 'paperSee' && found) return practicePaperSee(found, body);
    if (bills && ['penSee', 'penStart', 'penPiece'].includes(action) && found) return practiceScan(found, action, body);
    if (bills && action === 'invSee') return practiceSee(found, body, billing);
    if (bills && action === 'billing') { const { on, start } = body as Partial<Billing>; billing = { ...billing, ...(on !== undefined && { on }), ...(start && { start }) }; return { billing: maskBilling(billing) }; }
    const steps: Record<string, (lead: Lead) => void> = { ...Object.fromEntries(Object.keys(DEAL_ACTIONS).map((name) => [name, (lead: Lead) => dealStep(lead, name, name === 'naira' ? PRACTICE_RATE() : body)])), wrote: (lead) => wroteTo(lead, body), replied: (lead) => wroteBack(lead, body) };
    if (sales && found && Object.hasOwn(WORK_ACTIONS, action)) { const lead = structuredClone(found) as Lead; workStep(lead, action, body); leads = leads.map((l) => (l.id === lead.id ? lead : l)); return lead; }
    if (found && Object.hasOwn(RESULT_ACTIONS, action)) { const lead = structuredClone(found) as Lead; resultStep(lead, action, body); leads = leads.map((l) => (l.id === lead.id ? lead : l)); return lead; }
    if (action === 'carePageNow' && found) return { lead: found, said: 'On the real page this opens the address now. Here it opens nothing.' };
    if (sales && found && Object.hasOwn(CARE_ACTIONS, action)) {
      const lead = structuredClone(found) as Lead, open = (lead.deal?.payments ?? []).filter((p) => p.status === 'open');
      careStep(lead, action, body);
      const said = [...open.filter((p) => p.bill && (p.status as string) === 'cancelled').map((p) => `${p.bill!.to.email} would now be told that invoice ${p.bill!.no} is cancelled.`), ...(bills && ['careRestart', 'careStay'].includes(action) ? practiceDue(lead, billing, take) : [])];
      leads = leads.map((l) => (l.id === lead.id ? lead : l));
      return said.length ? { lead, said: `${said.join(' ')} Nothing really left this page.` } : lead;
    }
    if (found && action === 'update' && ['pathway', 'greet'].some((k) => k in ((body.change as object) ?? {}))) {
      const lead = structuredClone(found) as Lead, c = body.change as { pathway?: string; greet?: string };
      if ('pathway' in c) { if (isPathway(c.pathway)) lead.pathway = c.pathway; else delete lead.pathway; }
      if ('greet' in c) { if (c.greet === 'hello') lead.greet = 'hello'; else delete lead.greet; }
      refresh(lead); leads = leads.map((l) => (l.id === lead.id ? lead : l)); return lead;
    }
    const press = bills ? PRACTICE_STEPS[action] ?? PRACTICE_PAPER_STEPS[action] : undefined;
    if (!sales || !found || !(press || Object.hasOwn(steps, action))) throw new Error('This is a practice page, so nothing is saved or sent.');
    const lead = structuredClone(found) as Lead;
    const said = press ? [press(lead, body, billing, take)].filter(Boolean) : (steps[action](lead), bills && !body.undo ? (byHand(lead, action), [...practiceClientsAnswer(lead), ...practiceDue(lead, billing, take)]) : []);
    leads = leads.map((l) => (l.id === lead.id ? lead : l));
    return said.length ? { lead, said: `${said.join(' ')} Nothing really left this page.` } : lead;
  };
}

export function PracticeDesk({ why, sales = false }: { why: string; sales?: boolean }) {
  const ask = useMemo(() => practiceAsk(sales, sales), [sales]);
  return <LeadDesk ask={ask} banner={`Practice page. Everyone here is made up, and nothing is saved or sent. ${why}`} />;
}

export function PracticeInvoices() {
  const ask = useMemo(() => practiceAsk(true, true, false), []);
  return <InvoiceDesk ask={ask} banner="Practice page. Every client, bank and number here is made up, and nothing is saved or sent. A reload starts again." />;
}

export function PracticePapers() {
  const ask = useMemo(() => practiceAsk(true, true, false), []);
  return <PapersDesk ask={ask} banner="Practice page. Every client and number here is made up, and nothing is saved or sent. A reload starts again." />;
}

export function PracticeProjects() {
  const ask = useMemo(() => practiceAsk(true, true, false, practiceProjects), []);
  return <ProjectsDesk ask={ask} banner="Practice page. Every business here is made up, and nothing is saved or sent. A reload starts again." />;
}

export function PracticeCare() {
  const ask = useMemo(() => practiceAsk(true, true, false, practiceCare), []);
  return <CareDesk ask={ask} banner="Practice page. Every business here is made up, and nothing is saved or sent. A reload starts again." />;
}

/** Pretends to be the website's review wall. */
const NO_WALL: Wall = { put: async () => {}, hide: async () => {} };
export function PracticeResults() {
  const ask = useMemo(() => practiceAsk(true, true, false, practiceResults), []);
  return <ResultsDesk ask={ask} wall={NO_WALL} banner="Practice page. Every business here is made up, and nothing is saved, sent or put on your website. A reload starts again." />;
}

export function PracticeIncome() {
  const ask = useMemo(() => practiceAsk(true, true, false, (make, billing, take) => [...practiceCare(make, billing, take), ...practiceResults(make, billing, take)]), []);
  return <IncomeDesk ask={ask} banner="Practice page. Every business and amount here is made up, and nothing is saved or sent." />;
}
