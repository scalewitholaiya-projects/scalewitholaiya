// Prices shown on the Services page. Change them here and the cards, table and questions all follow.
// The page speaks to owners of private dental practices. What each package includes, and its limits, are in papers.ts (SCOPE).

import { freeBrandingAnswer, giftFrom, kits, smallKit, fullKit } from './brand-kits.ts';
import { SITE_OFF, freeWebsiteAnswer, offers } from './websites.ts';

/** The audit, in dollars. The sales steps use this same number. */
export const AUDIT_PRICE = 499;

export type Package = { name: string; short: string; price: string; bestFor: string; time: string; plus?: string; includes: string[]; main?: boolean };

export const packages: Package[] = [
  {
    name: 'AI Growth Starter',
    short: 'Starter',
    price: '$3,214',
    bestFor: 'Practices losing braces, aligner and implant enquiries because every reply is done by hand.',
    time: '3 weeks',
    includes: [
      'A free one-page website',
      'Free branding, if yours needs fixing',
      'AI audit of your practice',
      'One place to see and manage every enquiry',
      'One page or form for new enquiries',
      'One AI assistant on one channel, with answers you’ve approved',
      'Automatic follow-up',
      'Booking, and handover to your front desk when it matters',
      'Training for your team',
    ],
  },
  {
    name: 'AI Growth Accelerator',
    short: 'Accelerator',
    price: '$4,999',
    bestFor: 'Practices whose enquiries come in from several places, such as WhatsApp, Instagram and a website.',
    time: '6 weeks',
    plus: 'Everything in Starter, plus:',
    includes: [
      'Enquiries from up to 3 channels, with the AI assistant on up to 2 of them',
      'An AI voice assistant on your website',
      'Approved answers to common doubts, such as cost and time',
      'Messages to past enquiries who agreed to hear from you',
      'Help to sharpen one main offer, such as aligners or implants',
      'A system for creating content with AI',
      'A free guide or tool that attracts new enquiries',
      'A dashboard that shows what is working',
    ],
    main: true,
  },
  {
    name: 'AI Business Transformation',
    short: 'Transfor\u00ADmation', // may break here on small phones
    price: '$10,000',
    bestFor: 'Established practices that want AI working in several departments, such as reception, marketing and accounts.',
    time: 'Agreed with you',
    plus: 'Everything in Accelerator, plus:',
    includes: [
      'Several AI assistants, each with its own job',
      'Automation for whole departments',
      'Custom connections and simple apps',
      'Automated answers to everyday patient questions',
      'Advanced reports for you and your managers',
      'Full training for all your staff',
    ],
  },
];

/** How a package is paid for, shown under the three package cards. */
export const paying = [
  { title: 'Half now, half later', text: 'For Starter and Accelerator, you pay half before we start and half when it passes your tests. You can also pay for Starter in three parts, and we add nothing for it.' },
  { title: 'One price in US dollars', text: 'You see the full price in writing first, and it doesn’t change once you’ve agreed to it.' },
  { title: '7 days of free fixes', text: 'If anything we agreed stops working in the 7 days after handover, we fix it at no extra cost.' },
];

export const auditBack = `The $${AUDIT_PRICE} comes off any package you buy within 60 days of your report`;

export const carePlans = [
  {
    name: 'Light Care',
    price: '$100',
    summary: 'A light monthly check for a Starter system.',
    includes: ['One full check a month', 'Fixes when something stops working', 'Up to 3 answers changed a month, such as a price or your opening hours'],
  },
  {
    name: 'Essential Care',
    price: '$300 to $500',
    summary: 'Keeps your system answering and following up as it should.',
    includes: ['Regular checks on your system', 'Fixes when something stops working', 'Small updates to what your AI knows, such as a new treatment'],
  },
  {
    name: 'Growth Care',
    price: '$750 to $1,500',
    summary: 'Keeps your system working, and keeps improving it.',
    includes: ['Everything in Essential Care', 'Ongoing improvements to your AI assistant', 'A monthly count of your enquiries, with any gaps sent to your team to fix', 'A plain monthly report'],
  },
  {
    name: 'Fully Managed AI',
    price: '$2,000+',
    summary: 'We look after all your AI, so your practice doesn’t have to.',
    includes: ['Everything in Growth Care', 'Several AI assistants and automations looked after', 'New improvements planned with you'],
  },
];

