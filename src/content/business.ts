// Module 8: the words and limits behind the numbers page, hours and costs, and the links for each place you post.
import type { CareKey } from './papers.ts';

/** Every place someone can find you. The first name is the one in the link, such as /from/tiktok. */
export const PLACES = {
  tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', whatsapp: 'WhatsApp', newsletter: 'Newsletter', event: 'Talk or event', print: 'Flyer or card', advert: 'Paid advert', friend: 'A friend or client', found: 'You found them',
} as const;
export type Place = keyof typeof PLACES;
/** The places that have a link. Nobody presses a link to be found by him. */
export const LINKED: Place[] = (Object.keys(PLACES) as Place[]).filter((p) => p !== 'found');
export const isPlace = (v: unknown): v is Place => typeof v === 'string' && Object.hasOwn(PLACES, v);
/** The places that show how often something was watched. */
export const WATCHED: Place[] = ['tiktok', 'instagram', 'youtube'];
/** What he picks when he adds someone by hand. */
export const CAME_FROM = ['WhatsApp', 'Event', 'Referral', 'Found by you', 'Instagram', 'TikTok', 'YouTube', 'Newsletter', 'Flyer or card', 'Other'];
export const BY_HAND: Record<string, Place> = { 'found by you': 'found', newsletter: 'newsletter', 'flyer or card': 'print', whatsapp: 'whatsapp', event: 'event', referral: 'friend', instagram: 'instagram', tiktok: 'tiktok', youtube: 'youtube' };

/** Where a link can open. A tool on hold isn't here, and an old link to one opens the free tools page. */
export const PAGES: [path: string, name: string][] = [
  ['', 'The front page'], ['book', 'Book a Growth Call'], ['start', 'Two doors: dental practice, or every other business'], ['lost-patient-check', 'Lost Patient Check'], ['lost-customer-check', 'Lost Customer Check'], ['win-back', 'Three win-back messages'], ['win-back/dental', 'Three win-back messages, for dental practices'], ['shop', 'All the free tools'], ['calculator', 'Follow-Up Calculator'], ['website-check', 'Website Check'], ['prompts', 'Ready-Made Prompts'],
  ['assessment', 'Business Check, for owners who bought the audit'], ['pricing', 'Services'], ['lost-customer-audit', 'The Lost Customer Audit'], ['websites', 'Websites'], ['build-my-brand', 'Build My Brand'],
];

/** What an hour can go to when it isn't for a client. "week": the hours the plan gives it. */
export const WORK = {
  winning: { name: 'Finding and winning clients', week: 7 }, content: { name: 'Content', week: 5 }, running: { name: 'Running the business', week: 3 },
} as const;
export type WorkKey = keyof typeof WORK;
/** Hours for client work, from the plan: half of the 38 the website says he is open. */
export const CLIENT_WEEK = 19, FOUR_WEEKS = CLIENT_WEEK * 4, NEARLY = 60;
/** Two builds open at once, decided in Module 6. */
export const BUILDS_AT_ONCE = 2;

/** His guesses from the plans, used until three finished jobs of a kind have real hours. */
export const GUESS: Record<string, number> = {
  'session-online': 3, 'session-person': 5, 'workshop-online': 12, 'workshop-person': 16, audit: 10, 'audit-free': 10, starter: 55, smaller: 42, 'site-page': 5, 'site-full': 30, 'site-crm': 90, 'brand-small': 6, 'brand-full': 16,
};
export const CARE_GUESS: Record<CareKey, number> = { light: 2, essential: 5, growth: 12, managed: 24 };
export const REAL_AFTER = 3;

export const COSTS = {
  tools: 'Tools and software', ai: 'AI tools', winning: 'Winning clients: adverts and events', people: 'People who help you', office: 'Phone, data, power and travel', fees: 'Bank, legal and government', other: 'Something else',
  /** Not a cost. It comes off the money received. */
  back: 'Money given back to a client',
} as const;
export type CostKind = keyof typeof COSTS;
export const EVERY = { once: 'One time', month: 'Every month', year: 'Every year' } as const;
export type Every = keyof typeof EVERY;

/** From the plan. "sales": one sale from every five calls. "keep": cents kept from each dollar. "client": how much of the money one client should stay under. */
export const AIMS = { calls: 5, keep: 75, hour: 30, client: 50, copyDays: 7, renewDays: 7, lifetime: 10 };
