// Projects on the practice page. Every business is made up, and each one went through the same steps as a real one.
import type { StepKey } from '../../content/project.ts';
import { dealStep } from './deal.ts';
import type { Take } from './invoice.ts';
import { savePlan } from './papers.ts';
import { practiceDue } from './practice-invoices.ts';
import { DAY, lagosDay } from './score.ts';
import type { Billing, Lead, WorkTest } from './types.ts';
import { planOfWork, workStep } from './work.ts';
import { workingDayFrom } from './work-plan.ts';

type Body = Record<string, any>;
/** The answers a made-up cleaning company approved, in the order of the usual questions. */
const CLEANING = ['A first home clean is from ₦45,000. The price depends on the number of rooms, so we confirm it before you book.', 'All cleaning products, equipment and two cleaners.', 'Travel is included in Lagos. We tell you before you book if anything adds to the price.', 'We don’t have discounts to offer here. A person can suggest a smaller clean that fits your budget.', 'Yes, half when you book and half when we finish.', 'By bank transfer. The details are on your invoice.',
  'Home cleaning, office cleaning, and cleaning after building work.', 'For a lived-in home, choose home cleaning. For dust and paint after work, choose cleaning after building work.', 'Yes, we clean carpets and sofas. A person will confirm the price.', 'Outside windows above the first floor, and pest control.', 'Monday to Saturday, 8 AM to 6 PM, Lagos time.', 'Usually within 3 working days. The calendar shows the free times.', 'About 4 hours for a three-bedroom home.', 'No. We open again on the next working day.',
  'Yaba, Lagos.', 'Yaba, Surulere, Ikeja, Gbagada and Lekki.', 'Yes, we always come to you.', 'Choose a free time on this page. You’ll get a message to confirm it.', 'Yes, up to 24 hours before. Use the link in your message.', 'Tell us as soon as you can. We’ll wait up to 30 minutes.', 'Clear valuables and breakable things away, and make sure there’s water and light.', 'Two trained members of our own staff.', 'Yes. If you tell us within 24 hours that something was missed, we come back and clean it free.', 'Yes, two reviews are on this page.', 'Yes, Bright Rooms Cleaning Ltd is a registered company.',
  'I’m sorry about that. I’ll pass this to Bisi now, and she’ll reply today.', 'If we haven’t cleaned yet, yes, in full. After that, a person will look at it with you.', 'Please tell us what happened. I’ll pass it to Bisi now.', 'We use them only to answer you and book your clean. You can ask us to delete them.', 'Reply “stop”, and we won’t write to you again.'];

