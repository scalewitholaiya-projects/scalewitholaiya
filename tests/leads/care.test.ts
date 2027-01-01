// Monthly Care, the Monthly Check-Up, the first package without its assistant, and the three-part payment. Every person, bank and number here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { CARE, SCOPE, STAGES_OF, TESTS, careRange, type Block } from '../../src/content/papers.ts';
import { CHECKLIST, CLOSING, KINDS, LIMITS } from '../../src/content/care.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { carePlans } from '../../src/content/pricing.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { caresOf, careLooks, carePerMonth, checkDue, endChoices, healthOf, messagesOf, monthName, monthNow, monthOf, priceFrom, reportBlocks, reportDue, reportMissing, stateOf, usedIn } from '../../src/lib/leads/care-plan.ts';
import { stopCare, viewInvoice } from '../../src/lib/leads/billing.ts';
import { stageValues } from '../../src/lib/leads/deal.ts';
import { careFrom, lineUp, plusMonths } from '../../src/lib/leads/invoice.ts';
import { draw } from '../../src/lib/leads/papers.ts';
import { practiceCare } from '../../src/lib/leads/practice-care.ts';
import { PRACTICE_BILLING, takeFrom } from '../../src/lib/leads/practice-invoices.ts';
import { dailyRun } from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { changeLead, getBilling, getLead, saveBilling, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, Payment } from '../../src/lib/leads/types.ts';
import { looksOf, onCare, projectsOf } from '../../src/lib/leads/work-plan.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY), at = (d: string) => Date.parse(`${d}T09:00:00Z`);
const minus = (d: string, n: number) => lagosDay(at(d) - n * DAY);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on' });
  await act('bank', { currency: 'NGN', bank: 'Made-up Bank', name: 'Scale with Olaiya Limited', number: '0123456789', again: '0123456789' });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true }); await saveBilling({ since: new Date(Date.now() - 90 * DAY).toISOString() });
  world.sent.length = 0;
});
const toClients = () => world.sent.filter((m) => !m.to.includes('info@scalewitholaiya.com'));

