// Everything about the websites we sell that is likely to change: the three offers, their prices and the client discounts.
// The Websites and Services pages, the admin and the papers all read them from here.

import { freeBrandingAnswer, giftFrom } from './brand-kits.ts';

export type SiteKey = 'site-page' | 'site-full' | 'site-crm';
/** What a client may have bought from us before. A session, an audit or Monthly Care on its own brings no discount. */
export type Bought = 'workshop' | 'starter' | 'accelerator' | 'transformation';
/** One price for everyone, in dollars. A client in Nigeria pays the same price, worked out in naira on the day. */
export const SITE_PRICES: Record<SiteKey, number> = { 'site-page': 150, 'site-full': 1500, 'site-crm': 5750 };
/** What comes off, in hundredths, by what they have bought. Only one of these ever counts. */
export const SITE_OFF: Record<SiteKey, Partial<Record<Bought, number>>> = {
  'site-page': {},
  'site-full': { workshop: 50, starter: 50, accelerator: 50, transformation: 50 },
  'site-crm': { starter: 30, accelerator: 30, transformation: 65 },
};
export const isSite = (service?: string): service is SiteKey => Object.hasOwn(SITE_PRICES, service ?? '');
export const siteOff = (site: SiteKey, had?: Bought) => (had && SITE_OFF[site][had]) ?? 0;
export const sitePrice = (site: SiteKey, had?: Bought) => Math.round(SITE_PRICES[site] * (100 - siteOff(site, had))) / 100;
const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}`;

export interface Offer { key: SiteKey; name: string; price: string; bestFor: string; time: string; plus?: string; includes: string[]; note?: string; main?: boolean; ask: string }
export const offers: Offer[] = [
  {
    key: 'site-page', name: 'Landing Page', price: usd(SITE_PRICES['site-page']), bestFor: 'One clear page to send people to.', time: 'About 1 week',
    includes: ['One page that says what you do and who it’s for', 'A WhatsApp button and your contact details', 'A place for reviews from your customers', 'Made to work well on every phone', 'One round of changes before it goes live'],
    ask: 'Hi Ismail, I’d like the Landing Page. Can we talk about it?',
  },
  {
    key: 'site-full', name: 'Full Website', price: usd(SITE_PRICES['site-full']), bestFor: 'A complete home for your business online.', time: '3 to 4 weeks', plus: 'Everything in the Landing Page, plus:', main: true,
    includes: ['Up to 7 pages, such as About, Services, Products, Articles and Reviews', 'A form that sends enquiries to your email', 'A simple way to change your articles, products and reviews yourself', 'The basics that help Google understand your pages', 'One training session', 'Two rounds of changes before it goes live'],
    ask: 'Hi Ismail, I’d like the Full Website. Can we talk about it?',
  },
  {
    key: 'site-crm', name: 'Website with CRM', price: usd(SITE_PRICES['site-crm']), bestFor: 'A website, and one private place to run your sales.', time: '6 to 8 weeks', plus: 'Everything in the Full Website, plus a private area for your team with:',
    includes: ['One list of every person who enquires', 'Follow-up emails that stop when they reply', 'Bookings in your own calendar', 'Proposals and agreements, signed online or on paper', 'Invoices and receipts', 'A sign-in for up to 3 people'],
    note: 'This is our newest service, so we agree your start date with you before you pay anything.',
    ask: 'Hi Ismail, I’d like the Website with CRM. Can we talk about it?',
  },
];

/** The table of client prices. Every number is worked out from the prices and discounts above. */
const HAD: [string, Bought?][] = [['Everyone'], ['You’ve bought a workshop', 'workshop'], ['You’ve bought Starter or Accelerator', 'starter'], ['You’ve bought AI Business Transformation', 'transformation']];
export const clientPrices = HAD.map(([who, had]) => ({ who, prices: (['site-full', 'site-crm'] as const).map((site) => ({ site, price: usd(sitePrice(site, had)), off: siteOff(site, had) })) }));
export const discountRule = 'The discount is for the business that bought the workshop or package, once its first payment has arrived. A strategy session, an audit or Monthly Care on its own doesn’t bring one. Only one discount applies to each website.';
const discountAnswer = `Yes. If your business has bought a team workshop or any package from us, the Full Website is ${usd(sitePrice('site-full', 'workshop'))} instead of ${usd(SITE_PRICES['site-full'])}. With Starter or Accelerator, the Website with CRM is ${usd(sitePrice('site-crm', 'starter'))} instead of ${usd(SITE_PRICES['site-crm'])}, and with AI Business Transformation it’s ${usd(sitePrice('site-crm', 'transformation'))}. ${discountRule} You don’t need a code. Tell us the name your business bought under, and we take it off before we send you the price.`;

export interface Website { name: string; address: string; about: string; built: string[]; computer: string; phone: string }

/**
 * Websites we built. To add one: save two pictures of it in public/images (one from a computer, one from a phone),
 * then copy the block below and change the details. Only add a website when its owner has agreed.
 */
export const websites: Website[] = [
  {
    name: 'Scale with Olaiya',
    address: 'https://www.scalewitholaiya.com',
    about: 'Our own website. We built it to show people what we do, help them for free, and make it easy to talk to us.',
    built: ['Seven free tools that visitors can use', 'Booking and WhatsApp, one tap away', 'Articles, events and reviews we can update ourselves', 'Made for phones as well as computers'],
    computer: '/images/website-olaiya-computer.jpg',
    phone: '/images/website-olaiya-phone.jpg',
  },
];

export const freeWebsiteAnswer = `Yes. Any package or workshop of ${giftFrom} comes with a free one-page website, one for each business. It’s a gift, so it adds nothing to the price, and it doesn’t change any refund. It’s the same kind of page as our Landing Page, and if your package includes an enquiry form, the form can go on it. We agree what goes on it with you in writing before we start. Your web address, hosting and later changes are separate. Monthly care plans and the websites we sell don’t come with one.`;

export const steps = [
  { title: 'Tell us about your business', text: 'Send a WhatsApp message or book a free 20-minute call.' },
  { title: 'We agree the plan', text: 'You see what goes on your website, the price and the date in writing.' },
  { title: 'We build it, you check it', text: 'You look at it on your own phone and tell us what to change.' },
  { title: 'It goes live', text: 'We put it on your web address and show you how it works.' },
];

export const websiteFaqs = [
  { question: 'Is the website really free with a package?', answer: freeWebsiteAnswer },
  { question: 'Do I get free branding too?', answer: freeBrandingAnswer },
  { question: 'Do your clients pay less?', answer: discountAnswer },
  { question: 'Is the price different in Nigeria?', answer: 'No. Everyone pays the same price, wherever they live. If your business is in Nigeria, we work out the same dollar price in naira on the day we send it to you, and it doesn’t change once you’ve said yes.' },
  { question: 'How do I pay?', answer: 'By bank transfer. You pay for the Landing Page before we start. For the Full Website and the Website with CRM, you pay half before we start and half when you’ve checked the finished work, before we hand it over.' },
  { question: 'I have a free one-page website from you. Can I move to a bigger one?', answer: 'Yes. The bigger website takes the place of your free one, at the client price above.' },
  { question: 'What isn’t included in the price?', answer: 'Your web address (such as yourbusiness.com), hosting, paid software and later changes are separate. We tell you the likely costs before you decide.' },
  { question: 'I need something that isn’t on the list. Can you do that?', answer: 'Often, yes. Online payments, customer accounts, an AI assistant and larger websites are priced after a short talk, because each one is different.' },
  { question: 'I already have a website. Can you improve it?', answer: 'Yes. Start with the free Website Check to see what to fix first. Then talk to us if you’d like our team to do it.' },
  { question: 'Will a website bring me more customers?', answer: 'We build it to turn visitors into enquiries, with clear words and easy ways to reach you. How many come depends on your market, your offer and how you share it, so we don’t promise a number.' },
];
