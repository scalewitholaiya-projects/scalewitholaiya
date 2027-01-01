// Module 8, the last part: the Friday numbers, how each job is done, and the second check. Everyone and everything here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { JOBS, MONEY_HOUR, REVIEW, SECOND } from '../../src/content/ways.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { businessStep, earnedIn, numbersOf, potsOf, recordsOf, unearned, type Docs } from '../../src/lib/leads/business.ts';
import { fridayNote, isFriday, lastSeven } from '../../src/lib/leads/friday.ts';
import { practiceBusiness } from '../../src/lib/leads/practice-business.ts';
import { PRACTICE_BILLING, takeFrom } from '../../src/lib/leads/practice-invoices.ts';
import { dailyRun } from '../../src/lib/leads/run.ts';
import { DAY } from '../../src/lib/leads/score.ts';
import { amounts, paperWords, secondCheck, type CheckOn } from '../../src/lib/leads/second-check.ts';
import { addLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { isMoneyWeek, reviewWeek, reviewsKept } from '../../src/lib/leads/ways.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => { world.close(); });
const at = (d: string, hour = 7) => Date.parse(`${d}T${String(hour).padStart(2, '0')}:00:00+01:00`);
const person = (now: number) => (name: string, business: string, days: number) => { const t = new Date(now - days * DAY).toISOString(); return { id: name.toLowerCase().replace(/\W+/g, '-'), name, email: 'x@example.com', business: { name: business }, pathway: 'dental', answers: {}, tools: {}, source: { first: 'Referral', latest: 'Referral' }, may: {}, stage: 'ready', stageAt: t, readiness: {}, checks: { problem: true, number: true, decider: true, realistic: true }, sent: {}, followUps: 0, lastActivityAt: t, createdAt: t, updatedAt: t, history: [] } as unknown as Lead; };
const made = (now: number) => { const { leads, docs } = practiceBusiness(person(now), PRACTICE_BILLING(), takeFrom({}), now); return { leads, docs, r: recordsOf(docs) }; };
const press = (docs: Docs, action: string, body: Record<string, unknown>, now = Date.now()) => { const { doc, change } = businessStep(action, body, now); docs[doc] ??= {}; change(docs[doc]); return recordsOf(docs).ways; };

describe('the Friday numbers', () => {
  beforeEach(async () => { world.clear(); world.state.rate = { rate: 1400, date: '2027-03-19' }; });
  const MAIL = 'ismail@example.com';
  test('come every Friday, only to him, and on no other day', async () => {
    await saveSettings({ sales: true, sending: 'on', alertTo: MAIL });
    await dailyRun(at('2027-03-18')); assert.equal(world.sent.length, 0);
    await dailyRun(at('2027-03-19')); assert.equal(world.sent.length, 1);
    const [m] = world.sent; assert.deepEqual(m.to, [MAIL]); assert.equal(m.subject, 'Your Friday numbers, 19 March'); assert.match(m.text, /The last seven days/); assert.match(m.text, /Open your numbers: https:\/\/www\.scalewitholaiya\.com\/admin-olaiya\n/); assert.doesNotMatch(m.text, /money hour/);
    await dailyRun(at('2027-03-20')); assert.equal(world.sent.length, 1);
  });
  test('stay off when sending is off, and go only to him in a test too', async () => {
    await saveSettings({ sales: true, sending: 'off', alertTo: MAIL }); await dailyRun(at('2027-03-19')); assert.equal(world.sent.length, 0);
    await saveSettings({ sending: 'test' }); await dailyRun(at('2027-03-19')); assert.deepEqual(world.sent.map((m) => m.to), [[MAIL]]);
  });
  test('a morning list still comes with them, in one email', async () => {
    await saveSettings({ sales: true, sending: 'on', alertTo: MAIL });
    await addLead({ ...person(at('2027-03-15'))('Made Up', 'Made Up Ltd', 1), id: 'made-up', email: '', stopKey: 'x', next: { what: 'Send the price', who: 'Ismail', due: new Date(at('2027-03-18')).toISOString(), own: true } } as Lead);
    await dailyRun(at('2027-03-19')); assert.equal(world.sent.length, 1); assert.match(world.sent[0].text, /The last seven days[\s\S]*What needs you[\s\S]*Due today or late\nMade Up: Send the price/);
  });
  test('the figures are the numbers page’s own', () => {
    const now = at('2027-03-19', 9), { leads, r } = made(now), n = numbersOf(leads, r, { now, rate: 1400 }), note = fridayNote(leads, r, now, 1400).lines.join('\n');
    assert.ok(note.includes(`Client work booked: ${Math.round(n.room.booked)} of 76 hours`)); assert.ok(note.includes(`New leads: ${n.leads.count}`)); for (const x of n.needs) assert.equal(note.includes(x.text), !x.go.endsWith('tab=friday')); assert.doesNotMatch(note, /—|–|undefined|NaN/);
  });
  test('the first Friday looks at the whole month before, and splits it', () => {
    const now = at('2027-04-02', 9), { leads, r } = made(now), note = fridayNote(leads, r, now, 1400).lines.join('\n');
    assert.match(note, /March, the whole month/); assert.match(note, /Your money hour/); assert.match(note, /Tax and yearly filings, 30%/); assert.equal(isFriday(now), true); assert.equal(isMoneyWeek('2027-03-29'), true); assert.equal(isMoneyWeek('2027-04-05'), false);
  });
  test('the last seven days leave today out', () => {
    const now = at('2027-03-19'), l = (day: string) => ({ ...person(now)('A B', 'C', 0), createdAt: new Date(at(day, 12)).toISOString() }) as Lead;
    assert.equal(lastSeven([l('2027-03-19'), l('2027-03-18'), l('2027-03-12'), l('2027-03-11')], now).leads, 2);
  });
});

describe('the four pots', () => {
  test('earned money, month by month, adds up to what arrived less what isn’t earned yet', () => {
    const now = at('2027-03-19', 9), { leads, r } = made(now);
    for (const [cur, key] of [['USD', 'usd'], ['NGN', 'ngn']] as const) {
      const months = numbersOf(leads, r, { now }).before.map((m) => m.month), all = leads.flatMap((l) => l.deal?.payments ?? []).filter((p) => p.paid && p.currency === cur).reduce((n, p) => n + p.paid!.amount, 0);
      const earned = [...Array(12)].map((_, i) => { const m = new Date(Date.UTC(2026, 3 + i, 1)).toISOString().slice(0, 7); return numbersOf(leads, r, { month: m, now }).earned[key]; }).reduce((n, x) => n + x, 0);
      assert.ok(months.length); assert.ok(Math.abs(earned - (all - unearned(leads, r, cur, now))) < 0.05, `${cur}: ${earned} ${all}`);
    }
  });
  test('half of a Starter isn’t earned until its first stage is finished', () => {
    const now = at('2027-03-19', 9), { leads, r } = made(now), zara = leads.filter((l) => l.name === 'Zara Musa'), half = zara[0].deal!.payments[0].paid!.amount;
    assert.equal(earnedIn({ usd: 0, ngn: half }, zara, r, '2027-03', now).ngn, half - unearned(zara, r, 'NGN', now));
  });
  test('always add up to the whole, and never go below zero', () => {
    const { ways } = recordsOf({}), p = potsOf({ usd: 100.01, ngn: 33333 }, ways.shares); assert.equal(Math.round(p.reduce((n, x) => n + x.sum.usd, 0) * 100), 10001); assert.equal(p.reduce((n, x) => n + x.sum.ngn, 0), 33333); assert.ok(potsOf({ usd: -5, ngn: 0 }, ways.shares).every((x) => x.sum.usd === 0));
  });
  test('his own shares win, and must make 100', () => { const d: Docs = {}; assert.throws(() => press(d, 'potsSet', { you: 50, tax: 30, running: 20, safety: 10 }), /add up to 110/); assert.equal(press(d, 'potsSet', { you: '35', tax: '35', running: '20', safety: '10' }).shares.tax, 35); });
});

describe('how each job is done', () => {
  test('seven come with it, and each can be used by someone else', () => { const w = recordsOf({}).ways; assert.equal(Object.keys(w.pages).length, 7); for (const p of Object.values(JOBS)) { assert.ok(p.steps.length >= 5 && p.steps.length <= 10, p.name); assert.ok(p.starts && p.done && p.ask); assert.doesNotMatch(JSON.stringify(p), /—|–|\b(he|she|him|her|his)\b/i); } });
  test('his words win, and he can go back', () => {
    const d: Docs = {}, body = { key: 'calls', name: 'Calls', starts: 'x', steps: '1. One\n\n2) Two', done: 'Done', ask: '' };
    assert.deepEqual(press(d, 'pageSave', body).pages.calls.steps, ['One', 'Two']); press(d, 'pageUsed', { key: 'calls', by: 'Tola' }); const w = press(d, 'pageBack', { key: 'calls' }); assert.equal(w.pages.calls.name, JOBS.calls.name); assert.equal(w.pages.calls.by, 'Tola');
    assert.equal('calls' in press(d, 'pageDrop', { key: 'calls' }).pages, false); assert.ok('calls' in press(d, 'pageSave', body).pages);
  });
  test('a new one is added, and an unfinished one is refused', () => { const d: Docs = {}, w = press(d, 'pageSave', { name: 'Send the newsletter', steps: ['Paste'], done: 'Sent' }); assert.equal(Object.keys(w.pages).length, 8); assert.throws(() => press(d, 'pageSave', { name: 'x', steps: '', done: 'y' }), /one step/); assert.throws(() => press(d, 'pageSave', { name: 'x', steps: 'a', done: '' }), /finished looks like/); assert.throws(() => press(d, 'pageSave', { key: 'a.b/c', name: 'x', steps: 'a', done: 'b' }), /again/); });
});

describe('the Friday review and decisions', () => {
  const NOW = at('2027-03-19', 9), WEEK = '2027-03-15';
  test('ticks are kept as he goes, and finishing needs a line and a job', () => {
    const d: Docs = {}; assert.equal(press(d, 'review', { week: WEEK, ticks: ['money', 'nonsense'] }, NOW).reviews[WEEK].ticks.join(), 'money');
    assert.throws(() => press(d, 'review', { week: WEEK, ticks: [], jobs: ['a'], done: true }, NOW), /learned/); assert.throws(() => press(d, 'review', { week: WEEK, learned: 'x', done: true }, NOW), /one job/); assert.throws(() => press(d, 'review', { week: '2027-03-16' }, NOW), /week/); assert.throws(() => press(d, 'review', { week: '2027-03-22' }, NOW), /week/);
    const done = press(d, 'review', { week: WEEK, ticks: REVIEW.map((x) => x.key), jobs: ['a', 'b', 'c', 'd'], learned: 'x', done: true }, NOW).reviews[WEEK]; assert.ok(done.at); assert.equal(done.jobs.length, 3); assert.ok(press(d, 'review', { week: WEEK, ticks: [] }, NOW).reviews[WEEK].at); assert.ok(MONEY_HOUR.length);
  });
  test('a missed Friday shows the week after, until it’s done, and only once he has begun', () => {
    const { leads } = made(NOW), needs = (docs: Docs, now: number) => numbersOf(leads, recordsOf(docs), { now }).needs.some((n) => n.go.endsWith('tab=friday')), done = (week: string) => ({ [week]: { ticks: [], jobs: ['a'], learned: 'x', at: 'y' } });
    assert.equal(needs({}, NOW), false); assert.equal(needs({ reviews: done('2027-03-08') }, NOW), true); assert.equal(needs({ reviews: done(WEEK) }, NOW), false); assert.equal(needs({ reviews: done('2027-03-08') }, at('2027-03-23')), true); assert.equal(needs({ reviews: done(WEEK) }, at('2027-03-23')), false);
    const w = recordsOf({ reviews: { ...done('2027-03-01'), ...done(WEEK) } }).ways; assert.deepEqual(reviewsKept(w, NOW), { done: 2, of: 3 }); assert.equal(reviewWeek(w, at('2027-03-24')), '2027-03-22'); assert.equal(reviewWeek(recordsOf({ reviews: done('2027-03-01') }).ways, at('2027-03-24')), WEEK);
  });
  test('decisions come one by one or several at once, and come back on their day', () => {
    const d: Docs = {}, w = press(d, 'decide', { many: 'Two builds at once | A third makes all late | 2027-06-01\n\nSell the audit first | It’s easy to say yes to', on: '2027-03-01' }, NOW); assert.equal(w.decisions.length, 2); assert.equal(w.decisions[0].on, '2027-03-01');
    assert.throws(() => press(d, 'decide', { chose: 'x', why: '' }, NOW), /Write why/); assert.throws(() => press(d, 'decide', { many: 'only what\nanother' }, NOW), /only what/); assert.throws(() => press(d, 'decide', { chose: 'x', why: 'y', again: '1 June' }, NOW), /like this/);
    const { leads } = made(NOW), due = (now: number) => numbersOf(leads, recordsOf(d), { now }).needs.filter((n) => n.text.includes('Two builds at once')).length; assert.equal(due(NOW), 0); assert.equal(due(at('2027-06-01')), 1);
    const id = recordsOf(d).ways.decisions.find((x) => x.again)!.id; press(d, 'decideAgain', { id, over: true }, at('2027-06-02')); assert.equal(due(at('2027-06-03')), 0);
  });
  test('all of it is saved in his own database, behind his sign-in', async () => { world.clear(); await act('decide', { chose: 'Made-up choice', why: 'Because' }); assert.ok([...world.docs.keys()].includes('/crmBusiness/decisions')); assert.equal(recordsOf((await act('numbers', {}) as { docs: Docs }).docs).ways.decisions[0].chose, 'Made-up choice'); });
});

describe('the second check', () => {
  const NOW = at('2026-12-30', 9), amina = { ...person(NOW)('Amina Yusuf', 'Bright Rooms Cleaning', 3), id: 'a', email: 'amina@example.net', phone: '+2348035550001', deal: { service: 'starter', currency: 'USD', price: 3214, past: [], payments: [], sheet: {} } } as unknown as Lead, peter = { ...person(NOW)('Peter Udo', 'Udo Prints', 3), id: 'b' } as Lead;
  const see = (text: string, o: Partial<CheckOn> = {}) => secondCheck(text, { piece: 'message', client: amina, leads: [amina, peter], now: NOW, ...o }), titles = (text: string, o?: Partial<CheckOn>) => see(text, o).map((f) => f.title), hit = (text: string, re: RegExp, o?: Partial<CheckOn>) => assert.ok(titles(text, o).some((t) => re.test(t)), `${text} → ${titles(text, o)}`), miss = (text: string, re: RegExp, o?: Partial<CheckOn>) => assert.ok(!titles(text, o).some((t) => re.test(t)), `${text} → ${titles(text, o)}`);
  test('a good message has nothing against it', () => assert.deepEqual(see('Hi Amina, thanks for your time today. Your AI Growth Starter is $3,214, in two halves of $1,607. The work starts on Monday 11 January 2027. Reply yes, and I’ll send the agreement.'), []));
  test('empty spaces', () => { hit('Hi [name]', /filled in/); hit('Price: ____', /filled in/); hit('TBC', /filled in/); miss('Amina, read [this page](https://www.scalewitholaiya.com/terms)', /filled in/); });
  test('days and dates', () => { for (const x of ['Tuesday 11 January 2027', 'Tue 11th Jan 2027', 'Tuesday, January 11, 2027', '31 June 2027', 'Tuesday 11 January']) hit(`Amina ${x}`, /don’t match/); for (const x of ['Monday 11 January 2027', 'Mon 11 Jan', 'January 11, 2027', '29 February 2028', 'you may 12 times', 'In March 2027 we start']) miss(`Amina ${x}`, /don’t match/); hit('Amina, by 3 December 2026', /passed/); });
  test('sums', () => { hit('$3,214 + $150 = $3,464', /add up/); miss('$3,214 + $150 = $3,364', /add up/); hit('3 x $50 = $160', /add up/); miss('20% of $3,214 is $642.80', /add up/); hit('30% of ₦1,000,000 is ₦200,000', /add up/); hit('Design $500\nBuild $700\nTotal $1,300', /total/); miss('Design $500\nBuild $700\nTotal $1,200', /total/); assert.deepEqual(amounts('₦1.5m and $2k, N4,500').map((a) => [a.cur, a.value]), [['NGN', 1500000], ['USD', 2000], ['NGN', 4500]]); });
  test('prices', () => { hit('Amina, it’s $3,241', /aren’t your prices/); miss('Amina, it’s $3,214, or $499 for the audit, or $750 for the website', /aren’t your prices/); hit('Amina: Starter $2,450', /price isn’t in it/, { piece: 'paper' }); hit('Amina, $100 or ₦140,000', /both dollars and naira/); hit('Amina, you get 20% off', /discount/); miss('Amina, we don’t give a discount', /discount/); });
  test('promises', () => { hit('Amina, we guarantee results', /too much/); miss('Amina, I can’t guarantee results', /too much/); hit('Amina, free fixes for 30 days', /7 days/); miss('Amina, free fixes for 7 days', /7 days/); });
  test('names', () => { hit('Amina, like Udo Prints', /someone else/); hit('Bright Room Cleaning', /spelled/); miss('Bright Rooms Cleaning', /spelled|isn’t in it/); hit('Hello there', /isn’t in it/); hit('Udo Prints', /names people/, { client: undefined }); hit('Scale With Olaiya', /own name/, { client: undefined }); });
  test('secrets are found, and never shown whole', () => { const f = see('Amina, password: hunter2x and card 4111 1111 1111 1111'); const s = f.find((x) => /secret/.test(x.title))!; assert.equal(s.bits.length, 2); assert.doesNotMatch(JSON.stringify(f), /hunter2x|4111 1111/); miss('Amina, invoice 1234 5678 9012 3456', /secret/); });
  test('other people’s details and links', () => { hit('Amina, joe@gmail.com', /email address/); miss('Amina, amina@example.net or 0803 555 0001 or 08100985574 or info@scalewitholaiya.com', /email address/); hit('Amina http://localhost:3000/x', /won’t work/); hit('Amina http://foo.com', /safe one/); miss('Amina https://foo.com/a.', /link/i); });
  test('easy words', () => { hit('Amina, we leverage AI', /hard/); hit(`Amina ${'word '.repeat(40)}.`.replace(/word /g, (_, i) => `w${i} `), /long/); hit('Amina, the the plan', /twice/); hit('We open at 9', /says it’s an AI/, { piece: 'answers' }); miss('I’m an AI assistant', /says it’s an AI/, { piece: 'answers' }); });
  test('his own papers pass, apart from days gone by and a long clause', () => { const { leads } = made(NOW); let n = 0; for (const l of leads) { const p = paperWords(l, NOW); if (!p) continue; n++; for (const f of secondCheck(p.text, { piece: 'paper', client: l, leads, now: NOW })) assert.match(f.title, /already passed|very long/, `${p.name}: ${f.title} ${f.bits}`); } assert.ok(n >= 8); });
  test('nothing goes as ready without seven yeses, and the words are never kept', () => {
    const d: Docs = {}, body = { what: 'Proposal', piece: 'paper', yes: SECOND.map(([k]) => k), ready: true, text: 'secret words' }; assert.throws(() => press(d, 'checkSave', { ...body, yes: ['same'] }), /seven/); assert.throws(() => press(d, 'checkSave', { ...body, must: 1 }), /fixed/); assert.equal(press(d, 'checkSave', body).checks[0].ready, true); assert.doesNotMatch(JSON.stringify(d), /secret words/);
  });
});
