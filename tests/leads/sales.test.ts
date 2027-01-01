// Module 5: from the Growth Call to the first payment. Run with: npm run test:leads. Every person and payment here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { packages, startSmall } from '../../src/content/pricing.ts';
import { EIGHT, LOST, PROPOSAL_DAYS, SERVICES, proposalFollowUps, saleMessages } from '../../src/content/sales.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { morningList } from '../../src/lib/leads/card.ts';
import { clientNote, monthOf, nextPart, proposalNotes, split, stageValues, toNaira, valueCheck } from '../../src/lib/leads/deal.ts';
import * as pay from '../../src/lib/leads/pay.ts';
import { practiceLeads } from '../../src/lib/leads/practice.ts';
import * as run from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { changeLead, getLead, getSettings, saveSettings } from '../../src/lib/leads/store.ts';
import { DEFAULT_SETTINGS, SALES, type Deal, type Lead } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now());
const inDays = (n: number) => lagosDay(Date.now() + n * DAY);
beforeEach(() => { world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.noDollars = false; process.env.PAYSTACK_SECRET_KEY = 'sk_live_made-up'; });

/** Amina from the plan, with her call just held. */
async function amina(more: Partial<Lead> = {}) {
  await saveSettings({ sales: true });
  const lead = await act('add', { pathway: 'dental', name: 'Amina', email: 'amina@example.com', source: 'Event', contact: 'talk', answers: { team: '11-50', problem: 'followup', often: 'weekly', timing: '30days', decides: 'together', help: 'build' } }) as Lead;
  await changeLead(lead.id, (l) => { l.stage = 'held'; Object.assign(l, more); });
  const id = lead.id;
  const now = async () => (await getLead(id))!;
  const press = (action: string, body: object = {}) => act(action, { id, ...body }) as Promise<Lead>;
  return { id, now, press };
}
const numbers = { enquiries: 40, bought: 7, worth: 200, missed: 12 };
const agreedDeal = async () => {
  const a = await amina();
  await a.press('deal', { service: 'starter', currency: 'NGN' });
  await a.press('naira');
  await a.press('proposalSent', { holdsUntil: inDays(14), startOn: inDays(20) });
  await a.press('agreed');
  await a.press('payNew', { what: 'First half of AI Growth Starter', amount: 2249800, part: 0, number: 'SWO-2027-001', due: inDays(3) });
  const p = (await a.now()).deal!.payments[0];
  return { ...a, p };
};
const payOn = () => act('settings', { pay: true });
const go = async (a: { id: string; p: { key: string } }) => ((await pay.startPayment(a.id, a.p.key)) as { go: string }).go.split('/').pop()!;
const finish = (ref: string, more: object = {}) => Object.assign(world.money.get(ref), { status: 'success', ...more });

