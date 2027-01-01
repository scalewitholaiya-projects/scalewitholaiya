// The project tracker, Module 6: it follows a signature, keeps the plan's dates, and never lets an invoice go before the tests have passed. Every person here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { testsFor } from '../../src/content/papers.ts';
import { ANSWERS, QUESTIONS, STEPS } from '../../src/content/project.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { PRACTICE_BILLING, takeFrom } from '../../src/lib/leads/practice-invoices.ts';
import { practiceProjects } from '../../src/lib/leads/practice-projects.ts';
import { dailyRun } from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { blankLead, changeLead, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, Work } from '../../src/lib/leads/types.ts';
import { clientUpdate, dayCount, easter, findProject, fixFree, freeUntil, looksOf, phaseOf, planOfWork, projectsOf, usualHolidays, workingDayFrom, workingDays } from '../../src/lib/leads/work-plan.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on' });
  await act('bank', { currency: 'NGN', bank: 'Made-up Bank', name: 'Scale with Olaiya Limited', number: '0123456789', again: '0123456789' });
  await act('billing', { on: true });
  world.sent.length = 0;
});
const toClients = () => world.sent.filter((m) => !m.to.includes('info@scalewitholaiya.com'));

async function client(service = 'starter', { sign = true, start = true, pay = true, plan = {} as object, pathway = 'dental' } = {}) {
  const { id } = await act('add', { pathway, name: 'Amina Bello', email: 'amina@example.com', source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Bright Rooms Cleaning'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead }; return got.lead ?? got; };
  const now = async () => (await getLead(id))!, work = async () => (await now()).deal!.work!;
  await press('deal', { service, currency: 'NGN', startOn: today }); await press('naira');
  await press('sheet', { sheet: { enquiries: 40, bought: 7, missed: 12, worth: 280000 } });
  await press('paperPlan', { plan: { keeper: 'Bisi, your office manager', ...plan } });
  await press('proposalSent', { holdsUntil: inDays(10) }); await press('agreed'); await press('paperSent');
  if (sign) await press('signed');
  if (pay) { const p = (await now()).deal!.payments[0]; await press('payByHand', { pay: p.id, amount: p.amount, on: today }); }
  if (sign && start) await press('workStart');
  return { id, press, now, work, row: async (list: keyof Work, i: number, set: object) => press('workRow', { list, row: ((await work())[list] as { id: string }[])[i].id, set }) };
}
const project = async (c: { now: () => Promise<Lead> }) => findProject(await c.now())!;

describe('the plan’s dates', () => {
  test('working days start on the first day, and skip weekends, holidays and the days we waited', () => {
    assert.equal(workingDayFrom('2027-02-01', 1), '2027-02-01'); // A Monday.
    assert.equal(workingDayFrom('2027-02-01', 4), '2027-02-04');
    assert.equal(workingDayFrom('2027-02-01', 16), '2027-02-22');
    assert.equal(workingDayFrom('2027-02-06', 1), '2027-02-08'); // A Saturday waits for Monday.
    assert.equal(workingDayFrom('2027-02-01', 4, ['2027-02-03']), '2027-02-05');
    assert.deepEqual([workingDays('2027-02-05', '2027-02-05'), workingDays('2027-02-05', '2027-02-08'), workingDays('2027-02-05', '2027-02-09')], [0, 1, 2]);
  });
  test('Easter and the fixed holidays are right, and a weekend one is left out', () => {
    assert.deepEqual([2025, 2026, 2027, 2028, 2030].map(easter), ['2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16', '2030-04-21']);
    assert.deepEqual(usualHolidays('2027-03-01', 120), ['2027-03-26', '2027-03-29']); // 1 May and 12 June 2027 are Saturdays.
  });
  test('the three builds land on the days in the module plan', () => {
    const w = (o: object = {}) => ({ start: '2027-02-01', waited: 0, holidays: [], dates: {}, departments: [], live: [], ...o }) as unknown as Work;
    const days = (o: object, s: 'starter' | 'accelerator') => planOfWork(w(o), s).map((x) => x.planned);
    assert.deepEqual(days({}, 'starter'), ['2027-02-04', '2027-02-10', '2027-02-12', '2027-02-15', '2027-02-19', '2027-02-22', '2027-02-24', '2027-02-26', '2027-03-01', '2027-03-24']);
    assert.deepEqual(days({}, 'accelerator').slice(0, 6), ['2027-02-05', '2027-02-19', '2027-03-04', '2027-03-05', '2027-03-11', '2027-03-12']);
    assert.equal(days({ waited: 2 }, 'starter')[5], '2027-02-24');
    // After handover, everything counts from the day it really happened.
    assert.deepEqual(days({ dates: { handover: { done: '2027-02-25' } } }, 'starter').slice(6), ['2027-03-01', '2027-03-01', '2027-03-04', '2027-03-29']);
    assert.ok(planOfWork(w(), 'transformation').every((s) => !s.planned));
    assert.deepEqual(dayCount({ work: w(), service: 'starter' }, '2027-02-10'), { day: 8, of: 16 });
  });
});

describe('starting a project', () => {
  test('nobody here reads a client’s real chats, and a project saved under the old words still opens', async () => {
    assert.doesNotMatch(JSON.stringify(STEPS), /read (ten|the first)|assistant chats|check ten enquiries/i);
    for (const service of ['starter', 'smaller', 'accelerator', 'transformation'] as const) assert.match(STEPS[service].find((s) => s.key === 'chats')!.name, /made-up .*front desk .*without patient names/);
    // Saved projects keep only the step’s key and dates, so an old date shows beside the new words.
    const c = await client(); await changeLead(c.id, (l) => { l.deal!.work!.dates = { ...l.deal!.work!.dates, chats: { plan: '2027-03-04', done: today } }; });
    const step = planOfWork(await c.work(), 'starter').find((s) => s.key === 'chats')!;
    assert.deepEqual([step.planned, step.done], ['2027-03-04', today]); assert.equal(step.name, STEPS.starter.find((s) => s.key === 'chats')!.name);
  });
  test('it needs a signature, and then fills itself in from the papers', async () => {
    const c = await client('starter', { sign: false, pay: false });
    await assert.rejects(c.press('workStart'), /isn’t signed yet/);
    await c.press('signed'); await c.press('workStart');
    const w = await c.work();
    assert.equal(w.start, today); assert.equal(w.decides, 'Amina Bello'); assert.equal(w.keeper, 'Bisi'); assert.equal(w.number.before, 12);
    assert.deepEqual(w.tests.map((t) => t.text), testsFor('starter', 'dental'));
    assert.equal(w.answers.length, QUESTIONS.length); assert.equal(w.access.length, 8);
    await assert.rejects(c.press('workStart'), /started already/);
    assert.ok(looksOf(await project(c)).some((l) => l.now && /first payment hasn’t arrived/.test(l.text)));
  });
  test('it is the handover from sales, and the card then shows the next date', async () => {
    const c = await client('starter', { start: false });
    assert.match((await c.now()).next!.what, /Start their project/);
    await c.press('workStart');
    const lead = await c.now();
    assert.ok(lead.deal!.handedOver); assert.match(lead.next!.what, /^Project, Stage 1: audit and plan: planned for /);
  });
  test('a session or an audit has no project, and nothing starts with the sales steps off', async () => {
    const c = await client('starter', { start: false });
    await changeLead(c.id, (l) => { l.deal!.service = 'audit'; });
    await assert.rejects(c.press('workStart'), /Only a build/);
    await saveSettings({ sales: false });
    await assert.rejects(c.press('workStart'), /Turn on the sales steps/);
  });
  test('another sale keeps the first project, and both can be worked on', async () => {
    const c = await client(); await c.press('newSale');
    const lead = await c.now();
    assert.equal(lead.deal!.work, undefined); assert.equal(projectsOf(lead).length, 1);
    await c.press('workDate', { sale: 1, step: 'one', done: today });
    assert.equal((await c.now()).deal!.past[0].work!.dates.one!.done, today);
  });
  test('a card with a project can’t be deleted or joined away, and its signature can’t be taken back', async () => {
    const c = await client();
    await assert.rejects(c.press('signed', { undo: true }), /project has started/);
    await assert.rejects(act('remove', { id: c.id }), /need to keep|may need/);
    const other = await act('add', { pathway: 'dental', name: 'Amina B', phone: '08000000000' }) as Lead;
    await assert.rejects(act('join', { id: other.id, other: c.id }), /payments on it|project on it/);
  });
});

describe('the tests and the invoice that follows them', () => {
  test('no invoice goes before every test has passed, from any page', async () => {
    const c = await client(); world.sent.length = 0;
    await assert.rejects(c.press('reached', { part: 1 }), /10 tests in their project haven’t passed yet/);
    await c.press('workTests', { who: 'them', on: today });
    await c.row('tests', 7, { result: 'fail' });
    await assert.rejects(c.press('reached', { part: 1 }), /1 test in their project hasn’t passed yet/);
    assert.equal(toClients().length, 0);
    await c.row('tests', 7, { again: 'pass' });
    assert.ok(looksOf(await project(c)).some((l) => /Every test has passed/.test(l.text)));
    await c.press('reached', { part: 1 });
    assert.equal(toClients().length, 1); assert.match(toClients()[0].subject, /[Ii]nvoice/);
    const lead = await c.now();
    assert.equal(lead.deal!.payments.filter((p) => p.part === 1).length, 1);
    // Once it has gone, a pass can’t quietly turn into a fail.
    await assert.rejects(c.row('tests', 0, { result: 'fail' }), /the invoice followed/);
  });
  test('nothing else in a project ever sends an email', async () => {
    const c = await client(); world.sent.length = 0;
    await c.press('workDate', { step: 'one', done: today, told: today }); await c.press('workRow', { list: 'changes', set: { what: 'A new word', round: 'extra', price: 50000 } });
    await c.press('workRow', { list: 'fixes', set: { what: 'The form' } }); await c.press('workTests', { who: 'them', on: today }); await c.press('workSet', { set: { waited: 2 } });
    assert.equal(world.sent.length, 0);
  });
  test('a Transformation sends its second payment for the first department, and its last for all of them', async () => {
    const c = await client('transformation', { plan: { departments: 'sales, support and bookings' } });
    let w = await c.work();
    assert.deepEqual(w.departments, ['Sales', 'Support', 'Bookings']); assert.equal(w.tests.length, 63);
    assert.ok(STEPS.transformation.every((s) => s.after || !s.day));
    await assert.rejects(c.press('reached', { part: 1 }), /in Sales/);
    await c.press('workTests', { who: 'them', dept: 0, on: today }); await c.press('reached', { part: 1 });
    await assert.rejects(c.press('reached', { part: 2 }), /42 tests/);
    for (const t of w.tests.filter((x) => x.dept === 2)) await c.press('workRow', { list: 'tests', row: t.id, set: { skip: true } });
    await c.press('workTests', { who: 'them', dept: 1, on: today });
    await assert.rejects(c.press('reached', { part: 2 }), /a department with no tests/);
    await c.press('workRow', { list: 'tests', dept: 2, set: { text: 'A booking shows on the page.' } }); w = await c.work();
    await c.press('workRow', { list: 'tests', row: w.tests.at(-1)!.id, set: { result: 'pass' } }); await c.press('reached', { part: 2 });
    assert.deepEqual((await c.now()).deal!.payments.map((p) => p.part), [0, 1, 2]);
  });
  test('the tests of a Starter are the signed ones, so none is added, changed or taken out', async () => {
    const c = await client();
    await assert.rejects(c.press('workRow', { list: 'tests', dept: 0, set: { text: 'Another' } }), /signed agreement/);
    await assert.rejects(c.row('tests', 0, { text: 'Easier' }), /signed agreement/); await assert.rejects(c.row('tests', 0, { skip: true }), /signed agreement/);
    await assert.rejects(c.press('workDrop', { list: 'tests', row: (await c.work()).tests[0].id }), /signed agreement/);
  });
});

describe('what the lists refuse', () => {
  test('an answer needs words before its yes, and new words need a new yes', async () => {
    const c = await client('starter', { pathway: 'general' });
    await assert.rejects(c.row('answers', 1, { state: 'approved' }), /Write the answer/);
    await assert.rejects(c.row('answers', 0, { answer: 'From ₦45,000', state: 'approved' }), /\[brackets\]/);
    await c.row('answers', 1, { answer: 'All products.', state: 'approved' });
    let a = (await c.work()).answers[1]; assert.deepEqual([a.state, a.by, a.on], ['approved', 'Amina Bello', today]);
    await c.row('answers', 1, { answer: 'All products and two cleaners.' });
    a = (await c.work()).answers[1]; assert.deepEqual([a.state, a.by, a.on], ['waiting', undefined, undefined]);
    await assert.rejects(c.press('workRow', { list: 'answers', set: { ask: 'One more?' } }), new RegExp(`up to ${ANSWERS.starter} answers`));
  });
  test('an extra is never done without a written yes', async () => {
    const c = await client(); await c.press('workRow', { list: 'changes', set: { what: 'Add Instagram', round: 'extra', price: 350000 } });
    assert.match(clientUpdate(await project(c)), /written yes, or a no, to this extra: Add Instagram\. The price is ₦350,000/);
    await assert.rejects(c.row('changes', 0, { done: today }), /written yes/);
    await c.row('changes', 0, { yes: today }); await c.row('changes', 0, { done: today });
  });
  test('dates in the future, told before finished, and passwords are all refused', async () => {
    const c = await client();
    await assert.rejects(c.press('workDate', { step: 'one', done: inDays(2) }), /not come yet/);
    await assert.rejects(c.press('workDate', { step: 'one', told: today }), /finished first/);
    await assert.rejects(c.row('access', 0, { role: 'password: hunter2' }), /never write one here/);
    assert.ok(!JSON.stringify(await c.work()).includes('hunter2'));
    await c.row('access', 0, { given: today }); await assert.rejects(c.press('workDrop', { list: 'access', row: (await c.work()).access[0].id }), /still open/);
  });
  test('a fix is free for seven days after handover, and only for what was agreed', async () => {
    const c = await client(); await c.press('workDate', { step: 'handover', done: today });
    const p = await project(c), on = (n: number) => ({ id: 'x', on: inDays(n), what: 'x', part: 'yes' as const });
    assert.equal(freeUntil(p), inDays(7)); assert.equal(fixFree(p, on(7)), 'free'); assert.equal(fixFree(p, on(8)), 'price');
    assert.equal(fixFree(p, { ...on(1), part: 'no' }), 'price'); assert.equal(fixFree(p, { id: 'x', on: today, what: 'x' }), 'ask');
  });
  test('two presses at the same moment are both kept', async () => {
    const c = await client(); world.state.clash = 1;
    await Promise.all([c.row('answers', 1, { answer: 'One' }), c.row('answers', 2, { answer: 'Two' })]);
    const w = await c.work(); assert.deepEqual([w.answers[1].answer, w.answers[2].answer], ['One', 'Two']);
  });
});

describe('the morning email and the words for a client', () => {
  test('it names a project that needs him, and stays quiet about one that doesn’t', async () => {
    const c = await client(); await c.press('workDate', { step: 'one', done: today }); world.sent.length = 0;
    await dailyRun();
    const mail = world.sent.find((m) => /Your (leads for|Friday numbers)/.test(m.subject))!;
    assert.match(mail.text, /Projects to look at/); assert.match(mail.text, /Bright Rooms Cleaning: Tell them in writing that Stage 1 is finished/);
    await c.press('workDate', { step: 'one', told: today }); world.sent.length = 0; await dailyRun(Date.now() + 60_000);
    assert.ok(!world.sent.some((m) => /Projects to look at/.test(m.text)));
  });
  test('a signed build with no project is on the list', async () => {
    await client('starter', { start: false }); world.sent.length = 0; await dailyRun();
    assert.match(world.sent.find((m) => /Your (leads for|Friday numbers)/.test(m.subject))!.text, /signed, and their project isn’t started yet/);
  });
  test('an update for the client never talks about money that is owed or our own list', async () => {
    const c = await client('starter', { pay: false }), words = clientUpdate(await project(c));
    assert.match(words, /^Hi Amina,/); assert.doesNotMatch(words, /payment|invoice|Their |undefined/);
  });
  test('the made-up projects stand where they should', () => {
    const make = (name: string, business: string, days: number) => { const l = blankLead({ name, email: 'x@example.com' }, 'x', new Date(Date.now() - days * DAY).toISOString()); l.business.name = business; l.pathway = 'dental'; l.stage = 'ready'; return l; };
    for (const at of [0, 1, 2, 3, 4, 5, 6]) {
      const leads = practiceProjects(make, PRACTICE_BILLING(Date.now() + at * DAY), takeFrom({}), Date.now() + at * DAY);
      assert.deepEqual(leads.map((l) => projectsOf(l).map(phaseOf)[0]), ['testing', 'building', 'settling', 'testing', undefined, 'building'], `day ${at}`);
    }
  });
});
