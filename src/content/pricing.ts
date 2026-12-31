// Prices shown on the Services page. Change them here and the cards, table and questions all follow.
// The page speaks to owners of private dental practices, and sells what they feel and get, not how it works.
// A line such as "Booked: a ready patient gets a time" shows the words before the colon in bold.
// Every line must match something the package really holds: papers.ts (SCOPE and CARE) has the exact limits, and the comparison table below shows them.

import { freeBrandingAnswer, giftFrom, kits, smallKit, fullKit } from './brand-kits.ts';
import { CARE_NAMES, PACKAGE_NAMES, SESSION_NAME, SITE_NAMES, SMALLER_FULL, SMALLER_NAME, WORKSHOP_NAME, bare, mid } from './names.ts';
import { SITE_OFF, freeWebsiteAnswer, offers } from './websites.ts';

const first = mid(PACKAGE_NAMES.starter.name), second = mid(PACKAGE_NAMES.accelerator.name), third = mid(PACKAGE_NAMES.transformation.name), plan = mid(SESSION_NAME);

/** The audit, in dollars. The sales steps use this same number. */
export const AUDIT_PRICE = 499;
/** Its name since Dec 31, 2026. An audit that went out before that keeps the old one: see saleName in deal.ts. */
export const AUDIT_NAME = 'The Lost Patient Audit', OLD_AUDIT_NAME = 'AI Business Growth Audit';
/** The promise and the guarantee, word for word as they were agreed. The quotation (papers.ts) has the full rule. */
export const auditPromise = 'In 10 working days, you’ll know where your braces, aligner and implant patients slip away, what it costs you, and what to fix first.';
export const auditGuarantee = (price: string) => `If we can’t show you at least ${price} a month slipping away, you get your money back.`;

/** "hook": the question at the top of the card. "line": the headline under the name. "short": the name at the top of the comparison table. */
export type Package = { name: string; short: string; line: string; hook: string; price: string; bestFor: string; time: string; plus?: string; includes: string[]; main?: boolean };

export const packages: Package[] = [
  {
    name: PACKAGE_NAMES.starter.full,
    short: bare(PACKAGE_NAMES.starter.name),
    line: PACKAGE_NAMES.starter.line,
    hook: 'Someone asked you about braces last night. Who answered them?',
    price: '$3,214',
    bestFor: 'For practices losing braces, aligner and implant enquiries because every reply waits for someone to be free.',
    time: '3 weeks',
    includes: [
      'Answered at 10 PM: the patient who writes at 10 PM hears back at 10 PM, not after they’ve messaged another dentist.',
      'Not forgotten: the one who said “let me think about it” hears from you again.',
      'Nothing buried: every enquiry sits in one place, not lost in someone’s phone.',
      'Booked: a ready patient gets a time, and your front desk steps in when it matters.',
      'The leak, found: you see where your braces and implant enquiries have been slipping away.',
      'A free website page for your practice: patients see your smiles before they ever call.',
      'A free fresh look, if yours needs it: your practice looks as good online as your work does.',
      'A confident team: your front desk knows how to run it all.',
    ],
  },
  {
    name: PACKAGE_NAMES.accelerator.full,
    short: bare(PACKAGE_NAMES.accelerator.name),
    line: PACKAGE_NAMES.accelerator.line,
    hook: 'WhatsApp, Instagram, your website. Which one did you miss this week?',
    price: '$4,999',
    bestFor: 'For practices where patients write in several places, and nobody can watch them all.',
    time: '6 weeks',
    plus: `Everything in ${first}, plus:`,
    includes: [
      'One place to look: enquiries from WhatsApp, Instagram and your website meet in one list, so your front desk stops hunting.',
      'Doubts, answered: “How much is it?” and “How long does it take?” get the answer you’d give, before the patient goes quiet.',
      'Old enquiries, reopened: people who asked and never booked hear from you again, if they agreed to it.',
      'Heard, not only read: a visitor who’d rather talk can ask out loud on your website, and get an answer.',
      'A clear reason to choose you: patients understand your main treatment, such as aligners or implants, at a glance.',
      'Still deciding: a free guide or tool gives people a reason to contact you before they’re ready to book.',
      'No more empty screen: your team knows what to post next.',
      'No more guessing: you see which enquiries turn into bookings, and where the rest stop.',
    ],
    main: true,
  },
  {
    name: PACKAGE_NAMES.transformation.full,
    short: bare(PACKAGE_NAMES.transformation.name),
    line: PACKAGE_NAMES.transformation.line,
    hook: 'If you took two weeks off, what would stop at your practice?',
    price: '$10,000',
    bestFor: 'For established practices where every question still ends up with the owner.',
    time: 'Agreed with you',
    plus: `Everything in ${second}, plus:`,
    includes: [
      'Off your desk: the small jobs that wait for you each go to an AI assistant with that one job.',
      'Work that keeps moving: departments such as reception and marketing stop waiting for someone to remember the next step.',
      'Fewer interruptions: everyday patient questions get answered while your front desk looks after the person in front of them.',
      'Typed once: your tools pass details to each other, so your team stops copying the same thing twice.',
      'No more workarounds: a simple app takes over a job your team still does by hand.',
      'The full picture: you and your managers see how things are going without chasing anyone.',
      'Not only you: all your staff learn to run it, so the practice leans on you less.',
    ],
  },
];