describe('the sums', () => {
  test('the value check matches the example in the plan', () => {
    const v = valueCheck(numbers, 3214)!;
    assert.deepEqual([v.rate, v.jobs, v.month, v.careful, Math.round(v.months!), Math.round(v.carefulMonths!), v.worthIt], [0.25, 3, 600, 300, 5, 11, true]);
    assert.equal(valueCheck(numbers, 4999)!.worthIt, false, 'over 12 months on the careful version');
    for (const missing of ['enquiries', 'bought', 'worth', 'missed']) assert.equal(valueCheck({ ...numbers, [missing]: undefined }), null, missing);
    assert.equal(valueCheck({ ...numbers, missed: 40 }), null, 'nobody was handled, so nothing can be worked out');
  });
  const deal = (service: string, more: object = {}) => ({ sheet: {}, sale: 1, past: [], followUps: 0, doubts: [], payments: [], service, price: SERVICES[service].price, currency: 'USD', ...more }) as Deal;
  const inNaira = (service: string, rate: number, more: object = {}) => deal(service, { currency: 'NGN', naira: { total: toNaira(SERVICES[service].price, rate), usd: SERVICES[service].price, rate, date: today, on: today }, ...more });
  test('every split adds up to the price, and the audit comes off once', () => {
    const amounts = (d: Deal) => split(d).map((p) => p.amount);
    for (const key of Object.keys(SERVICES)) for (const rate of [1400, 1397.37, 1511.03]) {
      assert.equal(Math.round(amounts(deal(key)).reduce((n, p) => n + p * 100, 0)), Math.round(SERVICES[key].price * 100), key);
      assert.equal(amounts(inNaira(key, rate)).reduce((n, p) => n + p, 0), toNaira(SERVICES[key].price, rate), `${key} at ${rate}`);
    }
    assert.deepEqual(amounts(deal('starter')), [1607, 1607]);
    assert.deepEqual(amounts(deal('accelerator')), [2499.5, 2499.5]);
    assert.deepEqual(amounts(deal('transformation')), [4000, 3000, 3000]);
    assert.deepEqual(amounts(deal('starter', { auditOff: 499 })), [1108, 1607]);
    assert.deepEqual(amounts(deal('session-online', { auditOff: 499 })), [99.99], 'only a build gets the audit back');
    assert.deepEqual(amounts(deal('starter', { price: 3333.33 })), [1666.67, 1666.66]);
  });
  test('naira prices match the invoice file and the made-up example', () => {
    assert.deepEqual([toNaira(3214, 1400), toNaira(3214, 1397.37), toNaira(99.99, 1397.37)], [4499600, 4491147, 139723]);
    assert.deepEqual(split(inNaira('starter', 1397.37)).map((p) => p.amount), [2245574, 2245573]);
    assert.deepEqual(stageValues(inNaira('starter', 1400)), [899920, 1349880, 1349880, 899920]);
    assert.deepEqual(stageValues(inNaira('starter', 1397.37)), [898229, 1347344, 1347344, 898230]);
    assert.deepEqual(stageValues(deal('starter', { auditOff: 499 })), [543, 814.5, 814.5, 543], 'the stages share the price that is left after the audit');
    assert.deepEqual(stageValues(deal('accelerator', { auditOff: 499 })), [900, 1350, 1350, 900]);
    assert.deepEqual(stageValues(inNaira('starter', 1400, { auditOff: 698600 })), [760200, 1140300, 1140300, 760200]);
    assert.deepEqual(split(inNaira('starter', 1400, { price: 4000 })), [], 'a naira price for another dollar price is never used');
  });
  test('the last part bills what is left, so a changed price can’t be billed twice', () => {
    const paid = { sale: 1, part: 0, amount: 1607, currency: 'USD', status: 'paid', paid: {} };
    assert.deepEqual(nextPart(deal('starter')), { what: 'First half of the Never-Closed Front Desk', amount: 1607, part: 0 });
    assert.equal(nextPart(deal('starter', { payments: [paid] }))!.amount, 1607);
    assert.equal(nextPart(deal('starter', { payments: [paid], price: 4000 }))!.amount, 2393);
    assert.deepEqual(nextPart(deal('starter', { payments: [paid], auditOff: 499 })), { what: 'Second half of the Never-Closed Front Desk', amount: 1108, part: 1 });
    assert.equal(nextPart(deal('starter', { payments: [paid, { ...paid, part: undefined, amount: 200 }] }))!.amount, 1607, 'extra work is billed apart');
    assert.equal(nextPart(deal('starter', { payments: [paid, { ...paid, part: 1 }] })), undefined);
    assert.equal(nextPart(deal('starter', { payments: [{ ...paid, status: 'cancelled' }] }))!.part, 0);
    assert.equal(nextPart(deal('care', { payments: [paid] }))!.what, 'Monthly Care, month 2');
  });
  test('prices here and on the Services page agree', () => {
    const price = (p: string) => Number(p.replace(/[$,]/g, ''));
    assert.deepEqual(['starter', 'accelerator', 'transformation'].map((k) => SERVICES[k].price), packages.map((p) => price(p.price)));
    assert.equal(price(startSmall[0].prices[0].price), SERVICES.audit.price);
    assert.deepEqual(['session-online', 'session-person'].map((k) => SERVICES[k].price), startSmall[1].prices.map((p) => price(p.price)));
    assert.deepEqual(['workshop-online', 'workshop-person'].map((k) => SERVICES[k].price), startSmall[2].prices.map((p) => price(p.price)));
  });
});

