// Prices shown on the Services page. Change them here and the cards, table and questions all follow.

import { WEBSITE_PRICE, freeWebsiteAnswer } from './websites.ts';

export type Package = { name: string; short: string; price: string; bestFor: string; time: string; plus?: string; includes: string[]; main?: boolean };

export const packages: Package[] = [
  {
    name: 'AI Growth Starter',
    short: 'Starter',
    price: '$3,214',
    bestFor: 'Businesses losing enquiries because everything is done by hand.',
    time: '2 to 3 weeks',
    includes: [
      'A free website',
      'AI business audit',
      'One place to see and manage every lead',
      'One page or form that captures enquiries',
      'One AI assistant that answers approved questions',
      'Automatic follow-up',
      'Booking, and handover to a person when it matters',
      'Training for your team',
    ],
  },
  {
    name: 'AI Growth Accelerator',
    short: 'Accelerator',
    price: '$4,999',
    bestFor: 'Businesses that want one joined-up system to find, follow up and win customers.',
    time: '4 to 6 weeks',
    plus: 'Everything in Starter, plus:',
    includes: [
      'Help to sharpen your offer',
      'A system for creating content with AI',
      'A free resource that attracts new enquiries',
      'Enquiries from more than one channel',
      'An AI voice agent for calls',
      'Approved answers to common objections',
      'Messages to past enquiries and customers',
      'A dashboard that shows what is working',
    ],
    main: true,
  },
  {
    name: 'AI Business Transformation',
    short: 'Transfor\u00ADmation', // may break here on small phones
    price: '$10,000',
    bestFor: 'Established businesses that want AI working across several departments.',
    time: 'Agreed with you',
    plus: 'Everything in Accelerator, plus:',
    includes: [
      'Several AI assistants, each with its own job',
      'Automation for whole departments',
      'Custom connections and simple apps',
      'Customer support automation',
      'Advanced reports for managers',
      'Full training for all your staff',
    ],
  },
];

export const carePlans = [
  {
    name: 'Essential Care',
    price: '$300 to $500',
    summary: 'Keeps your system working as it should.',
    includes: ['Regular checks on your system', 'Fixes when something stops working', 'Small updates to what your AI knows'],
  },
  {
    name: 'Growth Care',
    price: '$750 to $1,500',
    summary: 'Keeps your system working, and keeps improving it.',
    includes: ['Everything in Essential Care', 'Ongoing improvements to your AI assistant', 'Your lead records kept in order', 'A plain monthly report'],
  },
  {
    name: 'Fully Managed AI',
    price: '$2,000+',
    summary: 'We look after all your AI, so your team doesn’t have to.',
    includes: ['Everything in Growth Care', 'Several AI assistants and automations looked after', 'New improvements planned with you'],
  },
];

