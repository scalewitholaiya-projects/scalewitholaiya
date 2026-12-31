// The two brand kits, their prices, and the free one for clients who pay $1,000 or more at once.
// The Build My Brand, Services and Websites pages, the admin and the papers all read them from here.

/** In dollars. */
export const KIT_PRICES = { small: 350, full: 950 };
/** What the sales steps call them. */
export type KitKey = 'brand-small' | 'brand-full';
export const isKit = (service?: string): service is KitKey => service === 'brand-small' || service === 'brand-full';
/** Days to make each one, from the day the work starts: one week and three weeks, agreed on Dec 31. */
export const KIT_DAYS: Record<KitKey, number> = { 'brand-small': 7, 'brand-full': 21 };
/** What someone with the free small kit pays for the full one instead. */
export const KIT_DIFFERENCE = KIT_PRICES.full - KIT_PRICES.small;
/** From this price, in dollars, one purchase brings the free branding. A package or workshop from this price also brings the free website. */
export const GIFT_FROM = 1000;
export const giftFrom = '$1,000 or more';

export interface Kit { name: string; price: string; bestFor: string; includes: string[]; terms: string }
export const kits: Kit[] = [
  { name: 'Small Brand Kit', price: `$${KIT_PRICES.small}`, bestFor: 'What you need to look the same everywhere.', includes: ['Logo', 'Colours and fonts', 'A short guide', 'A profile picture', 'Five post designs'], terms: 'Ready in one week, with one round of changes.' },
  { name: 'Full Brand Kit', price: `$${KIT_PRICES.full}`, bestFor: 'A complete brand, on screen and in print.', includes: ['Logo', 'Brand guide', 'Social media designs', 'Stationery', 'Either packaging or signs'], terms: 'Ready in three weeks, with two rounds of changes.' },
];
export const smallKit = 'a logo, colours, fonts, a short guide, a profile picture and five post designs';
export const fullKit = 'a logo, a brand guide, social media designs, stationery, and either packaging or signs';

export const kitCostAnswer = `The Small Brand Kit is $${KIT_PRICES.small}. It has ${smallKit}. The Full Brand Kit is $${KIT_PRICES.full}. It has ${fullKit}. If you need something that isn’t in a kit, we agree its price with you first. You get the list and the price in writing before any work starts, and answering these questions costs nothing.`;
export const kitTermsAnswer = 'You pay half before we start and half when your kit is ready, before we hand it over. The Small Brand Kit takes one week and the Full Brand Kit takes three, counted from when we have your first payment and what we need from you. The small kit has one round of changes and the full kit has two. A round is one list of changes, sent together.';
export const freeBrandingAnswer = `Yes, if you pay ${giftFrom} at once for any of our services and we agree that your branding needs fixing. You get our Small Brand Kit: ${smallKit}. We start it after your first payment, and it comes with one round of changes. It’s one for each business. The price of one purchase is what counts, even if you pay it in parts, so Monthly Care doesn’t count. If you’d like the Full Brand Kit instead, you pay the $${KIT_DIFFERENCE} difference. Packages and workshops still come with their free one-page website too.`;

/** Whether a sale brings the free branding. "price" is in dollars. Work on a brand never does, whatever it costs. */
export const bringsBranding = (service: string | undefined, price: number | undefined, job = '') => Boolean(service) && service !== 'care' && !isKit(service) && (price ?? 0) >= GIFT_FROM && !/\b(brand|logo)/i.test(job);