describe('the switch', () => {
  test('it starts off, and then no sales step works', async () => {
    assert.deepEqual([DEFAULT_SETTINGS.sales, DEFAULT_SETTINGS.pay], [false, false]);
    const a = await amina(); await saveSettings({ sales: false });
    for (const step of ['sheet', 'scoping', 'doubt', 'payNew']) await assert.rejects(a.press(step), /Turn on the sales steps/);
    await assert.rejects(a.press('update', { change: { stage: 'scoping' } }), /Turn on the sales steps/);
    const lead = await a.now(); assert.deepEqual([lead.stage, lead.deal], ['held', undefined]);
  });
  test('the payment page needs a key and its own switch', async () => {
    const a = await agreedDeal();
    process.env.PAYSTACK_SECRET_KEY = '';
    await assert.rejects(act('settings', { pay: true }), /PAYSTACK_SECRET_KEY/);
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'gone');
    process.env.PAYSTACK_SECRET_KEY = 'sk_live_made-up';
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'stopped');
    await payOn();
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'open');
  });
});

describe('Amina: a build, with a partner to convince', () => {
  test('the whole path, from the call to the handover', async () => {
    const a = await amina();
    await a.press('sheet', { sheet: { ...numbers, worth: 280000, words: 'We forget to write a second time.', guess: true } });
    await a.press('deal', { service: 'starter' });
    let lead = await a.press('scoping');
    assert.deepEqual([lead.stage, lead.next!.what, lead.deal!.price], ['scoping', 'Send the proposal you promised', 3214]);
    await assert.rejects(a.press('proposalSent', { holdsUntil: inDays(14) }), /where the client is/);
    await a.press('deal', { currency: 'NGN' });
    await assert.rejects(a.press('proposalSent', { holdsUntil: inDays(14) }), /Work out the naira price/);
    lead = await a.press('naira', { rate: 1, date: today });
    assert.deepEqual([lead.deal!.naira!.total, lead.deal!.naira!.rate], [4499600, 1400], 'the rate never comes from the browser');
    const words = proposalNotes(lead);
    assert.match(words, /Proposal, Never-Closed Front Desk, in naira[\s\S]*about 40 enquiries a month. About 12[\s\S]*₦840,000 a month[\s\S]*careful guess[\s\S]*₦4,499,600[\s\S]*First half of the Never-Closed Front Desk: ₦2,249,800[\s\S]*1\. ₦899,920[\s\S]*about 5 months, or about 11 months/);
    assert.ok(!words.includes('$'), 'a client in Nigeria never sees a dollar price');

    await assert.rejects(a.press('proposalSent'), /really holds until/);
    await assert.rejects(a.press('proposalSent', { holdsUntil: today }), /really holds until/);
    lead = await a.press('proposalSent', { holdsUntil: inDays(14), startOn: inDays(20) });
    assert.deepEqual([lead.stage, lead.next!.what], ['proposal', 'Ask if the proposal opened, and fix the 15-minute walk-through']);

    lead = await a.press('doubt', { key: 'before' });
    assert.deepEqual([lead.stage, lead.deal!.doubts.length], ['deciding', 1]);
    lead = await a.press('agreed');
    assert.deepEqual([lead.stage, lead.next!.what], ['agreed', 'Send the agreement and the first invoice today']);

    // A yes is not a sale, and neither is a signature alone.
    await assert.rejects(a.press('naira'), /stays the same to the end/);
    await assert.rejects(a.press('deal', { currency: 'USD' }), /can’t change/);
    await a.press('payNew', { what: 'First half of AI Growth Starter', amount: 2249800, part: 0 });
    await assert.rejects(a.press('payNew', { what: 'Another name', amount: 2249800, part: 0 }), /already a payment for that part/);
    lead = await a.press('signed');
    assert.deepEqual([lead.stage, lead.deal!.wonAt, lead.next!.what], ['agreed', undefined, 'Check that the first payment has arrived']);
    await assert.rejects(a.press('update', { change: { stage: 'won' } }), /moves to Won by itself/);
    const pay1 = lead.deal!.payments[0].id;
    await assert.rejects(a.press('payByHand', { pay: pay1, amount: 2249799, on: today }), /₦2,249,800 was due/);
    await assert.rejects(a.press('payByHand', { pay: pay1, amount: 2249800, on: inDays(1) }), /not come yet/);
    lead = await a.press('payByHand', { pay: pay1, amount: 2249800, on: today, ref: 'Transfer 1' });
    assert.equal(lead.stage, 'won'); assert.ok(lead.deal!.wonAt);
    assert.match(clientNote(lead), /The Never-Closed Front Desk, ₦4,499,600[\s\S]*About 12 of 40[\s\S]*tried something similar[\s\S]*₦2,249,800, paid/);

    lead = await a.press('payNew', { ...nextPart(lead.deal!)!, due: inDays(20) });
    lead = await a.press('handedOver');
    assert.deepEqual([lead.next!.what, lead.next!.due.slice(0, 10)], ['Second half of the Never-Closed Front Desk: check that it arrived', inDays(20)]);
  });
  test('the five messages follow the plan, and a reply stops them', async () => {
    const a = await amina();
    await a.press('deal', { service: 'starter', currency: 'USD' }); await a.press('proposalSent', { holdsUntil: inDays(14) });
    const due: number[] = [];
    for (let i = 0; i < 5; i++) { const l = await a.now(); due.push((Date.parse(l.next!.due) - Date.parse(l.deal!.sentAt!)) / DAY); await a.press('wrote', { by: 'email', text: `Message ${i}`, followUp: true }); }
    // Never before its day, and at most a weekend and a closed Friday later.
    due.forEach((d, i) => assert.ok(d > PROPOSAL_DAYS[i] - 1 && d < PROPOSAL_DAYS[i] + 4, `${PROPOSAL_DAYS[i]}: ${d}`));
    assert.match((await a.now()).next!.what, /No answer after five messages/);
    assert.equal((await a.now()).followUps, 0, 'the older follow-ups are counted apart');
    const b = await a.press('replied', { text: 'We need a week' });
    assert.deepEqual([b.stage, b.next!.what], ['deciding', 'Read their reply and answer it the same working day']);
  });
  test('any other message to them is not counted as a follow-up', async () => {
    const a = await amina(); await a.press('deal', { service: 'starter', currency: 'USD' }); await a.press('proposalSent', { holdsUntil: inDays(14) });
    await a.press('wrote', { by: 'email', text: 'Here is the file again' });
    assert.equal((await a.now()).deal!.followUps, 0);
  });
});

