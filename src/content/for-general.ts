// The Services and Websites pages for every other business. The dental pages (pricing.ts and websites.ts) hold the prices, limits and promises.
// This file only changes the words, so a price or a limit can never be different on the two sides. Sentences in OWN are written for other businesses. The rest is turned word by word.
import { freeBrandingAnswer } from './brand-kits.ts';
import { generalAudit } from './general-audit.ts';
import { CARE_NAMES, GENERAL_NAMES, PACKAGE_NAMES, SESSION_NAME, SITE_NAMES, SMALLER_FULL, SMALLER_NAME, WORKSHOP_NAME, bare, mid } from './names.ts';
import * as dentalPrices from './pricing.ts';
import * as dentalSites from './websites.ts';

const G = GENERAL_NAMES;
/** Every name, from the dental one to the general one. The longer names come first, because some hold a shorter one. */
const NAMES: [string, string][] = ([
  ...(['starter', 'accelerator', 'transformation'] as const).flatMap((k) => [[PACKAGE_NAMES[k].full, G[k].full], [PACKAGE_NAMES[k].line, G[k].line], [PACKAGE_NAMES[k].name, G[k].name]] as [string, string][]),
  [SMALLER_FULL, G.smaller.concat(' That Keeps Every Enquiry in Sight')], [SMALLER_NAME, G.smaller], [dentalPrices.AUDIT_NAME, G.audit], [SESSION_NAME, G.session], [WORKSHOP_NAME, G.workshop],
  ...(['site-page', 'site-full', 'site-crm'] as const).map((k) => [SITE_NAMES[k], G[k]] as [string, string]),
  ...(['light', 'essential', 'growth', 'managed'] as const).map((k) => [CARE_NAMES[k], G.care[k]] as [string, string]),
] as [string, string][]).flatMap(([a, b]) => [[a, b], [mid(a), mid(b)], [bare(a), bare(b)]] as [string, string][]).sort((x, y) => y[0].length - x[0].length);

