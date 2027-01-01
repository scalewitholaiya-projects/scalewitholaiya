// Module 5: the services with their prices, the eight doubts, and the messages Ismail sends himself.
// The lead card fills in what it knows. [Square brackets] are for him to fill in before he sends.
import type { Message } from './lead-messages.ts';
import { AUDIT_NAME, AUDIT_PRICE as AUDIT, auditGuarantee } from './pricing.ts';
import { KIT_PRICES, isKit } from './brand-kits.ts';
import { GENERAL_NAMES as G, PACKAGE_NAMES, SESSION_NAME, SITE_NAMES, SMALLER_NAME, WORKSHOP_NAME, mid } from './names.ts';
import type { Pathway } from './pathways.ts';
import { SITE_PRICES, type Bought } from './websites.ts';

export const auditCredit = AUDIT;
export const FREE_AUDIT = AUDIT_NAME.replace('The ', 'The Free ');

/** "paper": it needs a signed agreement before it counts as won. "parts": how the price is split, in hundredths. */
export interface Service { name: string; /** What every business that isn't a dental practice sees, where that differs. */ general?: string; price: number; paper: boolean; parts: number[]; from?: boolean; monthly?: boolean; template?: string;
  /** No list price. He names the job and its price himself. */
  open?: boolean;
  /** Nobody pays for it. It has a signed agreement and never an invoice. */
  free?: boolean }
export const SERVICES: Record<string, Service> = {
  'session-online': { name: `${SESSION_NAME}, online`, general: `${G.session}, online`, price: 99.99, paper: false, parts: [100], template: 'Quotation, any small job' },
  'session-person': { name: `${SESSION_NAME}, in person`, general: `${G.session}, in person`, price: 349.99, paper: false, parts: [100], template: 'Quotation, any small job' },
  'workshop-online': { name: `${WORKSHOP_NAME}, online`, general: `${G.workshop}, online`, price: 1299.99, paper: false, parts: [100], template: 'Quotation, any small job' },
  'workshop-person': { name: `${WORKSHOP_NAME}, in person`, general: `${G.workshop}, in person`, price: 1799.99, paper: false, parts: [100], template: 'Quotation, any small job' },
  audit: { name: AUDIT_NAME, general: G.audit, price: AUDIT, paper: false, parts: [100], template: 'Quotation, audit' },
  // For the first dental practices: the same audit, for an honest review and the results as numbers.
  'audit-free': { name: FREE_AUDIT, price: 0, paper: true, parts: [], free: true },
  starter: { name: PACKAGE_NAMES.starter.name, general: G.starter.name, price: 3214, paper: true, parts: [50, 50], from: true, template: 'Proposal, Never-Closed Front Desk' },
  // No Word file for this one: the card makes its proposal.
  smaller: { name: SMALLER_NAME, general: G.smaller, price: 2450, paper: true, parts: [50, 50], from: true },
  accelerator: { name: PACKAGE_NAMES.accelerator.name, general: G.accelerator.name, price: 4999, paper: true, parts: [50, 50], from: true, template: 'Proposal, Never-Forget Follow-Up System' },
  transformation: { name: PACKAGE_NAMES.transformation.name, general: G.transformation.name, price: 10000, paper: true, parts: [40, 30, 30], from: true, template: 'Proposal, Self-Running Front Office' },
  // The client discounts are in websites.ts. A card works out by itself which one a client gets.
  'site-page': { name: SITE_NAMES['site-page'], general: G['site-page'], price: SITE_PRICES['site-page'], paper: false, parts: [100] },
  'site-full': { name: SITE_NAMES['site-full'], general: G['site-full'], price: SITE_PRICES['site-full'], paper: false, parts: [50, 50] },
  'site-crm': { name: SITE_NAMES['site-crm'], general: G['site-crm'], price: SITE_PRICES['site-crm'], paper: true, parts: [50, 50] },
  // The paid brand kits. The free one that comes with a bigger purchase isn't a sale, so it isn't here.
  'brand-small': { name: 'Small Brand Kit', price: KIT_PRICES.small, paper: false, parts: [50, 50] },
  'brand-full': { name: 'Full Brand Kit', price: KIT_PRICES.full, paper: false, parts: [50, 50] },
  // Extra work after a build, or one small thing for anybody.
  small: { name: 'Small Job', price: 0, paper: false, parts: [100], open: true },
  care: { name: 'Monthly Care', price: 100, paper: true, parts: [100], from: true, monthly: true, template: 'Quotation, any small job' },
};
/** What a service is called for this client. Without a pathway it has the name on the website. */
export const nameFor = (service: string | undefined, path?: Pathway): string | undefined => { const s = SERVICES[service ?? '']; return s && ((path === 'general' && s.general) || s.name); };
/** What an hour of careful work is worth when he prices a small job. The client sees one price, and never the hours. */
export const HOUR = 60;
/** The first package, with or without its AI assistant. */
export const isStarter = (service?: string) => service === 'starter' || service === 'smaller';
/** How the price is split. The first package can be paid in three parts instead of two halves, for the same total. */
export const THREE = [40, 30, 30], canThree = (service?: string) => service === 'starter';
export const partsOf = (d: { service?: string; three?: boolean }): number[] => (d.three && canThree(d.service) ? THREE : SERVICES[d.service ?? '']?.parts ?? []);
export const isPackage = (service?: string): service is 'starter' | 'smaller' | 'accelerator' | 'transformation' => isStarter(service) || service === 'accelerator' || service === 'transformation';
/** Work with a proposal, a signed agreement, stages, tests and a project. The website with the CRM is one, but it isn't a package. */
export const isBuild = (service?: string) => isPackage(service) || service === 'site-crm';
export const isFree = (service?: string) => Boolean(SERVICES[service ?? '']?.free);
/** An audit, paid or free. */
export const isAudit = (service?: string) => service === 'audit' || service === 'audit-free';
/** Work with a quotation that is paid in two halves. The second half is due once the client has checked this. */
export const checkedFirst = (service?: string) => (service === 'site-full' ? 'website' : isKit(service) ? 'brand kit' : undefined);
/** What a sale counts as for the client price of a website. */
export const boughtAs = (service?: string): Bought | undefined => (isStarter(service) ? 'starter' : isPackage(service) ? (service as Bought) : service?.startsWith('workshop-') ? 'workshop' : undefined);
/** What the copy we give clients doesn't have yet. Empty a list once it does, and the note on the card goes away. */
export const TO_BUILD: Record<string, string[]> = {};