describe('Daniel, Grace and Tunde', () => {
  test('a small job is won when it is paid, with no agreement', async () => {
    const a = await amina(); await a.press('deal', { service: 'session-online', currency: 'USD' }); await a.press('agreed');
    await a.press('payNew', { what: 'Strategy Session', amount: 99.99, part: 0 });
    const lead = await a.press('payByHand', { pay: (await a.now()).deal!.payments[0].id, amount: 99.99, on: today });
    assert.equal(lead.stage, 'won');
  });
  test('an audit, then a build: two sales on one card, each won by its own money and signature', async () => {
    const a = await amina(); await a.press('deal', { service: 'audit', currency: 'USD' }); await a.press('agreed');
    await a.press('payNew', nextPart((await a.now()).deal!)!);
    let lead = await a.press('payByHand', { pay: (await a.now()).deal!.payments[0].id, amount: 499, on: today });
    assert.equal(lead.stage, 'won');
    await assert.rejects(a.press('deal', { service: 'starter' }), /Start another sale/);
    lead = await a.press('newSale');
    assert.deepEqual([lead.stage, lead.deal!.sale, lead.deal!.service, lead.deal!.wonAt, lead.deal!.payments.length], ['ready', 2, undefined, undefined, 1]);
    await a.press('deal', { service: 'starter' }); lead = await a.press('deal', { auditPaid: true });
    assert.equal(nextPart(lead.deal!)!.amount, 1108);
    await a.press('agreed'); lead = await a.press('signed');
    assert.equal(lead.stage, 'agreed', 'the audit payment doesn’t win the build');
    await a.press('payNew', nextPart(lead.deal!)!);
    lead = await a.press('payByHand', { pay: (await a.now()).deal!.payments[1].id, amount: 1108, on: today });
    assert.deepEqual([lead.stage, monthOf([lead], today.slice(0, 7)).won], ['won', 2]);
  });
  test('Later waits for the day they chose, and Lost and Not a fit rest', async () => {
    const a = await amina();
    await assert.rejects(a.press('later', { on: today }), /after today/); await assert.rejects(a.press('later', { on: 'soon' }), /choose a date/);
    let lead = await a.press('later', { on: inDays(40) });
    lead = await a.press('replied', { text: 'We can talk now' });
    assert.deepEqual([lead.stage, lead.next!.what], ['deciding', 'Read their reply and answer it the same working day']);
    lead = await a.press('later', { on: inDays(40) });
    assert.deepEqual([lead.stage, lead.next!.due.slice(0, 10)], ['later', inDays(40)]);
    assert.equal(morningList([lead]).length, 0, 'not before that day');
    assert.equal(morningList([lead], Date.now() + 40 * DAY)[0].title, 'Due today or late');
    await assert.rejects(a.press('lost', { reason: 'bored' }), /choose one reason/);
    lead = await a.press('lost', { reason: 'other', words: 'My nephew will do it' });
    assert.deepEqual([lead.stage, lead.next, lead.deal!.lost!.reason], ['lost', undefined, 'other']);
    await assert.rejects(a.press('notfit', {}), /fix first/);
    lead = await a.press('notfit', { why: 'No enquiries yet' });
    assert.deepEqual([lead.stage, lead.next], ['notfit', undefined]);
  });
  test('a lower price needs a reason, and a card nobody may contact refuses selling', async () => {
    const a = await amina(); await a.press('deal', { service: 'starter' });
    await assert.rejects(a.press('deal', { price: 2500 }), /what you took out/);
    assert.deepEqual([(await a.press('deal', { price: 2500, why: 'No calendar' })).deal!.leftOut, (await a.now()).deal!.price], ['No calendar', 2500]);
    assert.equal((await a.press('deal', { price: 3214 })).deal!.leftOut, undefined);
    for (const bad of ['-1', 'free', 1e9]) await assert.rejects(a.press('deal', { price: bad }), /check that number/);
    await run.stopAll(a.id, 'asked');
    await assert.rejects(a.press('proposalSent', { holdsUntil: inDays(3) }), /asked you to stop/);
  });
  test('nobody in a sale gets an automatic selling email, or falls back when they book again', async () => {
    const a = await amina({ may: { tips: { at: new Date(Date.now() - 5 * DAY).toISOString(), wording: 'x' } }, tools: { calculator: { startedAt: new Date(Date.now() - 5 * DAY).toISOString(), finishedAt: new Date(Date.now() - 5 * DAY).toISOString() } }, answers: {}, contact: undefined, lastActivityAt: new Date(Date.now() - 5 * DAY).toISOString() });
    const lead = await a.now();
    assert.ok(dueEmail({ ...lead, stage: 'nurturing' }), 'they would get one while nurturing');
    for (const stage of SALES) assert.equal(dueEmail({ ...lead, stage }), null, stage);
    await a.press('deal', { service: 'starter', currency: 'USD' }); await a.press('proposalSent', { holdsUntil: inDays(14) });
    const start = new Date(Date.now() + DAY).toISOString();
    await run.callBooked({ event: 'walk', name: 'Amina', email: 'amina@example.com', start, end: start, answers: {}, bookedAt: new Date().toISOString() });
    assert.equal((await a.now()).stage, 'proposal');
    await run.callCancelled('amina@example.com', 'walk', false);
    assert.equal((await a.now()).stage, 'proposal');
  });
});

