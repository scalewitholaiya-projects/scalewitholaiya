// Everything about the websites we sell that is likely to change: the three offers, their prices and the client discounts.
// The Websites and Services pages, the admin and the papers all read them from here.
// The page speaks to owners of private dental practices, and sells what they feel and get, not how it works.
// Every line must match something the website really holds: papers.ts has the exact limits, and the comparison table below shows them.

import { freeBrandingAnswer, giftFrom } from './brand-kits.ts';
import { PACKAGE_NAMES, SESSION_NAME, SITE_NAMES, bare, mid } from './names.ts';

const first = mid(PACKAGE_NAMES.starter.name), second = mid(PACKAGE_NAMES.accelerator.name), third = mid(PACKAGE_NAMES.transformation.name);
const page = mid(SITE_NAMES['site-page']), full = mid(SITE_NAMES['site-full']), crm = mid(SITE_NAMES['site-crm']);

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

/** "hook": the question at the top of the card. A line such as "Booked: a patient picks a time" shows the words before the colon in bold. */
export interface Offer { key: SiteKey; name: string; hook: string; price: string; bestFor: string; time: string; plus?: string; includes: string[]; note?: string; main?: boolean; ask: string }
export const offers: Offer[] = [
  {
    key: 'site-page', name: SITE_NAMES['site-page'], hook: 'A patient has just looked you up. What did they find?', price: usd(SITE_PRICES['site-page']), time: 'About 1 week',
    bestFor: 'For practices with no website, or one they’d rather patients didn’t see.',
    includes: [
      'Understood at a glance: patients see what you treat and who it’s for, without hunting for it.',
      'One tap to you: they can ask about braces on WhatsApp while it’s still on their mind.',
      'Trusted before the first visit: what your patients say about you sits where a new one will look.',
      'Easy on their phone: no pinching and no squinting, wherever they are when they look you up.',
      'Right before patients see it: you check it first, and we make one round of changes.',
    ],
    ask: `Hi Ismail, I’d like ${page} for my dental practice. Can we talk about it?`,
  },
  {
    key: 'site-full', name: SITE_NAMES['site-full'], hook: 'A patient is comparing three dentists tonight. What does your website tell them?', price: usd(SITE_PRICES['site-full']), time: '3 to 4 weeks', plus: `Everything in ${page}, plus:`, main: true,
    bestFor: 'For practices whose website doesn’t show how good their work is.',
    includes: [
      'Room to explain: braces, aligners and implants each get their own space, so a nervous patient can read before they ask.',
      'The quiet ones, too: a patient who’d rather not call can write to you, and it lands in your email.',
      'Never out of date: you change an article, a product or a review yourself, without waiting for anyone.',
      'Easier to find: Google can tell what each page is about.',
      'Not left alone: one training session, so your team knows how to use it.',
      'More time to get it right: two rounds of changes before patients see it.',
    ],
    ask: `Hi Ismail, I’d like ${full} for my dental practice. Can we talk about it?`,
  },
  {
    key: 'site-crm', name: SITE_NAMES['site-crm'], hook: 'Who asked about implants last month, and never heard from you again?', price: usd(SITE_PRICES['site-crm']), time: '6 to 8 weeks', plus: `Everything in ${full}, plus one private place for your team:`,
    bestFor: 'For practices where enquiries live in phones, inboxes and someone’s memory. A CRM is one private place to follow every enquiry until they book or say no.',
    includes: [
      'Nobody lost: everyone who writes through your website lands on one list, not in someone’s phone.',
      'Not forgotten: the one who said “let me think about it” gets a polite email, and the emails stop when they reply.',
      'Booked: a patient picks a time, and it shows in your own calendar.',
      'A clear yes: patients see your price in writing, and can sign online or on paper.',
      'No more searching: your invoices and receipts are in the same place as your enquiries.',
      'Only your people: up to 3 of your team sign in, each with their own account.',
    ],
    note: 'This is our newest service, so we agree your start date with you before you pay anything.',
    ask: `Hi Ismail, I’d like ${crm} for my dental practice. Can we talk about it?`,
  },
];

/** The exact limits, side by side. They come from the quotations and SCOPE in papers.ts. The order is the page, the full website, and the one with the CRM. */
export const compareSites: [name: string, ...values: (boolean | string)[]][] = [
  ['Pages', '1', 'Up to 7', 'Up to 7'],
  ['WhatsApp button and contact details', true, true, true],
  ['A place for patient reviews', true, true, true],
  ['Works on phones and computers', true, true, true],
  ['Enquiry form', false, 'One, to your email', 'One, to your private list'],
  ['A page to change articles, products and reviews yourself', false, true, true],
  ['The basics that help Google understand your pages', false, true, true],
  ['One private list of enquiries', false, false, 'Up to 3 people'],
  ['Follow-up emails', false, false, 'One series, up to 5'],
  ['Bookings in your own calendar', false, false, 'One calendar'],
  ['Quotations and one agreement to sign', false, false, 'Up to 5 services'],
  ['Invoices and receipts', false, false, 'For bank transfers'],
  ['Training', false, 'One session', 'One session'],
  ['Rounds of changes', 'One', 'Two', 'Two'],
  ['Free fixes', '7 days', '7 days', '7 days'],
];