async function client(name = 'Ola', service = 'starter', currency = 'USD', more: object = {}) {
  const { id } = await act('add', { pathway: 'dental', name, email: `${name.toLowerCase()}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead; said?: string }; return { lead: got.lead ?? got, said: got.said }; };
  const now = async () => (await getLead(id))!, bills = async () => (await now()).deal!.payments as (Payment & { bill: NonNullable<Payment['bill']> })[];
  const pay = async (on = today) => { const p = (await bills()).find((x) => x.status === 'open')!; await press('payByHand', { pay: p.id, amount: p.amount, on, ref: 'made up' }); };
  await press('deal', { service, currency, ...more });
  if (currency === 'NGN') await press('naira');
  return { id, press, now, bills, pay };
}
/** Someone on Monthly Care, whose first month began some days ago. */
async function cared(into = 3, paid = true, more: object = {}, currency = 'USD') {
  const c = await client('Ola', 'care', currency, { startOn: inDays(-into), ...more });
  await c.press('paperPlan', { plan: { care: 'light' } });
  await c.press('proposalSent', { holdsUntil: inDays(14) }); await c.press('agreed'); await c.press('paperSent'); await c.press('signed');
  if (paid) await c.pay(into > 0 ? inDays(-into) : today);
  world.sent.length = 0;
  const care = async () => caresOf(await c.now())[0];
  return { ...c, care };
}

describe('an unpaid month', () => {
  test('holds back every invoice after it, however long it takes', async () => {
    const c = await cared(3, false), start = inDays(-3);
    for (const n of [1, 2, 3]) await dailyRun(at(plusMonths(start, n)));
    assert.equal((await c.bills()).length, 1);
    assert.match(lineUp(await c.now(), await getBilling())[0].when, /once the month before is paid/);
  });
  test('the next one goes once it is paid', async () => {
    const c = await cared(26, false);
    assert.equal((await c.bills()).length, 1);
    await c.pay(); await dailyRun();
    assert.deepEqual((await c.bills()).map((p) => [p.part, p.status, p.from]), [[0, 'paid', inDays(-26)], [1, 'open', plusMonths(inDays(-26), 1)]]);
  });
  test('care is paused the day after the month begins, and not on the day itself', async () => {
    const same = await cared(0, false); assert.equal(stateOf(await same.care(), today), 'on');
    assert.equal(stateOf(await same.care(), inDays(1)), 'paused');
    await same.pay(); assert.equal(stateOf(await same.care(), inDays(1)), 'on');
  });
  test('the month can start again on a new day, with a new invoice', async () => {
    const c = await cared(5, false);
    await assert.rejects(c.press('careRestart', { from: inDays(-1) }), /today on/);
    await c.press('careRestart', { from: inDays(4) });
    const bills = await c.bills();
    assert.deepEqual(bills.map((p) => [p.part, p.status, p.from]), [[0, 'cancelled', inDays(-5)], [0, 'open', inDays(4)]]);
    assert.deepEqual(toClients().map((m) => /cancelled/.test(m.subject)), [true, false]);
    const care = await c.care(); assert.equal(careFrom(care.sale, 1), plusMonths(inDays(4), 1));
    await assert.rejects(c.press('careRestart', { from: inDays(5) }), /paused/);
  });
});

describe('ending care', () => {
  test('at the end of a month they paid for, nothing is cancelled and nothing more goes', async () => {
    const c = await cared(10), last = minus(plusMonths(inDays(-10), 1), 1);
    await c.press('careStop', { last, why: 'price', words: 'Too much for now' });
    assert.equal(stateOf(await c.care(), today), 'ending');
    for (const n of [1, 2]) await dailyRun(at(plusMonths(inDays(-10), n)));
    assert.equal((await c.bills()).length, 1); assert.equal(lineUp(await c.now(), await getBilling()).length, 0);
    assert.equal(toClients().length, 0);
  });
  test('an invoice for a month after the last day is cancelled, and they are told', async () => {
    const c = await cared(26); await dailyRun(); assert.equal((await c.bills()).length, 2); world.sent.length = 0;
    const { said } = await c.press('careStop', { last: minus(plusMonths(inDays(-26), 1), 1) });
    assert.match(said!, /has been told/); assert.equal((await c.bills())[1].status, 'cancelled'); assert.equal(toClients().length, 1); assert.match(toClients()[0].subject, /is cancelled/);
    await dailyRun(at(plusMonths(inDays(-26), 1))); assert.equal((await c.bills()).length, 2);
  });
  test('staying after all lets the next invoice go again', async () => {
    const c = await cared(26); await dailyRun();
    await c.press('careStop', { last: minus(plusMonths(inDays(-26), 1), 1) }); await c.press('careStay');
    assert.deepEqual((await c.bills()).map((p) => [p.part, p.status]), [[0, 'paid'], [1, 'cancelled'], [1, 'open']]);
  });
  test('a month paid ahead can be used, or sent back', async () => {
    const c = await cared(26); await dailyRun(); await c.pay();
    const names = endChoices(await c.care()).map((x) => [x.last, x.back.length]), end = minus(plusMonths(inDays(-26), 1), 1), later = minus(plusMonths(inDays(-26), 2), 1);
    assert.deepEqual(names, [[end, 1], [later, 0]]);
    await c.press('careStop', { last: end });
    const care = await c.care(); assert.equal(care.care.back![0].amount, 100); assert.ok(careLooks(care).some((l) => /Send back \$100/.test(l.text)));
    await c.press('careBack', { pay: care.care.back![0].pay, on: today });
    await assert.rejects(c.press('careStay'), /money back/);
  });
  test('an unpaid month can end where the paid one ended, and they owe nothing', async () => {
    const c = await cared(26); await dailyRun();
    const next = plusMonths(inDays(-26), 1), late = at(lagosDay(at(next) + 3 * DAY)), care = await c.care(), choice = endChoices(care, late)[0];
    assert.equal(stateOf(care, lagosDay(late)), 'paused'); assert.equal(choice.last, minus(next, 1)); assert.equal(choice.cancels.length, 1);
  });
  test('only a day from the list counts, and before the first month they owe nothing', async () => {
    const c = await cared(-5, false);
    await assert.rejects(c.press('careStop', { last: inDays(9) }), /from the list/);
    await c.press('careStop', { last: inDays(4) });
    assert.equal((await c.bills())[0].status, 'cancelled');
  });
  test('it closes only when the last day has passed and the whole list is done', async () => {
    const c = await cared(40), first = minus(plusMonths(inDays(-40), 1), 1);
    // The second month was never paid, so their care ended with the first one.
    await c.press('careStop', { last: first }); assert.equal(stateOf(await c.care(), today), 'closing');
    await assert.rejects(c.press('careClose'), /Still to do/);
    for (const [key] of CLOSING) await c.press('careClose', { key, on: today });
    await c.press('careClose'); assert.equal(stateOf(await c.care(), today), 'ended'); assert.equal(onCare(await c.now()), false);
    await assert.rejects(c.press('careLog', { kind: 'check' }), /closed/);
  });
});

describe('a client who stops by themselves', () => {
  const page = async (c: Awaited<ReturnType<typeof cared>>, i = -1) => { const p = (await c.bills()).at(i)!, view = await viewInvoice(c.id, p.key) as Extract<Awaited<ReturnType<typeof viewInvoice>>, { doc: unknown }>; return { p, view, care: view.care! }; };
  test('every invoice names the month after it, at least 30 days ahead, and shows the way out', async () => {
    const c = await cared(25); await dailyRun(); // The second month begins within a week, so its invoice goes.
    const { p, care } = await page(c), first = inDays(-25), two = plusMonths(first, 1), three = plusMonths(first, 2);
    assert.equal(p.from, two); assert.deepEqual(p.next, { from: three, amount: 100 }); assert.ok((at(three) - at(today)) / DAY >= 30);
    const mail = toClients().find((m) => m.subject.includes(p.bill.no))!;
    assert.match(mail.text, /The month after it begins on .+, at \$100\./); assert.match(mail.text, /stop on any day before a new month begins, with no fee/); assert.match(mail.text, new RegExp(`Stop Monthly Care: https://\\S+/invoice/${c.id}/${p.key}#care`)); assert.match(mail.html, />Stop Monthly Care<\/a>/);
    assert.equal(care.next!.from, three); assert.equal(care.ends.length, 1); assert.equal(care.ends[0].last, minus(two, 1));
  });
  test('one press ends it after the month they paid for, cancels the open invoice, and both sides have it in writing', async () => {
    const c = await cared(25); await dailyRun(); world.sent.length = 0; const { p, care } = await page(c), last = care.ends[0].last;
    await stopCare({ card: c.id, key: p.key, last }); const after = await c.care();
    assert.equal(after.care.stop!.last, last); assert.equal(after.care.stop!.them, true); assert.equal(after.care.closing.told, today); assert.equal((await c.bills()).at(-1)!.status, 'cancelled');
    assert.equal(toClients().length, 1); assert.match(toClients()[0].text, /no invoice comes after that/); assert.match(toClients()[0].text, new RegExp(`Cancelled invoice: ${p.bill.no}`));
    const him = world.sent.filter((m) => m.to.includes('info@scalewitholaiya.com')); assert.match(him.at(-1)!.subject, /They stopped Monthly Care/);
    await stopCare({ card: c.id, key: p.key, last }); assert.equal(toClients().length, 1, 'a second press changes nothing');
    const again = await page(c); assert.equal(again.view.state, 'cancelled'); assert.equal(again.care.stop!.last, last); assert.equal(again.care.ends.length, 0);
    await dailyRun(); assert.equal((await c.bills()).filter((b) => b.status === 'open').length, 0);
  });
  test('before the first month they owe nothing, and money already paid goes back', async () => {
    const c = await cared(-5), { p, care } = await page(c); assert.equal(care.ends.length, 1); assert.match(care.ends[0].words, /We send back the \$100/);
    await stopCare({ card: c.id, key: p.key, last: care.ends[0].last }); assert.equal((await c.care()).care.back![0].amount, 100); assert.match(toClients()[0].text, /We send back: \$100/); assert.equal((await page(c)).care.stop!.back, '$100');
  });
  test('an unpaid month is never part of it', async () => {
    const c = await cared(3, false), one = await page(c); assert.equal(one.care.ends.length, 1); assert.match(one.care.ends[0].words, /isn’t paid, so you owe nothing/);
  });
  test('a next month that is already paid gives them the choice', async () => {
    const d = await cared(25); await dailyRun(); await d.pay(); const two = await page(d); assert.equal(two.care.ends.length, 2); assert.match(two.care.ends[0].words, /We send back/);
  });
  test('only the page of a real invoice for care can do it', async () => {
    const c = await cared(3), { p, care } = await page(c);
    await assert.rejects(stopCare({ card: c.id, key: 'a'.repeat(32), last: care.ends[0].last }), /no Monthly Care to stop/); await assert.rejects(stopCare({ card: c.id, key: 'x', last: '' }), /isn’t open/); await assert.rejects(stopCare({ card: c.id, key: p.key, last: inDays(400) }), /has changed/);
    assert.equal((await c.care()).care.stop, undefined);
    const build = await client('Bola'); await build.press('proposalSent', { holdsUntil: inDays(14) }); await build.press('agreed'); await build.press('paperSent'); await build.press('signed'); const key = (await build.bills())[0]?.key; if (key) { assert.equal((await viewInvoice(build.id, key) as { care?: unknown }).care, undefined); await assert.rejects(stopCare({ card: build.id, key, last: today }), /no Monthly Care/); }
  });
  test('the papers say how long it lasts and how to stop, in the lawyer’s words', async () => {
    const c = await client('Ola', 'care', 'USD', { startOn: inDays(10) }); await c.press('paperPlan', { plan: { care: 'light' } });
    const got = JSON.stringify(draw(await c.now())); assert.match(got, /On any day before the new month begins/); assert.match(got, /One month at a time/); assert.doesNotMatch(got, /billing date/);
  });
});