export const LOST: Record<string, string> = {
  price: 'Price', timing: 'Timing', other: 'Someone else chosen', partner: 'Partner said no', trust: 'Didn’t trust AI', notfit: 'Not a fit', silent: 'No reply',
};

export interface Doubt { key: string; doubt: string; about: string; ask: string; paths: [when: string, say: string][]; stop: string }
export const EIGHT: Doubt[] = [
  { key: 'price', doubt: 'It’s too expensive', about: 'the price', ask: 'I understand. Is it more than you planned to spend, or are you not sure it’s worth it?',
    paths: [['More than planned', '“Then let’s make it smaller. We can fix only [one part], or start with the audit.” Take something out before you lower the price.'], ['Not sure it’s worth it', '“Let’s use your numbers. You said about [amount] slips away each month. If we win back only half, it would take [months] to earn this back. Does that make sense for you?”']],
    stop: 'the numbers don’t work. Say, “Then I wouldn’t buy it either.”' },
  { key: 'think', doubt: 'I need to think about it', about: '[what they wanted to be sure about]', ask: 'Of course. What would you like to be sure about before you decide?',
    paths: [['They name something', 'Answer it, and put the answer in the proposal.'], ['They don’t know', '“I’ll send one page with the price, what’s included and what isn’t. Which day suits you for a short talk?”'], ['It sounds like a polite no', '“If it’s a no, you can tell me. I won’t be offended.”']],
    stop: 'they don’t want to choose a day.' },
  { key: 'partner', doubt: 'I need to speak with my partner', about: 'what your partner may ask', ask: 'That makes sense. What do you think your partner will ask first?',
    paths: [['A money question', 'Give them the value check on one page.'], ['A trust question', 'Offer a short call with both of them.'], ['They’d rather explain it alone', 'Send the note to forward, below.']],
    stop: 'the partner says no. Don’t ask the first person to argue for you.' },
  { key: 'someone', doubt: 'We already have someone doing this', about: 'how this works with the person you already have', ask: 'Good. What do they do well, and what still slips through?',
    paths: [['Nothing slips', '“Then keep them. You don’t need me.”'], ['One thing slips', '“I could build just that part, and work alongside them.”'], ['They don’t know', 'Offer the Lost Patient Audit, and share the report with that person too.']],
    stop: 'they’re happy. Never criticise the other person’s work.' },
  { key: 'works', doubt: 'I’m not sure AI will work for my business', about: 'whether AI will work for your business', ask: 'It may not, for every part. Which job do you repeat every week?',
    paths: [['A repeat job', '“Let me show you what AI would do with it, and where you’d still need a person.” Use a made-up example, and say that it is one.'], ['A job that needs judgement or care', '“I’d keep a person on that.”'], ['They worry about wrong answers', '“It answers only from a list you approve. When it doesn’t know, it passes the person to you.”']],
    stop: 'no repeat job costs them much.' },
  { key: 'budget', doubt: 'We don’t have the budget', about: 'the budget', ask: 'Thank you for being open. Is it the amount, or the timing?',
    paths: [['The timing', '“When would be better? I’ll write to you then, and not before.” Then move the card to Later.'], ['The amount', `Offer the free tools, ${mid(SESSION_NAME)}, or one small part of the build.`], ['They’d have to borrow for it', '“Please don’t borrow for this. Start with the free tool.”']],
    stop: 'they’ve told you it’s a no.' },
  { key: 'results', doubt: 'Can you guarantee results?', about: 'results', ask: 'I can’t promise you a sales figure. What went wrong last time?',
    paths: [['What you can promise', '“The system we agree will be built, tested with you and working. If an agreed part fails its test during the build or in the 7 days after launch, I’ll fix it at no extra cost.”'], ['What you can’t', '“Your sales also depend on your offer, your market and your team.”'], ['They’re afraid of paying for nothing', `Offer the audit. “${auditGuarantee(`$${AUDIT}`)}” It’s about what you find, never about new patients.`], ['They still want a figure', '“Someone else may promise you one. I won’t, because I can’t control it.”']],
    stop: 'a promised figure is the only thing that would convince them.' },
  { key: 'before', doubt: 'We’ve tried something similar before', about: 'what went wrong last time', ask: 'That’s useful to know. What stopped working, and when did you notice?',
    paths: [['Nobody used it', 'Plan the training, and name one person who will look after it.'], ['It gave wrong answers', 'Show the approved list and the handover to a person.'], ['It didn’t bring sales', 'Go back to their offer and their enquiries before you suggest a build.']],
    stop: 'the thing that broke it last time is still there. Say so.' },
];
/** The same eight doubts, in the words of this client's pathway. The sheet was written for dental practices first. */
export const eightFor = (path?: Pathway): Doubt[] => (path !== 'general' ? EIGHT : EIGHT.map((d) => ({
  ...d, paths: d.paths.map(([when, say]): [string, string] => [when, say.replace('the Lost Patient Audit', 'the Lost Customer Audit').replace('new patients', 'new customers').replace(mid(SESSION_NAME), mid(G.session))]),
})));

