// Module 8: the words and limits behind the numbers page, hours and costs, and the links for each place you post.
import type { CareKey } from './papers.ts';
import type { Pathway } from './pathways.ts';

/** Every place someone can find you. The first name is the one in the link, such as /from/tiktok. */
export const PLACES = {
  tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', whatsapp: 'WhatsApp', newsletter: 'Newsletter', event: 'Talk or event', print: 'Flyer or card', advert: 'Paid advert', direct: 'Cold outreach', known: 'Warm outreach', friend: 'A friend or client', found: 'You found them',
} as const;
export type Place = keyof typeof PLACES;
/** The places that have a link. Nobody presses a link to be found by him. */
export const LINKED: Place[] = (Object.keys(PLACES) as Place[]).filter((p) => p !== 'found');
export const isPlace = (v: unknown): v is Place => typeof v === 'string' && Object.hasOwn(PLACES, v);
/** The places that show how often something was watched. */
export const WATCHED: Place[] = ['tiktok', 'instagram', 'youtube'];
/** Where each side's people come from, decided on Jan 1, 2027: paid ads and cold outreach bring dentists, and warm outreach and content bring everyone else. The first ones are the main ones. */
export const SIDE_PLACES: Record<Pathway, { main: Place[]; also: Place[] }> = {
  dental: { main: ['advert', 'direct'], also: ['friend', 'event', 'print', 'whatsapp'] },
  general: { main: ['known', 'tiktok', 'instagram', 'youtube', 'whatsapp', 'newsletter'], also: ['friend', 'event', 'print'] },
};
/** What he picks when he adds someone by hand, with that side's own sources first. */
export const CAME_FROM: Record<Pathway, string[]> = {
  dental: ['Paid advert', 'Cold outreach', 'Referral', 'Event', 'WhatsApp', 'Found by you', 'Instagram', 'TikTok', 'YouTube', 'Newsletter', 'Flyer or card', 'Other'],
  general: ['Warm outreach', 'WhatsApp', 'TikTok', 'Instagram', 'YouTube', 'Newsletter', 'Referral', 'Event', 'Found by you', 'Flyer or card', 'Paid advert', 'Other'],
};
export const BY_HAND: Record<string, Place> = { 'paid advert': 'advert', 'cold outreach': 'direct', 'warm outreach': 'known', 'found by you': 'found', newsletter: 'newsletter', 'flyer or card': 'print', whatsapp: 'whatsapp', event: 'event', referral: 'friend', instagram: 'instagram', tiktok: 'tiktok', youtube: 'youtube' };

/** Where a link can open, and which side the page speaks to. Without a side it fits both. A tool on hold isn't here, and an old link to one opens the free tools page. */
export const PAGES: [path: string, name: string, side?: Pathway][] = [
  ['lost-patient-check', 'Lost Patient Check', 'dental'], ['lost-customer-check', 'Lost Customer Check', 'general'], ['book', 'Book a Growth Call'],
  ['win-back/dental', 'Three win-back messages', 'dental'], ['win-back', 'Three win-back messages', 'general'], ['', 'The front page', 'dental'],
  ['pricing', 'Services', 'dental'], ['services', 'Services', 'general'], ['lost-customer-audit', 'The Lost Customer Audit', 'general'],
  ['start', 'Two doors: dental practice, or every other business'], ['shop/dental', 'All the free tools', 'dental'], ['shop', 'All the free tools', 'general'],
  ['website-check/dental', 'Website Check', 'dental'], ['website-check', 'Website Check', 'general'], ['prompts/dental', 'Ready-Made Prompts', 'dental'], ['prompts', 'Ready-Made Prompts', 'general'],
  ['assessment/dental', 'Business Check, for owners who bought the audit', 'dental'], ['assessment', 'Business Check, for owners who bought the audit', 'general'],
  ['websites', 'Websites', 'dental'], ['services/websites', 'Websites', 'general'], ['build-my-brand', 'Build My Brand'],
];
export const pagesFor = (side: Pathway): [path: string, name: string][] => PAGES.filter(([, , s]) => !s || s === side).map(([path, name]) => [path, name]);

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