describe('a new price', () => {
  test('starts only with a month at least 30 days after they were told', async () => {
    const c = await cared(3), start = inDays(-3);
    await c.press('carePrice', { amount: 150, told: today });
    const care = await c.care(), m = priceFrom({ ...care, care: { ...care.care, prices: [] } }, today)!;
    assert.equal(m.k, 2); assert.equal(care.care.prices[0].k, 2);
    await dailyRun(at(minus(plusMonths(start, 1), 7))); await c.pay(); await dailyRun(at(minus(plusMonths(start, 2), 7)));
    assert.deepEqual((await c.bills()).map((p) => p.amount), [100, 100, 150]);
    await assert.rejects(c.press('carePrice', { undo: true }), /billed already/);
  });
  test('can be taken back before it begins', async () => {
    const c = await cared(3); await c.press('carePrice', { amount: 150, told: today }); await assert.rejects(c.press('carePrice', { amount: 160, told: today }), /waiting to begin/);
    await c.press('carePrice', { undo: true }); assert.equal((await c.care()).care.prices.length, 0);
  });
});

describe('the record', () => {
  test('counts what a month has used, and never keeps a password', async () => {
    const c = await cared(10);
    await c.press('careLog', { kind: 'check', on: inDays(-4) }); await c.press('careLog', { kind: 'answers', what: 'New prices', n: 2, on: inDays(-3) }); await c.press('careLog', { kind: 'help', what: 'Showed them the list', n: 40, on: inDays(-2) });
    const care = await c.care(), used = Object.fromEntries(usedIn(care, monthOf(care, 0)!).map((u) => [u.kind, [u.used, u.most]]));
    assert.deepEqual(used, { answers: [2, 3], help: [40, 30] });
    assert.ok(careLooks(care).some((l) => /40 of 30 minutes/.test(l.text)));
    await assert.rejects(c.press('careLog', { kind: 'help', what: 'Their password is hunter2', n: 5 }), /never write one/);
    await assert.rejects(c.press('careLog', { kind: 'answers', what: 'New prices' }), /how many answers/);
    await assert.rejects(c.press('careLog', { kind: 'check', ok: false }), /what you found/);
  });
  test('the promise to start a fix follows the plan', async () => {
    const c = await cared(20); await c.press('careLog', { kind: 'fix', what: 'The form', on: inDays(-7) });
    assert.ok(careLooks(await c.care()).some((l) => l.now && /within 2 working days/.test(l.text)));
    const row = (await c.care()).care.log[0].id; await c.press('careLog', { row, fixed: today });
    assert.equal(careLooks(await c.care()).some((l) => /A fix/.test(l.text)), false);
  });
  test('one red or two ambers means a call', async () => {
    const c = await cared(10); await c.press('careLog', { kind: 'check', on: inDays(-2) });
    assert.equal(healthOf(await c.care(), today).is, 'green');
    await c.press('careSign', { key: 'wait', is: 'amber' }); assert.equal(healthOf(await c.care(), today).is, 'amber');
    await c.press('careSign', { key: 'talk', is: 'amber' }); assert.equal(healthOf(await c.care(), today).is, 'red');
    await assert.rejects(c.press('careSign', { key: 'pays', is: 'green' }), /by itself/);
  });
  test('Light Care has one check a month, and the others one a week', async () => {
    const c = await cared(10); assert.equal(checkDue(await c.care(), today), inDays(-4));
    await c.press('careLog', { kind: 'check', on: today }); assert.equal(checkDue(await c.care(), today), plusMonths(inDays(-10), 1));
    await c.press('takeBack').catch(() => null);
    const care = await c.care(), weekly = { ...care, limit: LIMITS.essential }; assert.equal(checkDue(weekly, today), inDays(7));
  });
  test('a month’s note is due once it ends, and only if they paid for it', async () => {
    const c = await cared(35); const care = await c.care(), m = reportDue(care, today)!;
    assert.equal(m.k, 0); assert.deepEqual(reportMissing(care, m), ['how many enquiries came in', 'how many still wait']);
    await assert.rejects(c.press('careMonth', { k: 1, sent: today }), /haven’t paid/);
    await c.press('careMonth', { k: 0, set: { came: 20, waiting: 1 } }); const words = messagesOf(await c.care()).month.email;
    assert.match(words, /You had 20 new enquiries, and 1 is still waiting/); assert.match(words, /Say why there was no check/); assert.doesNotMatch(words, /\bIn \d/);
    await c.press('careMonth', { k: 0, sent: today }); assert.equal(reportDue(await c.care(), today), undefined);
  });
  test('the morning email names it once, and a bare invoice reminder still stands', async () => {
    const c = await cared(5, false); await dailyRun();
    const morning = world.sent.find((m) => /^Your (leads for|Friday numbers)/.test(m.subject))!;
    assert.match(morning.text, /Monthly Care to look at/); assert.match(morning.text, /Pause the work/); assert.ok(c);
  });
  test('a card with care on it is never deleted or joined away', async () => {
    const c = await cared(5); await c.press('careLog', { kind: 'check' }); await assert.rejects(c.press('remove'), /invoices|agreed/);
  });
});