/** How a package is paid for, shown under the three package cards. */
export const paying = [
  { title: 'Half now, half later', text: `For ${first} and ${second}, you pay half before we start and half when it passes your tests. You can also pay for ${first} in three parts, and we add nothing for it.` },
  { title: 'One price in US dollars', text: 'You see the full price in writing first, and it doesn’t change once you’ve agreed to it.' },
  { title: '7 days of free fixes', text: 'If anything we agreed stops working in the 7 days after handover, we fix it at no extra cost.' },
];

export const auditBack = `The $${AUDIT_PRICE} comes off any package you buy within 60 days of your report`;

export const carePlans: { name: string; price: string; summary: string; includes: string[] }[] = [
  {
    name: CARE_NAMES.light,
    price: '$100',
    summary: `For ${first}, when it needs a careful look once a month.`,
    includes: ['Not forgotten: someone checks the whole system once a month', 'Fixed for you: when something stops working, you don’t have to work out why', 'Kept current: up to 3 answers changed a month, such as a price or your opening hours'],
  },
  {
    name: CARE_NAMES.essential,
    price: '$300 to $500',
    summary: 'You look after your patients. We watch the system that answers them.',
    includes: ['Watched every week: we look for problems, so you don’t have to', 'Fixed for you: when something stops working, you don’t have to work out why', 'Kept current: a new treatment or price goes in, so patients don’t hear old answers'],
  },
  {
    name: CARE_NAMES.growth,
    price: '$750 to $1,500',
    summary: 'For owners who want next month to run better than this one.',
    includes: [`Everything in ${mid(CARE_NAMES.essential)}`, 'A sharper assistant: we keep improving how it answers your patients', 'Gaps you can see: a monthly count of your enquiries, with any gaps sent to your team to fix', 'The month in plain words: one report, and a 30-minute call'],
  },
  {
    name: CARE_NAMES.managed,
    price: '$2,000+',
    summary: 'All your AI looked after, so nobody at your practice has to think about it.',
    includes: [`Everything in ${mid(CARE_NAMES.growth)}`, 'Off your mind: several AI assistants and automations, all looked after by us', 'Always a next step: we plan new improvements with you'],
  },
];