/** What the messages can use. Dates are already in words. */
export interface SaleWords { first: string; start?: string; holds?: string; doubt?: string; service?: string; price?: string; ready?: string; not?: string; halves?: boolean; amount?: string; due?: string; link?: string;
  /** With invoices on: they go by themselves, and this is the private page of the open one. */
  sends?: boolean; invoice?: string;
  /** A free audit: there is an agreement to sign, and no price. */
  free?: boolean }
const note = (w: SaleWords) => (name: string, subject: string, body: string): Message => ({
  name, subject, email: `Hi${w.first ? ` ${w.first}` : ''},\n\n${body}\n\nIsmail`, whatsapp: `Hello${w.first ? ` ${w.first}` : ''}. ${body.replace(/\n\n/g, ' ')}`,
});

/** Days after a proposal goes out. They stop when the person answers. */
export const PROPOSAL_DAYS = [1, 3, 7, 14, 30];
export function proposalFollowUps(w: SaleWords): Message[] {
  const m = note(w);
  if (w.free) return [
    m('Day 1', 'Did the agreement open?', 'Did the agreement for your free audit open properly? If anything in it is unclear, tell me and I’ll explain it.\n\nIt’s short, and it takes about five minutes to read.'),
    m('Day 3', 'What I ask in return', 'Some owners wonder what the catch is, so here it is. I ask for an honest review, good or bad, and your results as numbers. You see every word before it’s published, and no patient is ever shown or named.\n\nIs there anything you’d like to ask before you sign?'),
    m('Day 7', 'Would 15 minutes help?', 'Would 15 minutes help, so you can ask me anything about the audit? If you’ve decided against it, a short no is fine.'),
    m('Day 14', 'Your place for a free audit', `I’ve kept your place until ${w.holds ?? 'today'}. After that I’ll offer it to another practice.\n\nWould you still like it?`),
    m('Day 30', 'My last message about the free audit', 'This is my last message about the free audit, and I’ve closed it for now. If you’d like to talk about it later, write to me here.'),
  ];
  return [
    m('Day 1', 'Did the proposal open?', 'Did the proposal open properly? If anything is missing or unclear, tell me and I’ll correct it.\n\nI can walk you through it in 15 minutes. Would [day and time] suit you?'),
    m('Day 3', 'Your question from our call', `On our call you asked about ${w.doubt ?? '[their doubt]'}. Here’s the full answer: [two sentences].\n\nDoes that settle it, or is something else on your mind?`),
    m('Day 7', 'Would 15 minutes help?', 'Would 15 minutes help? Bring [partner’s name] if you like. If you’ve already decided against it, a short no is fine.'),
    m('Day 14', 'Your price and start date', `I’ve kept the price and the ${w.start ?? '[date]'} start for you until ${w.holds ?? 'today'}. After that I’ll need to check both again.\n\nWould you like me to keep them?`),
    m('Day 30', 'My last message about the proposal', 'This is my last message about the proposal, and I’ll close it now. If things change, write to me and we’ll start from where we are then.'),
  ];
}