export const startSmall: { name: string; summary: string; prices: { label: string; price: string }[]; includes: string[]; link?: { href: string; label: string } }[] = [
  {
    name: 'AI Business Growth Audit',
    summary: 'Find out where you lose enquiries and time, and what to fix first, before you build anything.',
    prices: [{ label: 'One business', price: 'Agreed on your free call' }],
    includes: ['A review of how you get, answer and follow up enquiries', 'The problems worth fixing first', 'A written plan for what to do next'],
  },
  {
    name: 'AI Growth Strategy Session',
    summary: 'One-to-one time to see where AI fits in your business and leave with a clear plan.',
    prices: [{ label: 'Online, 60 to 75 minutes', price: '$99.99' }, { label: 'In person, 90 minutes', price: '$349.99' }],
    includes: ['A plan made for your business', 'Simple things to start with', '2 weeks of follow-up support'],
  },
  {
    name: 'AI Workshop for Teams',
    summary: 'Practical training that shows your team how to use AI safely in their daily work.',
    prices: [{ label: 'Online, 2 to 3 hours', price: '$1,299.99' }, { label: 'In person, half a day', price: '$1,799.99' }],
    includes: ['A free website for your business', 'For 2 to 10 people', 'Examples from your own business', '2 weeks of follow-up support'],
  },
  {
    name: 'Simple Website',
    summary: 'A clear, good-looking page that shows what you do and makes it easy to contact you.',
    prices: [{ label: 'One page', price: WEBSITE_PRICE }],
    includes: ['Works well on phones', 'A WhatsApp button and your contact details', 'Free with anything above $1,000'],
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
      ['AI business audit', true, true, true],
    ],
  },
  {
    title: 'Getting enquiries',
    rows: [
      ['A free website', true, true, true],
      ['A page or form that captures enquiries', true, true, true],
      ['Help to sharpen your offer', false, true, true],
      ['AI content system', false, true, true],
      ['Free resource to attract enquiries', false, true, true],
      ['More than one enquiry channel', false, true, true],
    ],
  },
  {
    title: 'Answering and winning customers',
    rows: [
      ['One place to manage every lead', true, true, true],
      ['AI assistants', 'One', 'One, plus a voice agent', 'Several'],
      ['Automatic follow-up', true, true, true],
      ['Booking and handover to a person', true, true, true],
      ['Approved answers to objections', false, true, true],
      ['Messages to past enquiries', false, true, true],
    ],
  },
  {
    title: 'Running the business',
    rows: [
      ['Training', 'Your team', 'Your team', 'All your staff'],
      ['Results dashboard', false, true, 'Advanced'],
      ['Customer support automation', false, false, true],
      ['Automation for whole departments', false, false, true],
      ['Custom connections and simple apps', false, false, true],
    ],
  },
];

export const pricingFaqs = [
  {
    question: 'Which option is right for me?',
    answer: 'If enquiries reach you but replies and follow-up are slow, look at Starter. If you also need help attracting enquiries and closing sales, look at Accelerator. If several departments need AI, look at Transformation. If you’re not sure AI is the right fix, start with an audit or a strategy session. The free 20-minute call will help you decide.',
  },
  {
    question: 'Are these the final prices?',
    answer: 'They are starting prices. What you pay depends on how many channels, assistants and connections your business needs. We agree the scope and the price with you in writing before any work starts.',
  },
  {
    question: 'What is not included in the price?',
    answer: 'Advertising budgets, software subscriptions, call minutes and messaging charges are separate, because they depend on how much you use. We explain the likely costs before you decide.',
  },
  {
    question: 'Do I get a website too?',
    answer: freeWebsiteAnswer,
  },
  {
    question: 'I’m not ready for a full system. Can I start smaller?',
    answer: 'Yes. You can begin with an audit, a one-to-one strategy session or a team workshop. The tools under Free Resources are also there for you to use today, at no cost.',
  },
  {
    question: 'How long does it take to set up?',
    answer: 'Our estimate is 2 to 3 weeks for Starter and 4 to 6 weeks for Accelerator, counted from when we have the access and information we need from you. The time for Transformation depends on what we agree to build.',
  },
  {
    question: 'Do I have to pay every month after the system is built?',
    answer: 'No. Monthly care is optional. It is for businesses that want us to check, fix and improve the system for them. It is billed each month, and you can cancel before the next billing date.',
  },
  {
    question: 'Can I move to a bigger package later?',
    answer: 'Yes. Each package builds on the one before it, so you can start with Starter and add more when your business is ready. We’ll agree the price of the extra work with you first.',
  },
  {
    question: 'Do you guarantee more sales?',
    answer: 'No. We commit to building and testing the system we agree with you. Your sales also depend on your market, your offer and your team, so we don’t promise a figure.',
  },
  {
    question: 'What happens when the AI doesn’t know the answer?',
    answer: 'It passes the conversation to a person on your team. The AI only uses information you have approved, and you decide when a person should step in.',
  },
  {
    question: 'How do I pay?',
    answer: 'We accept major credit cards and bank transfers. We’ll send you the payment details once we’ve agreed what you need.',
  },
];