describe('the rate', () => {
  const at = async () => pay.officialRate(await getSettings());
  test('a normal move is quiet, and a big one is pointed out', async () => {
    assert.deepEqual(await at(), { value: 1400, date: today });
    world.state.rate = { rate: 1470, date: today }; assert.deepEqual(await at(), { value: 1470, date: today }, 'exactly 5% is fine');
    world.state.rate = { rate: 1617, date: today }; assert.deepEqual(await at(), { value: 1617, date: today, moved: 10 });
    assert.deepEqual(await at(), { value: 1617, date: today }, 'compared with the last one used');
    world.state.rate = { rate: 1400, date: today }; assert.equal((await at())!.moved, -13.4);
  });
  test('over a week old, missing or nonsense is never used', async () => {
    world.state.rate = { rate: 1400, date: inDays(-8) }; assert.equal(await at(), null);
    for (const bad of [{ rate: '1400', date: today }, { rate: 14, date: today }, { rate: 1400 }, null]) { world.clear(); world.state.rate = bad; assert.equal(await at(), null); }
    const a = await amina(); await a.press('deal', { service: 'starter', currency: 'NGN' });
    await assert.rejects(a.press('naira'), /didn’t give a rate/);
  });
  test('if the service is down, the last rate serves for up to a week', async () => {
    world.state.rate = null; await saveSettings({ rate: { value: 1400, date: inDays(-3) } }); assert.deepEqual(await at(), { value: 1400, date: inDays(-3) });
    await saveSettings({ rate: { value: 1400, date: inDays(-9) } }); assert.equal(await at(), null);
  });
  test('a new dollar price needs a new naira price', async () => {
    const a = await amina(); await a.press('deal', { service: 'starter', currency: 'NGN' }); await a.press('naira'); await a.press('deal', { price: 4000 });
    await assert.rejects(a.press('proposalSent', { holdsUntil: inDays(14) }), /Work out the naira price/);
    assert.equal((await a.press('naira')).deal!.naira!.total, 5600000);
  });
});

