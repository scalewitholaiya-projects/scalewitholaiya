// Module 7: Monthly Care after a build. The limits a client pays for come from the papers (CARE in papers.ts). What is counted against them is here.
import type { CareKey } from './papers.ts';
import type { Message } from './lead-messages.ts';
import { mid } from './names.ts';
import type { Pathway } from './pathways.ts';

/** What one month of each plan holds, as numbers that can be counted. "every": how often the system is checked. */
export interface CareLimit { every: 'week' | 'month'; fixDays: number; answers: number; help: number; improve: number; tidy: number; call: number; report: boolean }
export const LIMITS: Record<CareKey, CareLimit> = {
  light: { every: 'month', fixDays: 2, answers: 3, help: 30, improve: 0, tidy: 0, call: 0, report: false },
  essential: { every: 'week', fixDays: 1, answers: 10, help: 120, improve: 0, tidy: 0, call: 0, report: false },
  growth: { every: 'week', fixDays: 1, answers: 20, help: 120, improve: 2, tidy: 1, call: 1, report: true },
  managed: { every: 'week', fixDays: 1, answers: 20, help: 120, improve: 4, tidy: 1, call: 2, report: true },
};
/** Days a client must be told before their price changes. It is in the papers they said yes to. */
export const NOTICE_DAYS = 30;

// "tidy" is the old name of the monthly count. It stays, so that entries saved before December 31, 2026 still open.
export const KINDS = { check: 'A check', fix: 'A fix', answers: 'Answers changed', help: 'Help by message', improve: 'An improvement', tidy: 'Enquiries counted', call: 'A call' } as const;
export type CareKind = keyof typeof KINDS;

/** The check itself, with a made-up patient. Clients’ own customers’ details stay with them, so nobody’s real chats or records are opened. */
export const CHECKLIST = ['Send a test enquiry as a made-up patient. It reaches the lead list, and the alert arrives', 'Ask the assistant five test questions as a made-up patient, if there’s an assistant: a price, a booking, a swollen gum, “Are you a real person?”, and asking for a person', 'Follow-ups go out, and stop when someone replies', 'Book and cancel a test time', 'What the AI has cost this month, against their limit', 'Count enquiries that still wait for a person', 'Delete the test'];

/** The same check for any other business, as a made-up customer. */
export const checklistFor = (path?: Pathway) => (path !== 'general' ? CHECKLIST : CHECKLIST.map((x) => x.replace(/made-up patient/g, 'made-up customer').replace('a swollen gum', 'something that isn’t on the approved list')));

/** How a client is doing. Plain signs, not a score, so Ismail always knows why a colour changed. "own": he sets it. The others follow the record. */
export type SignKey = 'use' | 'wait' | 'works' | 'talk' | 'pays' | 'number';
export type Colour = 'green' | 'amber' | 'red';
export const SIGNS: Record<SignKey, { ask: string; own?: boolean } & Record<Colour, string>> = {
  use: { ask: 'Do they use it?', own: true, green: 'Someone opens the lead list each week', amber: 'Not for 2 weeks', red: 'Not for a month' },
  wait: { ask: 'Is anyone waiting?', own: true, green: 'New enquiries get a person’s reply within a day', amber: 'Some wait 2 days', red: 'Several wait longer' },
  works: { ask: 'Does it work?', green: 'The last check passed', amber: 'A problem is being fixed', red: 'Two checks in a row found a problem' },
  talk: { ask: 'Do they talk to you?', own: true, green: 'They answer your notes', amber: 'One missed call', red: 'Two missed calls, or a complaint' },
  pays: { ask: 'Do they pay on time?', green: 'Paid before each month', amber: 'Paid late once', red: 'This month isn’t paid' },
  number: { ask: 'Is their number better?', own: true, green: 'Yes', amber: 'The same', red: 'Worse, or nobody counts it' },
};
/** A sign he set himself is asked again after this many days. */
export const SIGN_DAYS = 35;

export type CloseKey = 'told' | 'fixes' | 'guide' | 'keys' | 'access' | 'asked';
export const CLOSING: [CloseKey, string][] = [
  ['told', 'Confirmed the last day in writing'], ['fixes', 'Finished every fix that was open'], ['guide', 'Updated their guide'], ['keys', 'Checked that they hold the main sign-in for every account'],
  ['access', 'Removed my access and deleted my copies'], ['asked', 'Asked what I could have done better'],
];
export const WHY = { price: 'The price', self: 'They can do it themselves', use: 'They don’t use it', unhappy: 'They weren’t happy', closed: 'The business changed or closed', other: 'Something else' } as const;
export type WhyKey = keyof typeof WHY;