/** The table of client prices. Every number is worked out from the prices and discounts above. */
const HAD: [string, Bought?][] = [['Everyone'], ['You’ve bought a workshop', 'workshop'], [`You’ve bought ${first} or ${second}`, 'starter'], [`You’ve bought ${third}`, 'transformation']];
export const clientPrices = HAD.map(([who, had]) => ({ who, prices: (['site-full', 'site-crm'] as const).map((site) => ({ site, price: usd(sitePrice(site, had)), off: siteOff(site, had) })) }));
export const discountRule = `The discount is for the business that bought the workshop or package, once its first payment has arrived. ${SESSION_NAME}, an audit or Monthly Care on its own doesn’t bring one. Only one discount applies to each website.`;
const discountAnswer = `Yes. If your business has bought a team workshop or any package from us, ${full} is ${usd(sitePrice('site-full', 'workshop'))} instead of ${usd(SITE_PRICES['site-full'])}. With ${first} or ${second}, ${crm} is ${usd(sitePrice('site-crm', 'starter'))} instead of ${usd(SITE_PRICES['site-crm'])}, and with ${third} it’s ${usd(sitePrice('site-crm', 'transformation'))}. ${discountRule} You don’t need a code. Tell us the name your business bought under, and we take it off before we send you the price.`;

export interface Website { name: string; address: string; about: string; built: string[]; computer: string; phone: string }

/**
 * Websites we built. To add one: save two pictures of it in public/images (one from a computer, one from a phone),
 * then copy the block below and change the details. Only add a website when its owner has agreed.
 */
export const websites: Website[] = [
  {
    name: 'Scale with Olaiya',
    address: 'https://www.scalewitholaiya.com',
    about: 'We built it so people can see what we do, get help for free, and reach us while they’re still interested.',
    built: ['Useful before they buy: free tools that visitors can use', 'Easy to reach: booking and WhatsApp are one tap away', 'Never out of date: we change articles, events and reviews ourselves', 'Easy on any screen: made for phones as well as computers'],
    computer: '/images/website-olaiya-computer.jpg',
    phone: '/images/website-olaiya-phone.jpg',
  },
];

export const freeWebsiteAnswer = `Yes. Any package or workshop of ${giftFrom} comes with a free one-page website, one for each business. It’s a gift, so it adds nothing to the price, and it doesn’t change any refund. It’s the same kind of page as our ${bare(SITE_NAMES['site-page'])}, and if your package includes an enquiry form, the form can go on it. We agree what goes on it with you in writing before we start. Your web address, hosting and later changes are separate. Monthly care plans and the websites we sell don’t come with one.`;

/** What an owner never gets told. Each one is something every website we sell puts right. */
export const quietLosses = [
  { title: 'They couldn’t tell what you do', text: 'They wanted implants. Your page said “Welcome to our clinic”.' },
  { title: 'It was hard work on a phone', text: 'They pinched, scrolled and squinted. Then they went back and tried the next dentist.' },
  { title: 'They had no easy way to ask', text: 'It was 10 PM, and the only thing on the page was a number to call in the morning.' },
];

export const steps = [
  { title: 'Tell us about your practice', text: 'Send a WhatsApp message or book a free 20-minute call. Tell us which treatments you’d like patients to ask about.' },
  { title: 'Know what you’re getting', text: 'You see what goes on your website, the price and the date in writing, before any work starts.' },
  { title: 'Look at it as a patient would', text: 'Open it on your own phone and tell us what to change.' },
  { title: 'Be ready when they look you up', text: 'We put it on your web address and show you how it works.' },
];

export const websiteFaqs = [
  { question: 'Which website is right for my practice?', answer: `If patients can’t find you online, or you only need one clear page to send them to, choose ${page}. If they need to read about your treatments before they trust you, choose ${full}. If enquiries keep getting lost after they reach you, choose ${crm}. If you’re not sure, book the free 20-minute call, and we’ll tell you which one we’d choose.` },
  { question: 'What does CRM mean?', answer: 'It’s one private place where your team follows every enquiry until the patient books or says no. Everyone who writes through your website goes on the list automatically. Your team can see who asked, so it doesn’t depend on anyone’s memory.' },
  { question: 'Will the website answer patients for me?', answer: 'No. It makes it easy for them to ask, and your team still replies. If you want patients answered after hours, that’s what our packages do, and each one comes with a free one-page website.' },
  { question: 'Who keeps my patients’ details?', answer: `You do. With ${full}, enquiries go to your practice’s own email. With ${crm}, they stay in your practice’s own system, in accounts in your name. We don’t collect them for ourselves. If we need to look inside that system to set it up or fix something, our agreement says how we protect what we see.` },
  { question: 'Is the website really free with a package?', answer: freeWebsiteAnswer },
  { question: 'Do I get free branding too?', answer: freeBrandingAnswer },
  { question: 'Do your clients pay less?', answer: discountAnswer },
  { question: 'How do I pay?', answer: `By bank transfer, in US dollars. Everyone pays the same price. You pay for ${page} before we start. For ${full} and ${crm}, you pay half before we start and half when you’ve checked the finished work, before we hand it over.` },
  { question: 'I have a free one-page website from you. Can I move to a bigger one?', answer: 'Yes. The bigger website takes the place of your free one, at the client price above.' },
  { question: 'What isn’t included in the price?', answer: 'Your web address (such as yourpractice.com), hosting, paid software and later changes are separate. So are a logo and photography: you give us your logo and your own pictures. We tell you the likely costs before you decide.' },
  { question: 'What if something stops working?', answer: 'We fix it free for 7 days after your website is ready and handed over, for everything we agreed in writing.' },
  { question: 'I need something that isn’t on the list. Can you do that?', answer: 'Often, yes. Online payments, patient accounts, an AI assistant and larger websites are priced after a short talk, because each one is different.' },
  { question: 'I already have a website. Can you improve it?', answer: 'Yes. Start with the free Website Check to see what to fix first. Then talk to us if you’d like our team to do it.' },
  { question: 'Will a website bring me more patients?', answer: 'We build it to turn visitors into enquiries, with clear words and easy ways to reach you. How many come depends on your area, your prices and how you share it, so we don’t promise a number.' },
];
