// The agreements to read before any client gets one: the dental one, the general template and the free audit. Every client here is made up.
import type { Choice } from '../../content/agreements.ts';
import { sampleLead } from './invoice.ts';
import { draw, previewPaper, type PaperView } from './papers.ts';
import { DAY, lagosDay } from './score.ts';
import type { Lead } from './types.ts';

export type Example = 'dental' | 'general' | 'free';
export function exampleLead(which: Example, cut: string[] = [], now = Date.now()): Lead {
  const lead = sampleLead(now), on = (days: number) => lagosDay(now + days * DAY), dental = which !== 'general';
  const at = { stage: 'ready' as const, pathway: dental ? 'dental' as const : 'general' as const, name: dental ? 'Dr Sara Haddad' : 'Ben Carter', email: dental ? 'sara@example.com' : 'ben@example.com', business: { name: dental ? 'Palm Smile Dental (made up)' : 'Carter Garden Rooms (made up)' } };
  return { ...lead, ...at, deal: {
    sheet: { enquiries: 40, missed: 12, bought: 7, worth: dental ? 1500 : 400, software: 50 }, sale: 1, past: [], followUps: 0, doubts: [], payments: [], currency: 'USD', startOn: on(14),
    ...(which === 'free' ? { service: 'audit-free', price: 0 } : { service: 'starter', price: 3214 }),
    client: { legal: at.business.name, address: dental ? 'Jumeirah Beach Road, Dubai, United Arab Emirates' : '19 Mill Lane, Leeds, United Kingdom', role: dental ? 'Owner and dentist' : 'Founder' },
    plan: { cut, ...(which === 'free' ? { ready: on(21) } : { handover: on(35), keeper: dental ? 'Rana, who runs your front desk' : 'Anna, your sales manager', tools: 'WhatsApp Business, and the AI service that writes replies',
      told: dental ? 'You see about 40 enquiries a month for braces, aligners and implants. Most arrive in the evening, when your front desk has gone home.' : 'You sell garden rooms. Enquiries come by phone and email, and the second message often never goes.' }) },
  } };
}
export const exampleView = (which: Example, cut?: string[]): PaperView => previewPaper(exampleLead(which, cut), 'agreement').view;
/** The parts of the general template, with why some of them always stay. */
export const templateParts = (cut?: string[]): Choice[] => draw(exampleLead('general', cut)).parts!;
