// Module 3: the words and limits behind the Prospects page. Each side has its own ways in, its own fits and its own first words.
// Decided on Jan 1, 2027: cold outreach and paid ads bring dentists. Warm outreach and content bring every other business.
import type { Pathway } from './pathways.ts';

export const REACH = {
  email: 'You email the practice', message: 'You message them on Instagram or LinkedIn', group: 'You meet in a group you’re both in',
  known: 'You message someone you know', intro: 'Someone introduces you', visit: 'You visit', event: 'You meet at an event',
} as const;
export type Reach = keyof typeof REACH;
export const isReach = (v: unknown): v is Reach => typeof v === 'string' && Object.hasOwn(REACH, v);
/** The ways each side is reached. The first one is the usual one. */
export const REACHES: Record<Pathway, Reach[]> = { dental: ['email', 'message', 'group', 'intro', 'event'], general: ['known', 'intro', 'visit', 'event'] };
export const reachesFor = (path?: Pathway): Reach[] => (path ? REACHES[path] : (Object.keys(REACH) as Reach[]));
/** What "by" means for each way. A way without one needs no name. */
export const WHO: Partial<Record<Reach, string>> = { intro: 'Who introduces you', event: 'Which event', group: 'Which group' };

export const STEPS = { check: 'To check', chosen: 'Chosen', contacted: 'Contacted', stop: 'Do not contact' } as const;
export type Step = keyof typeof STEPS;

/** Offered while he types. Any other trade is fine too. */
export const TRADES: Record<Pathway, string[]> = {
  dental: ['Orthodontics', 'Implants', 'Aligners', 'Cosmetic dentistry', 'General and cosmetic'],
  general: ['School', 'Beauty', 'Property', 'Food', 'Shop', 'Health', 'Professional services'],
};

/** The most on each side's list, the most pasted at once, and the days until a business that never answered is cleared. */
export const LIMITS = { list: 400, paste: 30, clear: 90, wait: 7 };

/** Three or more is enough to put a business on the list. */
export const FITS: Record<Pathway, string[]> = {
  dental: ['It’s a private practice in Dubai, elsewhere in the UAE, or in Saudi Arabia', 'It sells braces, aligners, implants or cosmetic work', 'People ask it about prices on WhatsApp, Instagram or a form', 'One new patient is worth $1,000 or more to it', 'You can write to the dentist who owns it'],
  general: ['It has staff, not only the owner', 'New customers ask it questions every week', 'One new customer makes $499 sensible, or it has a team of 2 to 10', 'You can meet the owner, or someone can introduce you', 'You’re glad to put your name beside its work'],
};

/** Made-up examples for the empty boxes. */
export const EXAMPLES: Record<Pathway, { name: string; trade: string; area: string; page: string; saw: string }> = {
  dental: { name: 'Pearl Lane Dental', trade: 'Aligners', area: 'Jumeirah, Dubai', page: 'pearllane.example', saw: 'Their aligner post has 14 price questions, and 9 have no answer' },
  general: { name: 'Bright Steps School', trade: 'School', area: 'Their part of town', page: 'brightsteps.example', saw: 'Admissions are open, and parents are told to call' },
};

const CHECK = { dental: 'https://www.scalewitholaiya.com/from/direct/lost-patient-check', general: 'https://www.scalewitholaiya.com/from/known/lost-customer-check' };
/** The first words, for each side and each way in. Change the greeting to “Hello” for someone who isn’t Muslim. */
export const SAY: Record<Pathway, Partial<Record<Reach, string>>> = {
  dental: {
    email: `Subject: Who answers at 10 PM?\n\nAssalamu alaikum Dr [name],\n\nSomeone asked about [braces] on your page last night. Who answered them?\n\nAnyone who asks at night may have asked another practice too. By morning, one of you has the appointment.\n\nThis free two-minute check shows how many of last month’s enquiries went quiet on you, and about what they were worth:\n${CHECK.dental}\n\nIf you’d rather not hear from me again, just say so.\n\nIsmail Olaiya\nScale with Olaiya`,
    message: `Assalamu alaikum Dr [name]. I saw [what you saw]. Each of those people may be asking another practice right now. This free two-minute check shows about what last month’s quiet enquiries cost you: ${CHECK.dental}`,
    group: 'When someone asks your practice about braces or implants at 10 at night, who answers them? And what happens to the ones who go quiet after the price?',
    intro: 'Thank you for making time, Dr [name]. [Friend] said patients ask you about prices and then go quiet. Is that right, or is something else costing you more?',
    event: 'What kind of cases do you like most? And when someone asks about one of those at night, who answers them?',
  },
  general: {
    known: `Assalamu alaikum [name]. I thought of you and [business] today. Of everyone who asked your price last month, how many bought, and how many went quiet? I made a free two-minute check that shows about what the quiet ones cost you: ${CHECK.general}\nTell me what it says.`,
    intro: 'Thank you for making time, [name]. [Friend] said you might be dealing with [problem]. Is that right, or is something else more urgent?',
    visit: 'Good morning, I’m Ismail from Scale with Olaiya. I help [schools] keep the customers who ask once and then go quiet. Who looks after new enquiries here?',
    event: 'What kind of business do you run? When someone asks your price and goes quiet, what happens to them?',
  },
};
export const sayFor = (path: Pathway | undefined, reach: Reach): string => (path ? SAY[path][reach] : undefined) ?? SAY.general[reach] ?? SAY.dental[reach] ?? '';
export const ASK_INTRO = 'Do you know one other business owner who has the same problem you had with [topic]? If they agree, would you introduce us?';