describe('the practice clients', () => {
  const blank = (name: string, business: string) => ({ id: name, name, email: 'made-up@example.com', business: { name: business }, pathway: 'dental', answers: {}, tools: {}, source: { first: 'x', latest: 'x' }, may: {}, stage: 'ready', stageAt: '', readiness: {}, checks: {}, sent: {}, followUps: 0, lastActivityAt: '', createdAt: '', updatedAt: '', history: [] }) as unknown as Lead;
  for (const shift of [0, 1, 9, 31, 60, 150, 243]) test(`show the same five moments ${shift} days from now`, () => {
    const now = Date.now() + shift * DAY, list = practiceCare(blank, PRACTICE_BILLING(now), takeFrom({}), now).flatMap(caresOf), day = lagosDay(now);
    assert.deepEqual(list.map((c) => stateOf(c, day)), ['on', 'on', 'paused', 'ending', 'closing']);
    assert.ok(list.every((c) => careLooks(c, now).length));
    assert.deepEqual(carePerMonth(list, day), [{ cur: 'USD', sum: 1000 }]);
    const grace = list[0], due = reportDue(grace, day)!, blocks = reportBlocks(grace, due), words = JSON.stringify(blocks);
    assert.equal(due.k, monthNow(grace, day) - 1); assert.deepEqual(reportMissing(grace, due), []); assert.match(words, /Holidays didn’t reach the booking page. Fixed on/); assert.doesNotMatch(words, /undefined|NaN/); assert.ok(monthName(due));
    // While care runs, their project no longer asks him to remove his access.
    assert.equal(projectsOf(list[0].lead).flatMap((p) => looksOf(p, now)).some((l) => /Remove your access/.test(l.text)), false);
  });
});