export const startSmall: { name: string; summary: string; prices: { label: string; price: string }[]; includes: string[]; link?: { href: string; label: string } }[] = [
  {
    name: 'AI Business Growth Audit',
    summary: 'Find out where braces, aligner and implant enquiries slip away, and what to fix first, before you build anything.',
    prices: [{ label: 'One practice', price: `$${AUDIT_PRICE}` }],
    includes: ['A review of how your practice gets, answers and follows up enquiries', 'The problems worth fixing first', 'A written plan for what to do next', auditBack],
  },
  {
    name: 'AI Growth Strategy Session',
    summary: 'One-to-one time to see where AI fits in your practice and leave with a clear plan.',
    prices: [{ label: 'Online, 60 to 75 minutes', price: '$99.99' }, { label: 'In person, 90 minutes', price: '$349.99' }],
    includes: ['A plan made for your practice', 'Simple things to start with', '2 weeks of follow-up support'],
  },
  {
    name: 'AI Workshop for Teams',
    summary: 'Practical training that shows your dentists and front desk how to use AI safely in their daily work.',
    prices: [{ label: 'Online, 2 to 3 hours', price: '$1,299.99' }, { label: 'In person, half a day', price: '$1,799.99' }],
    includes: ['A free one-page website for your practice', 'Free branding, if yours needs fixing', 'For 2 to 10 people', 'Examples from your own practice', '2 weeks of follow-up support'],
  },
  {
    name: 'Brand Kits',
    summary: 'A look patients recognise, online and in your practice.',
    prices: kits.map((kit) => ({ label: kit.name, price: kit.price })),
    includes: [`Small: ${smallKit}`, `Full: ${fullKit}`, 'One week for the small kit, three for the full one', 'Half before we start and half when it’s ready', `The small kit is free if you pay ${giftFrom} at once for another service and your branding needs fixing`],
    link: { href: '/build-my-brand', label: 'Build My Brand' },
  },
  {
    name: 'Websites',
    summary: 'From one clear page to a full website with a private place to follow up your enquiries.',
    prices: offers.map((offer) => ({ label: offer.name, price: offer.price })),
    includes: [`${SITE_OFF['site-full'].workshop}% off the Full Website, if you’ve bought a workshop or a package`, `The Website with CRM is ${SITE_OFF['site-crm'].starter}% off with Starter or Accelerator, and ${SITE_OFF['site-crm'].transformation}% off with Transformation`],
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
      ['A page or form for new enquiries', true, true, true],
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
      ['Messages to past enquiries', false, true, true],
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

export const pricingFaqs = [
  {
    question: 'Which option is right for me?',
    answer: 'If most of your enquiries come through one channel and replies or follow-up are slow, look at Starter. If they come from several places, or you also want help to attract more of them, look at Accelerator. If several departments need AI, look at Transformation. If you’re not sure yet, book the free 20-minute call, then start with the audit. It shows you what to fix first.',
  },
  {
    question: 'How many channels does each package cover?',
    answer: 'With Starter, you get one enquiry page or form, and the AI assistant answers on one channel. With Accelerator, enquiries come in from up to 3 channels, such as WhatsApp, Instagram and your website form. The AI assistant answers on up to 2 of them, and a voice assistant answers on your website. With Transformation, you get several assistants, each with its own job. We agree the exact channels with you in writing before we start. On any other channel, your front desk still replies.',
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
    answer: `Yes. You can begin with the audit, a one-to-one strategy session or a workshop for your team. You can also have Starter without the AI assistant, from $2,450, and add the assistant later at a price we agree first. If you start with the audit and buy a package within 60 days of your report, we take the $${AUDIT_PRICE} off its price. The tools under Free Resources are also there for you to use today, at no cost.`,
  },
  {
    question: 'How long does it take to set up?',
    answer: 'Our estimate is 3 weeks for Starter and 6 weeks for Accelerator, counted from when we have the access and information we need from you. The time for Transformation depends on what we agree to build.',
  },
  {
    question: 'Do I have to pay every month after the system is built?',
    answer: 'No. Monthly care is optional. It is for practices that want us to check, fix and improve the system for them. We send an invoice before each month begins, and you can stop on any day before the new month begins.',
  },
  {
    question: 'Can I move to a bigger package later?',
    answer: 'Yes. Each package builds on the one before it, so you can start with Starter and add more when your practice is ready. We’ll agree the price of the extra work with you first.',
  },
  {
    question: 'Do you guarantee more patients?',
    answer: 'No. We commit to building and testing the system we agree with you. How many people book also depends on your prices, your diary and your team, so we don’t promise a number.',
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
    answer: 'You pay by bank transfer. For Starter and Accelerator, you pay half before the work starts and half when it passes your tests, before the final handover. If three parts are easier for Starter, you pay 40% before the work starts, 30% when stage 2 is finished and 30% when it passes your tests. The total stays the same. Transformation is paid in parts that we agree with you in writing. The bank details are on the invoice we send you once we’ve agreed what you need.',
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