/** Made-up clients at different points: in their tests, half built, just handed over, two departments, and signed but not started. */
export function practiceProjects(make: (name: string, business: string, days: number) => Lead, billing: Billing, take: Take, now = Date.now()): Lead[] {
  const on = (days: number) => lagosDay(now + days * DAY), today = on(0);
  const signed = (lead: Lead, service: string, currency: string, ago: number, plan: Body, address: string, numbers: Body) => {
    const run = (action: string, body: Body, back: number) => { dealStep(lead, action, body, now - back * DAY); practiceDue(lead, billing, take, now - back * DAY); };
    run('deal', { service, currency, startOn: on(-ago) }, ago + 12); if (currency === 'NGN') run('naira', { rate: 1400, date: on(-ago - 12) }, ago + 12);
    run('sheet', { sheet: numbers }, ago + 12); savePlan(lead, { client: { legal: `${lead.business.name} Ltd (made up)`, address, role: 'Founder' }, plan });
    run('proposalSent', { holdsUntil: on(5) }, ago + 11); run('agreed', {}, ago + 8); run('paperSent', {}, ago + 8); run('signed', {}, ago + 6);
    const first = lead.deal!.payments.find((p) => p.status === 'open');
    if (first) run('payByHand', { pay: first.id, amount: first.amount, on: on(-ago - 4), ref: 'Made-up transfer' }, ago + 4);
    return lead;
  };
  const step = (lead: Lead, action: string, body: Body, ago = 0) => workStep(lead, action, body, now - ago * DAY);
  const work = (lead: Lead) => lead.deal!.work!;
  /** Finishes a step on the day it was planned for, or today if that day hasn't come. */
  const finish = (lead: Lead, keys: StepKey[], tell = true) => { for (const key of keys) { const s = planOfWork(work(lead), lead.deal!.service as 'starter').find((x) => x.key === key)!, d = s.planned && s.planned < today ? s.planned : today; step(lead, 'workDate', { step: key, done: d, ...(tell && s.tell && { told: d }) }); } };
  const access = (lead: Lead, n: number, given: string) => work(lead).access.slice(0, n).forEach((a) => step(lead, 'workRow', { list: 'access', row: a.id, set: { two: 'yes', given } }));
  const answer = (lead: Lead, words: string[], n = words.length, asks = ['How much is a home clean?', 'Can you clean carpets and sofas?']) => work(lead).answers.slice(0, n).forEach((a, i) => step(lead, 'workRow', { list: 'answers', row: a.id, set: { answer: words[i], state: 'approved', ...(i === 0 && { ask: asks[0] }), ...(i === 8 && { ask: asks[1] }) } }));
  const test = (lead: Lead, t: WorkTest, set: Body) => step(lead, 'workRow', { list: 'tests', row: t.id, set });
  const back = (d: string, n: number) => { let x = d; for (let i = 0; i < n;) { x = lagosDay(Date.parse(`${x}T12:00:00Z`) - DAY); if (![0, 6].includes(new Date(`${x}T12:00:00Z`).getUTCDay())) i++; } return x; };

  // Thirteen working days in: the test week.
  let begin = 17; while (begin < 40 && workingDayFrom(on(-begin), 13) < today) begin--;
  const amina = signed(make('Amina Bello', 'Bright Rooms Cleaning', 40), 'starter', 'NGN', Math.max(begin, 15), { keeper: 'Bisi, your office manager', tools: 'WhatsApp Business', told: 'You run a cleaning company with 12 staff.' }, 'Yaba, Lagos, Nigeria', { enquiries: 40, bought: 7, missed: 12, worth: 280_000, software: 70_000 });
  step(amina, 'workStart', {}, 14); access(amina, 4, on(-16)); answer(amina, CLEANING);
  finish(amina, ['one', 'two', 'three', 'testing']);
  for (const [what, round] of [['Put “Book a clean” at the top of the page', 'site'], ['Ask for the area before the phone number on the form', 'one'], ['Shorten the second follow-up message', 'two']]) step(amina, 'workRow', { list: 'changes', set: { what, round, on: back(today, 4), done: back(today, 3) } });
  step(amina, 'workRow', { list: 'changes', set: { what: 'Add Instagram as a second way to enquire', round: 'extra', price: 350_000, on: back(today, 1) } });
  step(amina, 'workTests', { who: 'us', on: back(today, 2) });
  work(amina).tests.forEach((t, i) => { if (i < 7 || i === 8) test(amina, t, { result: 'pass', on: back(today, 1) }); });
  test(amina, work(amina).tests[7], { result: 'fail', on: back(today, 1), note: 'A reply by email didn’t stop the next message. Now it does' });

  const grace = signed(make('Grace Mensah', 'Mensah Dental Care', 30), 'accelerator', 'USD', 9, { keeper: 'Kojo, who runs your office', tools: 'WhatsApp Business' }, '8 Ring Road, Accra, Ghana', { enquiries: 60, bought: 8, missed: 21, worth: 900, software: 55 });
  step(grace, 'workStart', {}, 8); access(grace, 2, on(-7)); finish(grace, ['one'], false);
  const kitchens = ['A new kitchen is from $4,800. We measure first, then give you a fixed price.', 'Design, units, fitting and taking the old kitchen away.', 'Moving pipes or sockets. We tell you before you decide.'];
  answer(grace, kitchens, 3, ['How much is a new kitchen?', '']); work(grace).answers.slice(3, 9).forEach((a) => step(grace, 'workRow', { list: 'answers', row: a.id, set: { answer: 'We’ll confirm this one with you by phone.' } }));
  step(grace, 'workRow', { list: 'answers', row: work(grace).answers[4].id, set: { state: 'change' } });

  const helen = signed(make('Helen Price', 'Price and Daughters', 60), 'starter', 'USD', 32, { keeper: 'Anna, your sales manager', tools: 'an email service' }, '19 Mill Lane, Leeds, United Kingdom', { enquiries: 30, bought: 6, missed: 9, worth: 4000, software: 50 });
  step(helen, 'workStart', {}, 30); access(helen, 3, on(-30)); answer(helen, CLEANING.map(() => 'Yes. Our own words for this are on the approved list.'), 30, ['How much is a garden room?', 'Can you build on a slope?']);
  step(helen, 'workTests', { who: 'us', on: on(-9) }); step(helen, 'workTests', { who: 'them', on: on(-7) });
  finish(helen, ['one', 'two', 'three', 'testing', 'tested']); dealStep(helen, 'reached', { part: 1 }, now - 7 * DAY); practiceDue(helen, billing, take, now - 7 * DAY);
  const last = helen.deal!.payments.find((p) => p.status === 'open')!; dealStep(helen, 'payByHand', { pay: last.id, amount: last.amount, on: on(-5), ref: 'Made-up transfer' }, now - 5 * DAY); practiceDue(helen, billing, take, now - 5 * DAY);
  step(helen, 'workDate', { step: 'handover', done: on(-4), told: on(-4) }); step(helen, 'workDate', { step: 'strange', done: on(-2) });
  step(helen, 'workRow', { list: 'fixes', set: { what: 'The form asks for the phone number twice', part: 'yes', on: back(today, 2), began: back(today, 1), fixed: back(today, 1) } });
  step(helen, 'workRow', { list: 'fixes', set: { what: 'An alert came late on Sunday', part: 'yes', on: today } });

  const tunde = signed(make('Tunde Hassan', 'Hassan Homes', 90), 'transformation', 'NGN', 45, { departments: 'sales, support and bookings', keeper: 'Ife, your operations manager', tools: 'an email service' }, 'Wuse, Abuja, Nigeria', { enquiries: 200, bought: 20, missed: 70, worth: 900_000, software: 300_000 });
  step(tunde, 'workStart', {}, 44); access(tunde, 4, on(-43)); answer(tunde, CLEANING.map(() => 'The approved words for this are agreed with each department.'), 24, ['How much is a three-bedroom home?', 'Can I choose the finish?']);
  const when: [StepKey, number][] = [['one', -38], ['two', -9], ['three', 24], ['handover', 38]];
  for (const [key, d] of when) step(tunde, 'workDate', { step: key, plan: workingDayFrom(on(d), 1) });
  finish(tunde, ['one', 'two']); step(tunde, 'workTests', { who: 'us', dept: 0, on: on(-12) }); step(tunde, 'workTests', { who: 'them', dept: 0, on: on(-10) }); step(tunde, 'workSet', { set: { live: { at: 0, on: on(-9) } } });

  const kunle = signed(make('Kunle Ajayi', 'Ajayi Fitness', 20), 'starter', 'NGN', -6, { keeper: 'Tolu, at your front desk', tools: 'WhatsApp Business' }, '3 Allen Avenue, Ikeja, Lagos, Nigeria', { enquiries: 50, bought: 9, missed: 15, worth: 60_000, software: 70_000 });
  // A dental practice, in its second week. Its questions, tests and steps speak about patients.
  const dana = signed(make('Dana Aziz', 'Azure Dental', 24), 'starter', 'USD', 9, { keeper: 'Rana, at your front desk', tools: 'WhatsApp Business' }, 'Made-up Road 1, Dubai, United Arab Emirates', { enquiries: 60, bought: 9, missed: 18, worth: 1500, software: 50 });
  step(dana, 'workStart', {}, 9); finish(dana, ['one']);
  return [amina, grace, helen, tunde, kunle, dana];
}