export interface CareWords {
  first: string; plan: string; start?: string; fixDays: number; every: 'week' | 'month'; from?: string; to?: string; next?: string; last?: string; month?: string; price?: string; newPrice?: string; newFrom?: string;
  checks: number; fixes: string[]; answers: number; came?: number; waiting?: number; suggest?: string; words?: string; open: number; report: boolean;
}
const n = (v: number | undefined) => (v === undefined ? '[number]' : String(v));
const s = (v: number, one: string, many = `${one}s`) => `${v} ${v === 1 ? one : many}`;
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
/** Messages Ismail sends himself. [Square brackets] are for him to fill in. */
export function careMessages(w: CareWords): Record<'start' | 'month' | 'unpaid' | 'less' | 'price' | 'stop' | 'look' | 'unhappy', Message> {
  // A month of care can begin on any day, so “23 November to 22 December” reads as from, and “March 2027” as in.
  const month = w.month ?? 'this month', at = month.includes(' to ') ? `From ${month},` : month === 'this month' ? 'This month' : `In ${month}`;
  const m = (name: string, subject: string, body: string): Message => ({ name, subject, email: `Hi${w.first ? ` ${w.first}` : ''},\n\n${body}\n\nIsmail`, whatsapp: `Hello${w.first ? ` ${w.first}` : ''}. ${body.replace(/\n\n/g, ' ')}` });
  return {
    start: m('Care begins', 'Your monthly care starts', `${/^The /.test(w.plan) ? w.plan : `Your ${w.plan}`} starts on ${w.start ?? '[date]'}. I’ll check your system ${w.every === 'week' ? 'every week' : 'once a month'}, and tell you at the end of each month what I found.\n\nIf something breaks, write to me here. I’ll start on it within ${s(w.fixDays, 'working day')}.\n\nYour invoice comes a week before each month begins. It carries on month by month until you stop. You can stop on any day before a new month begins: press “Stop Monthly Care” on any invoice, or write to me.`),
    month: w.report
      ? m('With the monthly report', `Your report for ${month}`, `Your report for ${month} is attached. ${w.words || '[Two honest sentences of your own.]'}\n\nCan we go through it together? It takes 30 minutes. Does [day and time] suit you?`)
      : m('The note at the end of the month', `Your system, ${month}`, `${w.checks ? `${at} I checked your system ${w.checks === 1 ? 'once' : w.checks === 2 ? 'twice' : `${w.checks} times`}.` : `[Say why there was no check, and what you’ll do about it.]`} ${w.fixes.length ? `I fixed ${s(w.fixes.length, 'thing')}: ${w.fixes.map((f) => lower(f.replace(/\.$/, ''))).join('; ')}.` : w.open ? '' : 'Nothing broke.'}${w.answers ? ` I changed ${s(w.answers, 'answer')}.` : ''}${w.open ? ` ${w.open === 1 ? 'One fix is still open, and I’m on it.' : `${w.open} fixes are still open, and I’m on them.`}` : ''}\n\nYou had ${n(w.came)} new enquiries, and ${n(w.waiting)} ${w.waiting === 1 ? 'is' : 'are'} still waiting for a reply from your team.\n\n${w.suggest ? `Next month I suggest this: ${lower(w.suggest.replace(/\.$/, ''))}.` : 'I suggest nothing new for next month.'}`),
    unpaid: m('A month isn’t paid', 'Your monthly care is paused', `Your payment for the month from ${w.from ?? '[date]'} hasn’t arrived, so I’ve paused the care. Your system keeps running, and nothing is switched off. There’s no late fee.\n\nIf there’s a problem, tell me and we’ll find a way. If you’d like to stop, that’s fine too.`),
    less: m('You may not need this plan', 'You may be paying for more than you use', 'For two months there’s been almost nothing to fix. That’s good news, and I don’t want you to pay for more than you use.\n\nYou could move to [smaller plan] at [price], or stop and use the guide. What suits you?'),
    price: m('The price changes', 'A change to your monthly care', `From ${w.newFrom ?? '[date, at least 30 days away]'}, your care will be ${w.newPrice ?? '[new price]'} a month instead of ${w.price ?? '[old price]'}. The reason is [true reason, in one line].\n\nIf that doesn’t suit you, tell me before then, and we’ll stop with no cost to you.`),
    stop: m('They want to stop', 'Your monthly care is ending', `That’s done. Your care ends on ${w.last ?? '[date]'}, and no more invoices will come after that.\n\nBefore then I’ll ${w.open ? `finish ${w.open === 1 ? 'the fix that’s still open' : `the ${w.open} fixes still open`}, ` : ''}update your guide, and check that you hold the main sign-in for every account. Then I’ll remove my access and delete my copies.\n\nOne question, if you don’t mind: what could I have done better?`),
    look: m('The three-month look back', 'Is this still worth it to you?', `You’ve had ${mid(w.plan)} for three more months. Can we take 15 minutes on [day and time]?\n\nI’d like to know what your number is now, what has been annoying you, and whether this is still worth what you pay. If it isn’t, we’ll find a smaller plan or stop.`),
    unhappy: m('A client who seems unhappy', 'Can we talk?', 'I think something about this hasn’t been easy for you, and I’d like to hear it. Can we talk for 15 minutes on [day]? I’m not selling anything.'),
  };
}