export function saleMessages(w: SaleWords): Record<'proposal' | 'quotation' | 'agreed' | 'payment' | 'won' | 'late' | 'lost' | 'later' | 'partner', Message> {
  const m = note(w);
  return {
    proposal: m('With the proposal', 'Your proposal, as promised', `Here’s the proposal we talked about. It says what you’d get, what it costs${w.price ? ` (${w.price})` : ''}, how long it takes and what it won’t do.\n\nThe price holds until ${w.holds ?? '[real date]'}. Can we go through it together on [day and time]? It takes 15 minutes.`),
    quotation: m('Quotation for a small job', 'The price we discussed', `Here’s the price we discussed.\n\nThe work: ${w.service ?? '[one sentence]'}\nThe price: ${w.price ?? '[amount]'}, ${w.halves ? 'half before the work starts and half when you’ve checked it' : 'paid before the work starts'}\nReady by: ${w.ready ?? '[date]'}\nNot included: ${w.not ?? '[anything they may expect]'}\n\nThis price holds until ${w.holds ?? '[real date]'}. Reply “yes” and I’ll send the invoice with the bank details.`),
    agreed: m('They said yes', w.sends ? 'Your agreement' : 'Your agreement and first invoice', `Thank you for saying yes. ${w.sends ? 'The agreement is attached, and your first invoice comes in its own email.' : 'The agreement and the first invoice are attached.'}\n\nPlease read the agreement before you sign it, and ask me about anything that isn’t clear. We start once it’s signed and the first payment has arrived.`),
    payment: w.invoice ? m('Your invoice', 'Your invoice', `Here’s your invoice for ${w.amount ?? '[amount]'} again: ${w.invoice}\n\nThe bank details are on it. If anything looks wrong, tell me before you pay.`) : !w.link ? m('How to pay', 'How to pay your invoice', `The invoice for ${w.amount ?? '[amount]'} is attached. You can pay by bank transfer, and the bank details are on it. Please use the invoice number as the reference.\n\nIf anything looks wrong, tell me before you pay.`) : m('Payment link', `Your payment link${w.amount ? ` for ${w.amount}` : ''}`, `Here’s the link to pay ${w.amount ?? '[amount]'}: ${w.link}\n\nThe invoice is attached. If anything looks wrong, tell me before you pay.`),
    won: m('Won, the same day', 'We’re ready to start', `Your payment has arrived and the agreement is signed. Thank you. We start on ${w.start ?? '[date]'}.\n\nBefore then I need [list]. If you have a question, write to me here.`),
    late: m('Late payment', 'Your invoice', `The invoice for ${w.amount ?? '[amount]'} was due on ${w.due ?? '[date]'}${w.invoice ? `. You can open it here: ${w.invoice}\n\n` : '. '}I’ve paused the work until it’s settled, and I’ll pick it up again as soon as it is.\n\nIf there’s a problem, tell me and we’ll find a way.`),
    lost: m('Lost', 'Thank you for telling me', 'Thank you for telling me. I won’t try to change your mind. What made you decide against it? One line would help me do better.'),
    later: m('On the day they chose', 'You asked me to write today', 'You asked me to write to you around now about [the problem]. Is it still something you’d like to fix?\n\nIf the timing is still wrong, tell me and I’ll leave it there.'),
    partner: m('Note to forward to a partner', 'A short note for your partner', `Here’s a short note you can forward:\n\n“We lose about [number] enquiries a month because [problem]. Ismail suggests [change]. It costs ${w.price ?? '[price]'} and takes about [time]. What we don’t know yet is [open question].”`),
  };
}