const WORDS: [RegExp, string][] = [
  [/\bpatients’/g, 'customers’'], [/\bPatients/g, 'Customers'], [/\bpatients/g, 'customers'], [/\bPatient/g, 'Customer'], [/\bpatient/g, 'customer'],
  [/\bpractices/g, 'businesses'], [/\bpractice/g, 'business'], [/\bPractice/g, 'Business'], [/\bfront desk/g, 'team'], [/another dentist/g, 'someone else'],
];
/** A dental line and what stands in its place. A line that is no longer on the dental pages stops the tests, so nothing here can go stale unseen. */
export const OWN: Record<string, string> = {
  // ---- the packages
  'Someone asked you about braces last night. Who answered them?': 'Someone asked your price last night. Who answered them?',
  'For practices losing braces, aligner and implant enquiries because every reply waits for someone to be free.': 'For businesses losing enquiries because every reply waits for someone to be free.',
  'The leak, found: you see where your braces and implant enquiries have been slipping away.': 'The leak, found: you see where your enquiries have been slipping away.',
  'A free website page for your practice: patients see your smiles before they ever call.': 'A free website page for your business: customers see your work before they ever call.',
  'A clear reason to choose you: patients understand your main treatment, such as aligners or implants, at a glance.': 'A clear reason to choose you: customers understand your main offer at a glance.',
  'Booked: a ready patient gets a time, and your front desk steps in when it matters.': 'Booked: someone who’s ready gets a time, and your team steps in when it matters.',
  'One place to look: enquiries from WhatsApp, Instagram and your website meet in one list, so your front desk stops hunting.': 'One place to look: enquiries from WhatsApp, Instagram and your website meet in one list, so nobody has to hunt for them.',
  'If you took two weeks off, what would stop at your practice?': 'If you took two weeks off, what would stop?',
  'For established practices where every question still ends up with the owner.': 'For established businesses where every question still ends up with the owner.',
  'Work that keeps moving: departments such as reception and marketing stop waiting for someone to remember the next step.': 'Work that keeps moving: departments such as sales and marketing stop waiting for someone to remember the next step.',
  'Fewer interruptions: everyday patient questions get answered while your front desk looks after the person in front of them.': 'Fewer interruptions: everyday questions get answered while your team looks after the person in front of them.',
  'A confident team: your front desk knows how to run it all.': 'A confident team: your people know how to run it all.',
  // ---- care, and starting small
  'Your own plan: made for your practice, not copied from another business': 'Your own plan: made for your business, not copied from someone else’s',
  'You look after your patients. We watch the system that answers them.': 'You look after your customers. We watch the system that answers them.',
  'Kept current: a new treatment or price goes in, so patients don’t hear old answers': 'Kept current: a new product or price goes in, so customers don’t hear old answers',
  'Your dentists and front desk stop guessing about AI, and learn to use it safely in their daily work.': 'Your team stops guessing about AI, and learns to use it safely in their daily work.',
  'A free website page for your practice: patients see your smiles before they ever call': 'A free website page for your business: customers see your work before they ever call',
  'Patients see your practice before they meet you. Look like the one they’d trust.': 'Customers see your brand before they meet you. Look like the one they’d trust.',
  'The page a patient opens before they call you, from one clear page to a full website.': 'The page a customer opens before they call you, from one clear page to a full website.',
  [dentalPrices.auditPromise]: generalAudit.promise,
  // ---- questions about the services
  'Booking and handover to your front desk': 'Booking and handover to your team',
  'It passes the conversation to a person on your team. The AI only uses answers you’ve approved, such as opening hours, how a first visit works and any prices you choose to share. It doesn’t give dental advice, and you decide when a person should step in.': 'It passes the conversation to a person on your team. The AI only uses answers you’ve approved, such as opening hours, how an order works and any prices you choose to share. You decide when a person should step in.',
  'No. We commit to building and testing the system we agree with you. How many people book also depends on your prices, your diary and your team, so we don’t promise a number. The money-back guarantee on the audit is about what we find, not about how many patients book.': 'No. We commit to building and testing the system we agree with you. How many people buy also depends on your prices, your market and your team, so we don’t promise a number. The money-back guarantee on the audit is about what we find, not about how many customers buy.',
  // ---- the websites
  'For practices with no website, or one they’d rather patients didn’t see.': 'For businesses with no website, or one they’d rather customers didn’t see.',
  'Understood at a glance: patients see what you treat and who it’s for, without hunting for it.': 'Understood at a glance: customers see what you sell and who it’s for, without hunting for it.',
  'One tap to you: they can ask about braces on WhatsApp while it’s still on their mind.': 'One tap to you: they can ask on WhatsApp while it’s still on their mind.',
  'Trusted before the first visit: what your patients say about you sits where a new one will look.': 'Trusted before the first order: what your customers say about you sits where a new one will look.',
  'A patient is comparing three dentists tonight. What does your website tell them?': 'Someone is comparing three businesses tonight. What does your website tell them?',
  'For practices whose website doesn’t show how good their work is.': 'For businesses whose website doesn’t show how good their work is.',
  'Room to explain: braces, aligners and implants each get their own space, so a nervous patient can read before they ask.': 'Room to explain: each thing you sell gets its own space, so a careful buyer can read before they ask.',
  'Who asked about implants last month, and never heard from you again?': 'Who asked your price last month, and never heard from you again?',
  'They wanted implants. Your page said “Welcome to our clinic”.': 'They wanted a cake for Saturday. Your page said “Welcome to our website”.',
  'They pinched, scrolled and squinted. Then they went back and tried the next dentist.': 'They pinched, scrolled and squinted. Then they went back and tried the next one on the list.',
  'Send a WhatsApp message or book a free 20-minute call. Tell us which treatments you’d like patients to ask about.': 'Send a WhatsApp message or book a free 20-minute call. Tell us what you’d like customers to ask you for.',
  'It’s one private place where your team follows every enquiry until the patient books or says no. Everyone who writes through your website goes on the list automatically. Your team can see who asked, so it doesn’t depend on anyone’s memory.': 'It’s one private place where your team follows every enquiry until the customer buys or says no. Everyone who writes through your website goes on the list automatically. Your team can see who asked, so it doesn’t depend on anyone’s memory.',
};
/** Parts of longer sentences that hold a price or a name, so the whole line can't be written out above. */
const PARTS: [string, string][] = [
  ['my dental practice', 'my business'], ['If they need to read about your treatments before they trust you', 'If they need to read about your work before they trust you'], ['on your area, your prices', 'on your market, your prices'], ['until the patient books', 'until the customer buys'],
  ['how many patients usually book', 'how many customers usually buy'], ['yourpractice.com', 'yourbusiness.com'],
];
const change = (line: string): string => {
  if (line === freeBrandingAnswer) return line;
  let t = OWN[line] ?? line;
  for (const [a, b] of [...NAMES, ...PARTS]) t = t.replaceAll(a, b);
  return WORDS.reduce((x, [a, b]) => x.replace(a, b), t);
};
const KEEP = new Set(['key', 'href', 'id', 'computer', 'phone', 'address', 'price']);
const deep = (v: unknown): unknown => (typeof v === 'string' ? change(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, KEEP.has(k) ? x : deep(x)])) : v);
export const forGeneral = <T>(words: T): T => deep(words) as T;

const { packages, paying, carePlans, startSmall, comparison, pricingFaqs } = dentalPrices;
/** What the Services page shows, for each side. */
export const SERVICES_WORDS = {
  dental: { packages, paying, carePlans, startSmall, comparison, faqs: pricingFaqs },
  general: forGeneral({ packages, paying, carePlans, startSmall: startSmall.map((x) => (x.link?.href === '/websites' ? { ...x, link: { ...x.link, href: '/services/websites' } } : x)), comparison, faqs: pricingFaqs }),
};
const { offers, compareSites, clientPrices, discountRule, websites, quietLosses, steps, websiteFaqs } = dentalSites;
/** Our own website, with the pictures of a page made for any business, so nobody meets a picture of braces here. */
const OUR_SITE = websites.map((site) => (site.computer.includes('website-olaiya-') ? { ...site, address: 'https://www.scalewitholaiya.com/start', computer: '/images/website-olaiya-any-computer.jpg', phone: '/images/website-olaiya-any-phone.jpg' } : site));
/** What the Websites page shows, for each side. */
export const WEBSITES_WORDS = {
  dental: { offers, compareSites, clientPrices, discountRule, websites, quietLosses, steps, faqs: websiteFaqs },
  general: forGeneral({ offers, compareSites, clientPrices, discountRule, websites: OUR_SITE, quietLosses, steps, faqs: websiteFaqs }),
};