describe('the payment page', () => {
  test('the amount, Paystack, the check, and Won', async () => {
    const a = await agreedDeal(); await payOn(); await saveSettings({ sending: 'on' }); await a.press('signed');
    assert.deepEqual(await pay.viewPayment(a.id, a.p.key), { state: 'open', test: false, shown: { what: 'First half of AI Growth Starter', amount: 2249800, currency: 'NGN', number: 'SWO-2027-001', due: inDays(3), name: 'Amina' } }, 'and nothing else from the card');
    const ref = await go(a), asked = world.money.get(ref);
    assert.deepEqual([asked.amount, asked.currency, asked.email, asked.callback_url], ['224980000', 'NGN', 'amina@example.com', `https://www.scalewitholaiya.com/pay/${a.id}/${a.p.key}`]);
    assert.deepEqual(Object.keys(asked).sort(), ['amount', 'callback_url', 'currency', 'email', 'reference', 'status'], 'nothing else about her leaves');
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'open', 'coming back without paying changes nothing');
    finish(ref);
    const done = await pay.viewPayment(a.id, a.p.key);
    assert.ok(done.state === 'paid'); assert.deepEqual([done.paid.amount, done.paid.ref], [2249800, ref]);
    assert.equal((await a.now()).stage, 'won');
    assert.equal(world.sent.filter((s) => s.subject === 'Payment received: Amina').length, 1);
    assert.deepEqual(await pay.startPayment(a.id, a.p.key), { again: true }, 'it can’t be paid twice');
    assert.equal(world.sent.filter((s) => !s.to.includes('info@scalewitholaiya.com')).length, 0, 'the website writes to nobody but Ismail');
  });
  test('when nobody can say whether it was paid, there is no second Pay button', async () => {
    const a = await agreedDeal(); await payOn(); const ref = await go(a);
    for (const status of ['pending', 'processing', 'queued', 'ongoing']) { world.money.get(ref).status = status; assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'checking', status); assert.deepEqual(await pay.startPayment(a.id, a.p.key), { again: true }); }
    finish(ref); world.state.paystackDown = true;
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'checking'); assert.deepEqual(await pay.startPayment(a.id, a.p.key), { again: true });
    await assert.rejects(a.press('payCheck'), /clear answer/);
    world.state.paystackDown = false;
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'paid'); assert.equal(world.money.size, 1);
    // A payment that failed can be tried again.
    const b = await a.press('payNew', { what: 'More', amount: 5000 }); const p = b.deal!.payments[1]; const two = await go({ id: a.id, p });
    world.money.get(two).status = 'failed'; assert.equal((await pay.viewPayment(a.id, p.key)).state, 'open');
  });
  test('if the note to Ismail can’t be sent, the client still sees the receipt', async () => {
    const a = await agreedDeal(); await payOn(); await saveSettings({ sending: 'on' }); finish(await go(a)); world.state.refuseEmail = 5;
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'paid'); world.state.refuseEmail = 0;
  });
  test('a stranger gets nothing', async () => {
    const a = await agreedDeal(); await payOn();
    for (const [id, key] of [[a.id, 'f'.repeat(32)], [a.id, ''], ['nobody12', a.p.key], ['../crmSettings', a.p.key], [a.id, a.p.id]]) { assert.deepEqual(await pay.viewPayment(id, key), { state: 'gone' }, `${id} ${key}`); assert.deepEqual(await pay.startPayment(id, key), { again: true }); }
    assert.equal(world.money.size, 0);
  });
  test('money that comes after he cancelled is kept, and waits for him', async () => {
    const a = await agreedDeal(); await payOn(); await a.press('signed'); const ref = await go(a);
    await a.press('payCancel', { pay: a.p.id }); assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'gone');
    finish(ref); await run.dailyRun();
    let lead = await a.now(); assert.deepEqual([lead.stage, lead.deal!.payments[0].status, lead.deal!.payments[0].paid!.check], ['agreed', 'paid', true]);
    lead = await a.press('payFine', { pay: a.p.id }); assert.equal(lead.stage, 'won');
  });
  test('a different amount is never counted, and a second payment is noticed', async () => {
    const a = await agreedDeal(); await payOn(); await saveSettings({ sending: 'on' });
    const one = await go(a), two = await go(a), three = await go(a);
    finish(one, { got: 100 }); await a.press('payCheck');
    assert.equal((await a.now()).deal!.payments[0].status, 'open');
    finish(two); await a.press('payCheck'); finish(three); await run.dailyRun(); await run.dailyRun();
    const lead = await a.now();
    assert.equal(lead.deal!.payments[0].paid!.ref, two);
    assert.equal(world.sent.filter((s) => s.subject === 'Please check a payment from Amina').length, 2);
    assert.equal(lead.history.filter((h) => h.text.startsWith('Paid twice')).length, 1);
  });
  test('someone who pays and closes the page is still found, even weeks later', async () => {
    const a = await agreedDeal(); await payOn(); await a.press('signed'); const ref = await go(a);
    await changeLead(a.id, (l) => { l.deal!.payments[0].tries[0].at = new Date(Date.now() - 20 * DAY).toISOString(); });
    finish(ref); await run.dailyRun(); assert.equal((await a.now()).stage, 'agreed', 'the daily check stops after two weeks');
    await a.press('payCheck'); assert.equal((await a.now()).stage, 'won');
    const b = await a.press('payNew', { ...nextPart((await a.now()).deal!)! }); finish(await go({ id: a.id, p: b.deal!.payments[1] })); await run.dailyRun();
    assert.equal((await a.now()).deal!.payments[1].status, 'paid');
  });
  test('a test payment works and never counts as money', async () => {
    process.env.PAYSTACK_SECRET_KEY = 'sk_test_made-up';
    const a = await agreedDeal(); await payOn(); await a.press('signed'); finish(await go(a));
    assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'paid');
    let lead = await a.now(); assert.deepEqual([lead.stage, lead.deal!.payments[0].paid!.test], ['agreed', true]);
    assert.equal(nextPart(lead.deal!)!.part, 0, 'the real one is still to come');
    lead = await a.press('payCancel', { pay: a.p.id }); assert.equal(lead.deal!.payments[0].status, 'cancelled');
    await assert.rejects(a.press('payCancel', { pay: a.p.id }), /can be cancelled/);
  });
  test('dollars go straight through, with a clear word if they aren’t switched on', async () => {
    const a = await amina(); await a.press('deal', { service: 'accelerator', currency: 'USD' }); await a.press('agreed');
    const p = (await a.press('payNew', nextPart((await a.now()).deal!)!)).deal!.payments[0]; await payOn();
    const asked = world.money.get(await go({ id: a.id, p })); assert.deepEqual([asked.amount, asked.currency], ['249950', 'USD']);
    world.state.noDollars = true;
    assert.match((await pay.startPayment(a.id, p.key) as any).problem, /aren’t switched on yet/);
  });
  test('pausing the page stops new payments, but one already made still counts', async () => {
    const a = await agreedDeal(); await payOn(); const ref = await go(a);
    await act('settings', { pay: false }); assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'stopped');
    finish(ref); assert.equal((await pay.viewPayment(a.id, a.p.key)).state, 'paid');
  });
  test('two cards join without losing a payment link', async () => {
    const a = await agreedDeal(); const b = await act('add', { pathway: 'dental', name: 'Amina B', phone: '08012345678' }) as Lead;
    await assert.rejects(act('join', { id: b.id, other: a.id }), /has payments on it/);
    await act('join', { id: a.id, other: b.id }); assert.equal((await a.now()).deal!.payments.length, 1);
  });
});