describe('the Monthly Check-Up', () => {
  test('its limits, its papers and the website say the same', () => {
    assert.equal(careRange('light'), '$100'); assert.equal(SERVICES.care.price, 100); assert.equal(carePlans[0].name, 'The Monthly Check-Up'); assert.equal(carePlans[0].price, '$100');
    const words = CARE.light.rows.flat().join(' '); assert.match(words, new RegExp(`Up to ${LIMITS.light.answers} answers`)); assert.match(words, new RegExp(`${LIMITS.light.help} minutes`)); assert.match(words, new RegExp(`within ${LIMITS.light.fixDays} working days`));
    for (const [key, limit] of Object.entries(LIMITS)) assert.ok(CARE[key], `${key} ${limit.every}`);
    assert.ok(CHECKLIST.length === 7);
    // The clients’ customers’ details stay with the clients: no real chats, and no records to tidy.
    assert.doesNotMatch(JSON.stringify([CHECKLIST, KINDS, CARE, carePlans]), /real (assistant )?chats|tidied|tidy-up|records kept/i); assert.match(CHECKLIST[1], /made-up patient/);
    assert.ok(CARE.growth.rows.some(([a]) => carePlans.find((p) => p.name === 'The Check-Up and Polish')!.includes[2].endsWith(`: ${a[0].toLowerCase()}${a.slice(1)}`))); assert.equal(LIMITS.growth.tidy, 1); assert.equal(KINDS.tidy, 'Enquiries counted');
  });
  test('its price is exactly $100, and it is only for the first package', async () => {
    const c = await client('Bola', 'accelerator'); await assert.rejects(c.press('paperPlan', { plan: { care: 'light', carePrice: 150 } }), /The Monthly Check-Up is \$100 a month/);
    await c.press('paperPlan', { plan: { care: 'light', carePrice: 100 } }); assert.ok(draw(await c.now()).missing.some((m) => /only for the Never-Closed Front Desk/.test(m)));
    const s = await client('Bisi', 'starter'); await s.press('paperPlan', { plan: { care: 'light', carePrice: 100 } }); assert.equal(draw(await s.now()).missing.some((m) => /only for the Never-Closed Front Desk/.test(m)), false);
  });
  test('a quotation for a bigger plan can’t go at the smallest price', async () => {
    const c = await client('Tola', 'care'); await c.press('paperPlan', { plan: { care: 'essential' } });
    assert.ok(draw(await c.now()).missing.some((m) => /The Weekly Check-Up is between \$300 and \$500/.test(m)));
  });
});

