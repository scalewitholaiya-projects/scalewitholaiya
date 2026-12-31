// The four services on the home page, which speaks to owners of private dental practices.
// Each one opens with a question the owner will recognise. The prices and the lines come from the Services page (pricing.ts), so the two always match.
import { AUDIT_NAME, carePlans, packages, startSmall } from './pricing.ts';

const small = (name: string) => startSmall.find((item) => item.name === name)!;
const audit = small(AUDIT_NAME), workshop = small('AI Workshop for Teams'), starter = packages[0], essential = carePlans.find((plan) => plan.name === 'Essential Care')!;
/** Finds a line by its first words, and stops the build if the Services page no longer has it. */
const line = (from: string[], start: string) => { const found = from.find((text) => text.startsWith(start)); if (!found) throw new Error(`The Services page has no line that starts with “${start}”`); return found.replace(/\.$/, ''); };

export interface Service { key: 'audit' | 'engine' | 'workshop' | 'care'; title: string; question: string; price: string; unit: string; fixed?: boolean; promise?: string; includes: string[]; guarantee?: string; bestFor: string }
export const services: Service[] = [
  {
    key: 'audit', title: audit.name, question: 'You already get enquiries. Where do they go?',
    price: audit.prices[0].price, unit: 'for one practice', fixed: true,
    promise: audit.summary, includes: audit.includes, guarantee: audit.guarantee,
    bestFor: 'Owners who want to know before they spend.',
  },
  {
    // Every package holds these, so nothing here belongs only to Accelerator or Transformation.
    key: 'engine', title: 'AI Business Growth Engine', question: starter.hook,
    price: starter.price, unit: 'to set up',
    includes: ['Answered at 10 PM', 'Not forgotten', 'Nothing buried', 'Booked', 'A confident team'].map((start) => line(starter.includes, start)),
    bestFor: 'Practices with 20 or more enquiries a month, where every reply waits for someone to be free.',
  },
  {
    key: 'workshop', title: 'AI Training & Workshops', question: 'Your team is already trying AI. Do they know how to use it safely?',
    price: workshop.prices[0].price, unit: 'for a team of 2 to 10',
    includes: [...['Feels like your day', 'Not left alone', 'A free website page', 'A free fresh look'].map((start) => line(workshop.includes, start)), 'Online, or in person with travel agreed first'],
    bestFor: 'Teams who want to use AI themselves, and get it right.',
  },
  {
    key: 'care', title: 'Managed AI Services', question: 'You look after your patients. Who looks after the system that answers them?',
    price: essential.price.split(' to ')[0], unit: 'a month',
    includes: essential.includes,
    bestFor: 'Owners who don’t want one more thing to check.',
  },
];
