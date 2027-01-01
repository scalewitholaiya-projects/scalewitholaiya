import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PaperPage } from '@/components/paper/PaperPage';
import { practice } from '@/lib/leads/config';
import { DEAL_ACTIONS } from '@/lib/leads/deal';
import { previewPaper, type PaperView } from '@/lib/leads/papers';
import { samplePapers } from '@/lib/leads/paperwork';
import { paperView } from '@/lib/leads/papers';
import { exampleView } from '@/lib/leads/paper-samples';

export const metadata: Metadata = { title: 'Practice: a client’s papers', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** A client's page with made-up details. Not on the live website. Add ?show=agreement, paper, sent, quotation, dental, general, free, website, crm, late, closed or gone. */
export default async function PracticePaper({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  if (!practice()) notFound();
  const { show = '' } = await searchParams;
  const page = (view: PaperView, sample?: PaperView) => <PaperPage view={view} sample={sample} card="sample" paper="" practice />;
  if (show === 'gone' || show === 'error') return page({ state: show });
  if (show === 'free' || show === 'dental' || show === 'general') return page({ ...(exampleView(show) as object), state: 'open', until: '2027-12-31' } as PaperView);
  const { lead, papers, refs } = samplePapers();
  delete refs[1].waits; refs[1].until = refs[0].until;
  if (show === 'late') refs[0].until = '2026-12-01';
  if (show === 'closed') refs[0].stopped = new Date().toISOString();
  if (show === 'quotation') {
    lead.deal!.papers = []; delete lead.deal!.sentAt; lead.stage = 'ready';
    DEAL_ACTIONS.deal(lead, lead.deal!, { service: 'workshop-online', currency: 'USD' }, Date.now());
    lead.deal!.plan = { ready: 'Thursday 4 March 2027, 10 AM to 1 PM, Lagos time', siteBy: '2027-03-18', hosting: 60, buy: 'ChatGPT Plus, about $20 a month for each person who wants to practise with it' };
    return page({ ...(previewPaper(lead, 'quotation').view as object), state: 'open' } as PaperView);
  }
  if (show === 'website' || show === 'crm') {
    lead.deal!.papers = []; delete lead.deal!.sentAt; lead.stage = 'ready';
    DEAL_ACTIONS.deal(lead, lead.deal!, { service: show === 'crm' ? 'site-crm' : 'site-full', currency: 'USD', had: 'starter' }, Date.now());
    lead.deal!.sheet = { ...lead.deal!.sheet, fit: undefined, worth: 200, software: 20 };
    lead.deal!.plan = { ...lead.deal!.plan, tools: undefined, handover: undefined, ready: '2027-03-18', hosting: 60 };
    return page({ ...(previewPaper(lead, show === 'crm' ? 'proposal' : 'quotation').view as object), state: 'open' } as PaperView);
  }
  if (show === 'paper' || show === 'sent') refs[1].pen = { at: new Date().toISOString(), by: 'them', ...(show === 'sent' && { sent: new Date().toISOString() }) };
  return ['agreement', 'paper', 'sent'].includes(show) ? page(paperView(lead, refs[1], papers[1])) : page(paperView(lead, refs[0], papers[0]), paperView(lead, refs[1], papers[1]));
}