const wordsOf = (b: Block[]) => JSON.stringify(b);
describe('the first package without its assistant', () => {
  test('its papers never promise one', async () => {
    const c = await client('Dayo', 'smaller', 'USD', { startOn: inDays(20) }), made = draw(await c.now()).made, proposal = wordsOf(made[0].blocks), agreement = wordsOf(made[1].blocks);
    assert.doesNotMatch(proposal, /your assistant|the assistant answers|AI assistant may answer/i); assert.match(proposal, /It has no AI assistant/); assert.match(agreement, /has no AI assistant. If we agree in writing to add one later/);
    assert.doesNotMatch(agreement, /AI assistant may answer them|AI service that writes replies/);
    assert.equal(TESTS.smaller.length, 7); assert.match(proposal, /all 7 of these/); assert.equal(SCOPE.smaller.some(([a]) => /assistant/i.test(a)), false);
  });
  test('its stages add up to the price', async () => {
    const c = await client('Dayo', 'smaller'); assert.deepEqual(stageValues((await c.now()).deal!), [612.5, 857.5, 490, 490]);
    for (const s of Object.values(STAGES_OF)) assert.equal(s.reduce((n, x) => n + x[3], 0), 100);
  });
  test('its project has no answers to approve and no AI account', async () => {
    const c = await client('Dayo', 'smaller'); await c.press('proposalSent', { holdsUntil: inDays(9) }); await c.press('agreed'); await c.press('paperSent'); await c.press('signed'); await c.press('workStart');
    const work = (await c.now()).deal!.work!; assert.equal(work.answers.length, 0); assert.equal(work.access.some((a) => /Claude/.test(a.account)), false); assert.equal(work.tests.length, 7);
  });
});

