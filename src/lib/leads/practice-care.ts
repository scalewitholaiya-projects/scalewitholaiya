// Monthly Care on the practice page. Every business is made up, and each one went through the same steps as a real one.
import { careStep } from './care.ts';
import { dealStep } from './deal.ts';
import { careFrom, plusMonths, type Take } from './invoice.ts';
import { savePlan } from './papers.ts';
import { practiceDue } from './practice-invoices.ts';
import { DAY, lagosDay } from './score.ts';
import type { Billing, Lead } from './types.ts';
import { workStep } from './work.ts';

type Body = Record<string, any>;
export interface PracticePerson { address: string; keeper: string; missed: number; owes?: boolean }
/** Runs made-up sales through the real steps. "built": a finished build, handed over 16 days before "from". "cared": the same, then a yes to Monthly Care. */
export function practiceBuilds(given: Billing, take: Take, now = Date.now()) {
  // These clients go back further than the made-up day invoices were switched on.
  const billing = { ...given, since: undefined };
  const on = (days: number) => lagosDay(now + days * DAY), at = (d: string) => Date.parse(`${d}T10:00:00Z`);
  const helpers = (lead: Lead, from: string) => {
    const run = (action: string, body: Body, d: string) => { dealStep(lead, action, body, at(d)); practiceDue(lead, billing, take, at(d)); };
    const pay = (d: string) => { const p = lead.deal!.payments.find((x) => x.status === 'open'); if (p) run('payByHand', { pay: p.id, amount: p.amount, on: d, ref: 'Made-up transfer' }, d); };
    return { run, pay, back: (n: number) => lagosDay(at(from) - n * DAY) };
  };
  const built = (lead: Lead, build: string, currency: string, from: string, person: PracticePerson) => {
    const { run, pay, back } = helpers(lead, from);
    run('deal', { service: build, currency, startOn: back(45) }, back(60)); if (currency === 'NGN') run('naira', { rate: 1400, date: back(60) }, back(60));
    run('sheet', { sheet: { enquiries: person.missed * 3, bought: 7, missed: person.missed, worth: currency === 'NGN' ? 280_000 : 900, software: 50 } }, back(60));
    savePlan(lead, { client: { legal: `${lead.business.name} Ltd (made up)`, address: person.address, role: 'Founder' }, plan: { keeper: person.keeper, told: 'Made up.' } });
    run('proposalSent', { holdsUntil: back(40) }, back(59)); run('agreed', {}, back(56)); run('paperSent', {}, back(56)); run('signed', {}, back(55)); pay(back(50));
    workStep(lead, 'workStart', {}, at(back(45)));
    for (const who of ['us', 'them']) workStep(lead, 'workTests', { who, on: back(20) }, at(back(20)));
    run('reached', { part: 1 }, back(19)); pay(back(17)); workStep(lead, 'workDate', { step: 'handover', done: back(16), told: back(16) }, at(back(16)));
    return lead;
  };
  /** "months": how many have begun. "into": how many days ago this one did. */
  const cared = (lead: Lead, build: string, currency: string, plan: string, price: number, months: number, into: number, person: PracticePerson) => {
    const from = plusMonths(on(-into), 1 - months), { run, pay, back } = helpers(lead, from);
    built(lead, build, currency, from, person);
    run('newSale', {}, back(8));
    run('deal', { service: 'care', currency, startOn: from }, back(7)); run('deal', { price }, back(7)); if (currency === 'NGN') run('naira', { rate: 1400, date: back(7) }, back(7));
    savePlan(lead, { plan: { care: plan } }); run('proposalSent', { holdsUntil: plusMonths(from, 1) }, back(6)); run('agreed', {}, back(5)); run('paperSent', {}, back(5)); run('signed', {}, back(5));
    for (let k = 0; k < months; k++) { const first = careFrom(lead.deal!, k)!; if (k) practiceDue(lead, billing, take, at(first) - 7 * DAY); if (k < months - 1 || !person.owes) pay(lagosDay(at(first) - 3 * DAY)); }
    practiceDue(lead, billing, take, now);
    return lead;
  };
  return { built, cared };
}