export const startSmall: { name: string; summary: string; prices: { label: string; price: string }[]; includes: string[]; guarantee?: string; link?: { href: string; label: string } }[] = [
  {
    name: AUDIT_NAME,
    summary: auditPromise,
    prices: [{ label: 'One practice', price: `$${AUDIT_PRICE}` }],
    includes: [
      'What your patients see: we write to your practice the way a patient would, and you see when the reply came and what it said',
      'What it costs you: the patients who slip away each month, added up from your own numbers',
      'Three replies to use that week: for a price question, a late-night message and “let me think about it”',
      'A plan you keep: what to fix first, in writing, whether or not you build with us',
      auditBack,
    ],
    guarantee: auditGuarantee(`$${AUDIT_PRICE}`),
  },
  {
    name: SESSION_NAME,
    summary: 'One conversation that turns “we should do something with AI” into a clear plan for your practice.',
    prices: [{ label: 'Online, 60 to 75 minutes', price: '$99.99' }, { label: 'In person, 90 minutes', price: '$349.99' }],
    includes: ['Your own plan: made for your practice, not copied from another business', 'Somewhere to begin: simple things your team can start with', 'Not left alone: 2 weeks of follow-up support'],
  },
  {
    name: WORKSHOP_NAME,
    summary: 'Your dentists and front desk stop guessing about AI, and learn to use it safely in their daily work.',
    prices: [{ label: 'Online, 2 to 3 hours', price: '$1,299.99' }, { label: 'In person, half a day', price: '$1,799.99' }],
    includes: ['Feels like your day: examples from your own practice', 'Everyone joins in: 2 to 10 people', 'Not left alone: 2 weeks of follow-up support', 'A free website page for your practice: patients see your smiles before they ever call', 'A free fresh look, if yours needs it: your practice looks as good online as your work does'],
  },
  {
    name: 'Brand Kits',
    summary: 'Patients see your practice before they meet you. Look like the one they’d trust.',
    prices: kits.map((kit) => ({ label: kit.name, price: kit.price })),
    includes: [`Small: ${smallKit}`, `Full: ${fullKit}`, 'One week for the small kit, three for the full one', 'Half before we start and half when it’s ready', `The small kit is free if you pay ${giftFrom} at once for another service and your branding needs fixing`],
    link: { href: '/build-my-brand', label: 'Build My Brand' },
  },
  {
    name: 'Websites',
    summary: 'The page a patient opens before they call you, from one clear page to a full website.',
    prices: offers.map((offer) => ({ label: offer.name, price: offer.price })),
    includes: [`${SITE_OFF['site-full'].workshop}% off ${mid(SITE_NAMES['site-full'])}, if you’ve bought a workshop or a package`, `${SITE_NAMES['site-crm']} is ${SITE_OFF['site-crm'].starter}% off with ${first} or ${second}, and ${SITE_OFF['site-crm'].transformation}% off with ${third}`],
    link: { href: '/websites', label: 'See Our Websites' },
  },
];

type Row = [name: string, starter: boolean | string, accelerator: boolean | string, transformation: boolean | string];

export const comparison: { title: string; rows: Row[] }[] = [
  {
    title: 'The basics',
    rows: [
      ['Price from', ...packages.map((p) => p.price)] as unknown as Row,
      ['Estimated build time', ...packages.map((p) => p.time)] as unknown as Row,
      ['AI audit of your practice', true, true, true],
    ],
  },
  {
    title: 'Getting enquiries',
    rows: [
      ['A free one-page website', true, true, true],
      ['Free branding, if yours needs fixing', true, true, true],
      ['One page or form for new enquiries', true, true, true],
      ['Enquiries from up to 3 channels', false, true, true],
      ['Help to sharpen one main offer', false, true, true],
      ['AI content system', false, true, true],
      ['Free guide or tool to attract enquiries', false, true, true],
    ],
  },
  {
    title: 'Answering and following up',
    rows: [
      ['One place to manage every enquiry', true, true, true],
      ['AI assistants', 'One, on one channel', 'One, on up to 2 channels, plus voice on your website', 'Several, each with its own job'],
      ['Automatic follow-up', true, true, true],
      ['Booking and handover to your front desk', true, true, true],
      ['Approved answers to common doubts', false, true, true],
      ['Messages to past enquiries who agreed to hear from you', false, true, true],
    ],
  },
  {
    title: 'Running the practice',
    rows: [
      ['Training', 'Your team', 'Your team', 'All your staff'],
      ['Results dashboard', false, true, 'Advanced'],
      ['Automated answers to everyday patient questions', false, false, true],
      ['Automation for whole departments', false, false, true],
      ['Custom connections and simple apps', false, false, true],
    ],
  },
];