describe('paying in three parts', () => {
  let n = 0;
  const three = async (currency = 'USD') => { const c = await client(`Efe${n++}`, 'starter', currency); await c.press('deal', { three: true }); return c; };
  test('comes to exactly the same total', async () => {
    const c = await three(), l = lineUp(await c.now(), await getBilling()); assert.deepEqual(l.map((x) => x.amount), [1285.6, 964.2, 964.2]);
    const g = await three('NGN'), m = lineUp(await g.now(), await getBilling()); assert.equal(m.reduce((s, x) => s + x.amount, 0), 3214 * 1400);
  });
  test('the papers say so, and say that nothing is added', async () => {
    const c = await three(), [p, a] = draw(await c.now()).made.map((x) => wordsOf(x.blocks));
    for (const w of [p, a]) { assert.match(w, /\$1,285\.60/); assert.match(w, /We add nothing for paying in parts/); }
    assert.match(p, /When stage 2 is finished and we’ve told you in writing/);
    const two = await client('Uche', 'starter'); assert.doesNotMatch(wordsOf(draw(await two.now()).made[0].blocks), /paying in parts/);
  });
  test('the second part waits for stage 2, and the last for the tests', async () => {
    const c = await three(); await c.press('proposalSent', { holdsUntil: inDays(9) }); await c.press('agreed'); await c.press('paperSent'); await c.press('signed'); await c.pay(); await c.press('workStart');
    await assert.rejects(c.press('reached', { part: 1 }), /Stage 2 isn’t finished/); await assert.rejects(c.press('reached', { part: 2 }), /tests in their project/);
    await c.press('workDate', { step: 'two', done: today, told: today });
    assert.ok(projectsOf(await c.now()).flatMap((p) => looksOf(p)).some((l) => /second invoice/.test(l.text)));
    await c.press('reached', { part: 1 }); assert.deepEqual((await c.bills()).map((p) => p.amount), [1285.6, 964.2]);
    await assert.rejects(c.press('workDate', { step: 'two', told: '' }), /second payment followed/);
    // The tests can still change after stage 2 is paid.
    const t = (await c.now()).deal!.work!.tests[0].id; await c.press('workRow', { list: 'tests', row: t, set: { result: 'pass' } }); await c.press('workRow', { list: 'tests', row: t, set: { result: 'fail' } });
    await c.press('workTests', { who: 'them', on: today }).catch(() => null);
    for (const x of (await c.now()).deal!.work!.tests) await c.press('workRow', { list: 'tests', row: x.id, set: { result: 'pass' } });
    await c.press('reached', { part: 2 }); assert.deepEqual((await c.bills()).map((p) => p.amount), [1285.6, 964.2, 964.2]);
  });
  test('no part can be changed to another sum, before or after it goes', async () => {
    const c = await three(), line = (each: number) => ({ lines: [{ what: 'First part, in other words', each, many: 1 }] });
    await assert.rejects(c.press('invEdit', { part: 0, ...line(1300) }), /stays \$1,285\.60\. The parts must add up/); await assert.rejects(c.press('invEdit', { part: 2, ...line(900) }), /stays \$964\.20/); await assert.rejects(c.press('invEdit', { part: 0, less: 100 }), /must add up/);
    await c.press('invEdit', { part: 0, ...line(1285.6), due: inDays(5) });
    await c.press('proposalSent', { holdsUntil: inDays(9) }); await c.press('agreed'); await c.press('paperSent'); await c.press('signed'); const p = (await c.bills())[0]; assert.equal(p.amount, 1285.6);
    await assert.rejects(c.press('invFix', { pay: p.id, ...line(1400), due: inDays(5) }), /must add up/); await c.press('invFix', { pay: p.id, ...line(1285.6), due: inDays(6) }); assert.equal((await c.bills()).filter((x) => x.status === 'open')[0].amount, 1285.6);
  });
  test('an audit still comes off the first part', async () => {
    const c = await three(); await c.press('deal', { auditPaid: true }); assert.deepEqual(lineUp(await c.now(), await getBilling()).map((x) => x.amount), [786.6, 964.2, 964.2]);
  });
  test('is only for the first package with its assistant, and stays put once an invoice has gone', async () => {
    const c = await client('Ife', 'accelerator'); await assert.rejects(c.press('deal', { three: true }), /only for the first package/);
    const s = await three(); await s.press('proposalSent', { holdsUntil: inDays(9) }); await s.press('agreed'); await s.press('paperSent'); await s.press('signed');
    await assert.rejects(s.press('deal', { three: false }), /stay as they are|gone out/);
    const o = await three(); await o.press('deal', { service: 'accelerator' }); assert.equal((await o.now()).deal!.three, undefined);
  });
});