describe('the monthly count', () => {
  test('counts calls, proposals, sales, doubts and reasons in the month they happened', async () => {
    const at = (d: string) => `${d}T12:00:00.000Z`;
    const base = { history: [{ at: at('2027-01-05'), kind: 'call' as const, text: 'The Growth Call took place' }] };
    const deal = (more: object) => ({ sheet: {}, sale: 1, past: [], followUps: 0, doubts: [], payments: [], ...more });
    const m = monthOf([
      { ...base, deal: deal({ sentAt: at('2027-01-07'), wonAt: at('2027-02-02'), doubts: [{ key: 'price', at: at('2027-01-08') }, { key: 'partner', at: at('2027-01-08') }] }) },
      { ...base, deal: deal({ sentAt: '2027-01-31T23:30:00.000Z', lost: { reason: 'price', at: at('2027-01-20') }, doubts: [{ key: 'price', at: at('2027-01-09') }] }) },
      { history: [] },
    ], '2027-01');
    assert.deepEqual([m.held, m.proposals, m.won, m.lost, m.doubts[0], m.reasons], [2, 1, 0, 1, ['It’s too expensive', 2], [['Price', 1]]], 'half past midnight in Lagos is already February');
  });
});

describe('the words', () => {
  test('eight doubts, seven reasons, and no blanks or dashes left in any message', () => {
    assert.deepEqual([EIGHT.length, Object.keys(LOST).length, new Set(EIGHT.map((d) => d.key)).size], [8, 7, 8]);
    for (const w of [{ first: 'Amina' }, { first: '' }, { first: 'Amina', start: '1 February 2027', holds: '27 January 2027', doubt: 'the price', price: '$3,214', amount: '$1,607', link: 'https://x', due: '1 March 2027' }])
      for (const m of [...proposalFollowUps(w), ...Object.values(saleMessages(w))]) assert.ok(!/[—–]|undefined|null|\*\*/.test(m.email + m.whatsapp + m.subject + m.name), m.name);
    for (const d of EIGHT) assert.ok(!/[—–]|undefined/.test(JSON.stringify(d)), d.key);
  });
  test('the made-up sales on the practice page stand where they should', () => {
    const stage = Object.fromEntries(practiceLeads().map((l) => [l.name, l.stage]));
    assert.deepEqual([stage.Ade, stage.Fatima, stage.Zara, stage.Peter, stage.Halima], ['proposal', 'deciding', 'won', 'lost', 'later']);
  });
});