export const pricingFaqs: { id?: string; question: string; answer: string }[] = [
  {
    question: 'Which option is right for me?',
    answer: `If most of your enquiries come through one channel and replies or follow-up are slow, look at ${first}. If they come from several places, or you also want help to attract more of them, look at ${second}. If several departments need AI, look at ${third}. If you’re not sure yet, book the free 20-minute call, then start with the Lost Patient Audit. It shows you what to fix first.`,
  },
  {
    question: 'How many channels does each package cover?',
    answer: `With ${first}, you get one enquiry page or form, and the AI assistant answers on one channel. With ${second}, enquiries come in from up to 3 channels, such as WhatsApp, Instagram and your website form. The AI assistant answers on up to 2 of them, and a voice assistant answers on your website. With ${third}, you get several assistants, each with its own job. We agree the exact channels with you in writing before we start. On any other channel, your front desk still replies.`,
  },
  {
    question: 'Are these the final prices?',
    answer: 'Package prices are starting prices. What you pay depends on how many channels, assistants and connections your practice needs. We agree the scope and the price with you in writing before any work starts.',
  },
  {
    question: 'What is not included in the price?',
    answer: 'Advertising budgets, software subscriptions, call minutes and messaging charges are separate, because they depend on how much you use. If you’d like us to come in person, we agree any travel cost with you too. We explain the likely costs before you decide.',
  },
  {
    question: 'Do I get a website too?',
    answer: freeWebsiteAnswer,
  },
  {
    question: 'Do I get free branding too?',
    answer: freeBrandingAnswer,
  },
  {
    question: 'I’m not ready for a full system. Can I start smaller?',
    answer: `Yes. You can begin with the Lost Patient Audit, ${plan} or a workshop for your team. You can also have ${mid(SMALLER_FULL)}, from $2,450. It has no AI assistant, so your team answers each patient, and you can add the assistant later at a price we agree first. ${SMALLER_NAME} brings the same discount on our websites as ${first}, and can have ${mid(CARE_NAMES.light)} too. If you start with the audit and buy a package within 60 days of your report, we take the $${AUDIT_PRICE} off its price. The tools under Free Resources are also there for you to use today, at no cost.`,
  },
  {
    question: 'What happens in the Lost Patient Audit?',
    answer: 'You answer some questions about how enquiries reach you, and collect ten recent ones with the names taken out. We go through them together on two calls. We also write to your practice the way a patient would, and we tell you before we do. Within 10 working days of the first call, you have a written report and three replies your team can use straight away. Then we go through it all with you on a last call.',
  },
  {
    id: 'audit-guarantee',
    question: 'How does the audit’s money-back guarantee work?',
    answer: `${auditGuarantee(`$${AUDIT_PRICE}`)} We count the patients who wrote to you in a normal month and got no reply, or went quiet and never heard from you again. Then we use your own numbers: how many patients usually book, and what one new patient is worth to you. If that comes to less than $${AUDIT_PRICE} a month, we send back the full $${AUDIT_PRICE} within 7 days of your report, and you keep the report. Your part is to answer our questions, bring the ten enquiries and join both calls. The guarantee is about what we find. It doesn’t promise you new patients.`,
  },
  {
    question: 'How long does it take to set up?',
    answer: `Our estimate is 3 weeks for ${first} and 6 weeks for ${second}, counted from when we have the access and information we need from you. The time for ${third} depends on what we agree to build.`,
  },
  {
    question: 'Do I have to pay every month after the system is built?',
    answer: 'No. Monthly care is optional. It is for practices that want us to check, fix and improve the system for them. We send an invoice before each month begins, and you can stop on any day before the new month begins.',
  },
  {
    question: 'Can I move to a bigger package later?',
    answer: `Yes. Each package builds on the one before it, so you can start with ${first} and add more when your practice is ready. We’ll agree the price of the extra work with you first.`,
  },
  {
    question: 'Do you guarantee more patients?',
    answer: 'No. We commit to building and testing the system we agree with you. How many people book also depends on your prices, your diary and your team, so we don’t promise a number. The money-back guarantee on the audit is about what we find, not about how many patients book.',
  },
  {
    question: 'What happens when the AI doesn’t know the answer?',
    answer: 'It passes the conversation to a person on your team. The AI only uses answers you’ve approved, such as opening hours, how a first visit works and any prices you choose to share. It doesn’t give dental advice, and you decide when a person should step in.',
  },
  {
    question: 'Who keeps my patients’ details?',
    answer: 'You do. They stay in your practice’s own system, and we don’t collect them for ourselves. If we need to look inside your system to set it up or fix something, our agreement says how we protect what we see.',
  },
  {
    question: 'How do I pay?',
    answer: `You pay by bank transfer. For ${first} and ${second}, you pay half before the work starts and half when it passes your tests, before the final handover. If three parts are easier for ${first}, you pay 40% before the work starts, 30% when stage 2 is finished and 30% when it passes your tests. The total stays the same. ${PACKAGE_NAMES.transformation.name} is paid in parts that we agree with you in writing. The bank details are on the invoice we send you once we’ve agreed what you need.`,
  },
  {
    question: 'Which currency do I pay in?',
    answer: 'US dollars. Your proposal and your invoices show the price in US dollars, and it doesn’t change once you’ve agreed to it.',
  },
  {
    question: 'What if something stops working after launch?',
    answer: 'We fix it free for 7 days after we hand your system over, for everything in the scope we agreed. After that, you can choose monthly care if you’d like us to keep looking after it.',
  },
];
