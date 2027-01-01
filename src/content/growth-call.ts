// The Growth Call, once for dental practices and once for every other business: who fits, what to ask, and the words on the call sheet.
// Ismail reads these on the lead card. Nothing here is sent to anyone.
import type { Pathway } from './pathways.ts';

/** What someone needs before the audit is worth paying for. "asked": enquiries a month. "worth": what one of them is worth, in dollars. "lost": what slips away in a month, in dollars. */
export interface Bar { asked: number; worth?: number; lost: number }
export const BARS: Record<Pathway, Bar> = {
  dental: { asked: 20, worth: 1000, lost: 499 },
  // No worth on its own here: a caterer with many small orders can lose as much as a builder with a few big ones.
  general: { asked: 20, lost: 499 },
};

export interface CallGuide {
  /** One of the people who ask, and a few of them. */
  one: string; many: string;
  /** What to listen for, before the numbers. */
  ask: string[];
  /** The words on the call sheet. */
  sheet: { ten: string; enquiries: string; bought: string; worth: string; missed: string; limit: string };
  /** One true thing to say that makes the loss real, in their own numbers. */
  feel: string;
}
export const CALLS: Record<Pathway, CallGuide> = {
  dental: {
    one: 'patient', many: 'patients',
    ask: [
      'Which treatment would you most like to do more of: braces, aligners, implants or something else?',
      'Someone asks about it at nine tonight. Who answers, and when?',
      'Think of the last ten people who asked. How many booked? What happened to the others?',
      'When someone says “let me think about it”, who writes to them next, and on which day?',
      'Who at your front desk would look after this once it’s running?',
    ],
    sheet: {
      ten: '2 to 8: the last ten people who asked about a treatment, and what happened to each one. No names',
      enquiries: 'People who ask about treatment in a month', bought: 'How many of those book', worth: 'What one new patient is worth to the practice', missed: 'How many never hear from the practice a second time', limit: 'It won’t bring new enquiries',
    },
    feel: 'Say it in their numbers: “So about [number] people a month wanted treatment, asked you first, and may be sitting in another chair today.”',
  },
  general: {
    one: 'customer', many: 'customers',
    ask: [
      'What would you most like to sell more of this year?',
      'Someone asks the price at nine tonight. Who answers, and when?',
      'Think of the last ten people who asked. How many bought? What happened to the others?',
      'When someone says “I’ll get back to you”, who writes to them next, and on which day?',
      'Who in your team would look after this once it’s running?',
    ],
    sheet: {
      ten: '2 to 8: their last ten enquiries, and what happened to each one. No names',
      enquiries: 'Enquiries in a month', bought: 'How many of those buy', worth: 'What an average customer is worth', missed: 'How many never hear from them a second time', limit: 'It won’t bring new enquiries',
    },
    feel: 'Say it in their numbers: “So about [number] people a month wanted to buy from you, asked you first, and may have bought from someone else.”',
  },
};
/** Before he knows which one they are, the sheet keeps words that fit both. */
export const callGuide = (path?: Pathway): CallGuide => CALLS[path ?? 'general'];