/** Made-up clients at different points: doing well with a report due, on the Monthly Check-Up, paused, ending, and closing. */
export function practiceCare(make: (name: string, business: string, days: number) => Lead, billing: Billing, take: Take, now = Date.now()): Lead[] {
  const { cared } = practiceBuilds(billing, take, now), today = lagosDay(now), on = (days: number) => lagosDay(now + days * DAY), at = (d: string) => Date.parse(`${d}T10:00:00Z`);
  const step = (lead: Lead, action: string, body: Body = {}, ago = 0) => careStep(lead, action, body, now - ago * DAY);
  const note = (lead: Lead, ago: number, kind: string, what: string, more: Body = {}) => step(lead, 'careLog', { kind, what, on: on(-ago), ...more });
  const signs = (lead: Lead, set: Record<string, string>) => { for (const [key, is] of Object.entries(set)) step(lead, 'careSign', { key, is }); };

  // Four months in, and last month's report is due.
  const grace = cared(make('Grace Mensah', 'Mensah Dental Care', 200), 'accelerator', 'USD', 'growth', 900, 4, 3, { address: '8 Ring Road, Accra, Ghana', keeper: 'Kojo, who runs your office', missed: 21 });
  for (const ago of [73, 66, 59, 52, 45, 38, 30, 23, 16]) note(grace, ago, 'check', '');
  note(grace, 9, 'check', 'The booking page showed Monday as free, and it was a holiday', { ok: false }); note(grace, 9, 'fix', 'Holidays didn’t reach the booking page', { began: on(-9), fixed: on(-8) }); note(grace, 2, 'check', '');
  note(grace, 25, 'answers', 'The new prices for fitting', { n: 6 }); note(grace, 20, 'improve', 'The assistant now asks for the room size before the budget'); note(grace, 14, 'tidy', 'Counted your enquiries. Two had no reply, so I told Kojo'); note(grace, 12, 'help', 'Showed Kojo how to export the list', { n: 25 }); note(grace, 11, 'improve', 'The second message goes a day earlier'); note(grace, 5, 'call', 'We went through last month and agreed the next change');
  note(grace, 1, 'answers', 'Opening hours for the new showroom', { n: 2 });
  step(grace, 'careMonth', { k: 1, set: { came: 58, booked: 11, waiting: 4, number: 9, words: 'A slower month.' } }); step(grace, 'careMonth', { k: 1, sent: on(-32) }, 32);
  step(grace, 'careMonth', { k: 2, set: { came: 71, booked: 16, waiting: 2, number: 5, suggest: 'Ask happy clients for a photo of the finished kitchen, and add the best three to the page', words: 'More people booked, and only two were left waiting at the end of the month. The holiday mistake was mine to catch sooner, and it can’t happen again.' } });
  signs(grace, { use: 'green', wait: 'green', talk: 'green', number: 'green' });

  // The Monthly Check-Up, second month. This month's check is still to do.
  const helen = cared(make('Helen Price', 'Price and Daughters', 120), 'starter', 'USD', 'light', 100, 2, 7, { address: '19 Mill Lane, Leeds, United Kingdom', keeper: 'Anna, your sales manager', missed: 9 });
  note(helen, 32, 'check', ''); step(helen, 'careMonth', { k: 0, set: { came: 31, waiting: 1 } }); step(helen, 'careMonth', { k: 0, sent: on(-6) }, 6);
  note(helen, 1, 'fix', 'The enquiry form asks for the phone number twice'); signs(helen, { use: 'green', wait: 'green' });

  // Their pages, opened every morning. Helen's form went missing two days ago.
  const page = (lead: Lead, url: string, more: Body = {}) => { step(lead, 'carePage', { url, form: true }); const p = lead.deal!.care!.page!; p.last = { at: new Date(now - 2 * 3_600_000).toISOString(), ok: !more.down }; Object.assign(p, more); };
  page(grace, 'mensah-interiors.example', { falls: [{ from: new Date(now - 41 * DAY).toISOString(), to: new Date(now - 40 * DAY).toISOString(), why: 'It didn’t open' }] });
  page(helen, 'priceanddaughters.example', { down: { since: new Date(now - 2 * DAY).toISOString(), why: 'It opens, and its enquiry form is gone' } });

  // A month that isn't paid.
  const amina = cared(make('Amina Bello', 'Bright Rooms Cleaning', 160), 'starter', 'NGN', 'essential', 300, 3, 4, { address: 'Yaba, Lagos, Nigeria', keeper: 'Bisi, your office manager', missed: 12, owes: true });
  for (const ago of [60, 53, 46, 39, 32, 25, 18, 11]) note(amina, ago, 'check', ''); note(amina, 20, 'answers', 'Prices for deep cleaning', { n: 4 });
  step(amina, 'careMonth', { k: 1, set: { came: 44, waiting: 6 } }); step(amina, 'careMonth', { k: 1, sent: on(-3) }, 3); signs(amina, { use: 'amber', talk: 'amber' });

  // They asked to stop at the end of this month.
  const kunle = cared(make('Kunle Ajayi', 'Ajayi Dental', 130), 'starter', 'NGN', 'light', 100, 3, 19, { address: '3 Allen Avenue, Ikeja, Lagos, Nigeria', keeper: 'Tolu, at your front desk', missed: 15 });
  note(kunle, 15, 'check', ''); step(kunle, 'careMonth', { k: 1, set: { came: 52, waiting: 0 } }); step(kunle, 'careMonth', { k: 1, sent: on(-17) }, 17);
  step(kunle, 'careStop', { last: lagosDay(at(careFrom(kunle.deal!, 3)!) - DAY), why: 'self', words: 'Tolu can run it now.', asked: on(-2) }, 2);

  // Their last day has passed, and two things are left on the closing list.
  const ruth = cared(make('Ruth Danjuma', 'Danjuma Legal', 190), 'starter', 'NGN', 'essential', 350, 2, 33, { address: 'Wuse, Abuja, Nigeria', keeper: 'Sani, your clerk', missed: 10 });
  for (const ago of [50, 43, 36, 29, 22, 15, 8]) note(ruth, ago, 'check', '');
  step(ruth, 'careStop', { last: lagosDay(at(careFrom(ruth.deal!, 2)!) - DAY), why: 'price', asked: on(-12) }, 12);
  for (const key of ['told', 'fixes', 'guide', 'keys']) step(ruth, 'careClose', { key, on: today });
  return [grace, helen, amina, kunle, ruth];
}
