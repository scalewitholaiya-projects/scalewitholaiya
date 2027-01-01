// Invoices and receipts: their numbers, their order, and everything that must never happen. Every person, bank and number here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { act } from '../../src/lib/leads/admin.ts';
import { sendDue, routingOk, viewInvoice } from '../../src/lib/leads/billing.ts';
import { issue, lineUp, plusMonths, preview, problem, totals } from '../../src/lib/leads/invoice.ts';
import { dailyRun, stopAll } from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { changeLead, getBilling, getLead, getNumbers, saveBilling, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, Payment } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), year = today.slice(0, 4);
const inDays = (n: number) => lagosDay(Date.now() + n * DAY);
const NGN = { bank: 'Made-up Bank', name: 'Scale with Olaiya Limited', number: '0123456789', again: '0123456789' };
const USD = { bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' };
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on' });
  await act('bank', { currency: 'NGN', ...NGN }); await act('bank', { currency: 'USD', ...USD });
  await act('billing', { on: true });
  world.sent.length = 0;
});
/** Emails to clients, leaving out the notes to Ismail. */
const toClients = () => world.sent.filter((m) => !m.to.includes('info@scalewitholaiya.com'));
const notes = () => world.sent.filter((m) => m.to.includes('info@scalewitholaiya.com'));

async function client(name = 'Amina', service = 'starter', currency = 'NGN', more: object = {}) {
  const lead = await act('add', { pathway: 'dental', name, email: `${name.toLowerCase()}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  const id = lead.id;
  await changeLead(id, (l) => { l.stage = 'held'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead; said?: string }; return { lead: got.lead ?? got, said: got.said }; };
  const now = async () => (await getLead(id))!;
  const bills = async () => (await now()).deal!.payments as (Payment & { bill: NonNullable<Payment['bill']> })[];
  await press('deal', { service, currency, ...more });
  if (currency === 'NGN') await press('naira');
  await press('proposalSent', { holdsUntil: inDays(14) });
  return { id, press, now, bills };
}
const paidIn = async (c: Awaited<ReturnType<typeof client>>, i: number) => { const p = (await c.bills())[i]; return c.press('payByHand', { pay: p.id, amount: p.amount, on: today, ref: 'MADE-UP-1' }); };

describe('the first invoice', () => {
  test('goes by itself when the agreement is sent, once, to the client, with a note to Ismail', async () => {
    const c = await client();
    await c.press('agreed');
    assert.equal(toClients().length, 0, 'a yes alone sends nothing for a build');
    const { said } = await c.press('paperSent');
    assert.match(said!, /SWO-\d{4}-001 has gone to amina@example\.com/);
    const [p] = await c.bills();
    assert.deepEqual([p.bill.no, p.amount, p.currency, p.part, p.status, Boolean(p.bill.mailed)], [`SWO-${year}-001`, 2249800, 'NGN', 0, 'open', true]);
    assert.match(p.bill.lines[0].what, /^First half of the Never-Closed Front Desk, under our agreement of /);
    assert.deepEqual(toClients().map((m) => m.to), [['amina@example.com']]);
    assert.equal(notes().length, 1);
    assert.match(notes()[0].text, /Next in line: Second half of the Never-Closed Front Desk/);
    for (const again of [sendDue(c.id), sendDue(c.id), dailyRun()]) await again;
    assert.equal(toClients().length, 1);
    assert.equal((await c.bills()).length, 1);
  });
  test('waits for the signature when that is the setting', async () => {
    await act('billing', { start: 'signed' });
    const c = await client();
    await c.press('agreed'); await c.press('paperSent');
    assert.equal((await c.bills()).length, 0);
    await c.press('signed');
    assert.equal((await c.bills()).length, 1);
  });
  test('an audit is billed when they say yes, in full, and needs no agreement', async () => {
    const c = await client('Emeka', 'audit', 'USD');
    await assert.rejects(c.press('paperSent'), /needs no agreement/);
    await c.press('agreed');
    assert.deepEqual((await c.bills()).map((p) => [p.amount, p.currency]), [[499, 'USD']]);
  });
  test('the email carries the link and never the bank details', async () => {
    const c = await client(); await c.press('paperSent');
    const [p] = await c.bills(), [mail] = toClients();
    assert.ok(mail.html.includes(`/invoice/${c.id}/${p.key}`) && mail.text.includes(`/invoice/${c.id}/${p.key}`));
    for (const m of world.sent) assert.ok(!`${m.html}${m.text}${m.subject}`.includes('0123456789'));
    assert.ok(!mail.html.includes('Stop these emails'), 'an invoice isn’t marketing');
  });
});

describe('nothing goes when something is missing', () => {
  test('everything starts switched off', async () => {
    world.clear();
    assert.deepEqual([(await getBilling()).on], [false]);
    await saveSettings({ sales: true, sending: 'on' });
    const c = await client(); await c.press('agreed'); await c.press('paperSent');
    assert.equal((await c.bills()).length, 0);
    await assert.rejects(act('billing', { on: true }), /bank details first/);
    await assert.rejects(act('invSend', { id: c.id, part: 0 }), /switched off/);
  });
  test('test mode and sending off use up no number', async () => {
    for (const sending of ['test', 'off'] as const) {
      await saveSettings({ sending });
      const c = await client(sending === 'test' ? 'Bola' : 'Cara'); await c.press('paperSent');
      assert.equal((await c.bills()).length, 0, sending);
      await assert.rejects(act('invSend', { id: c.id, part: 0 }), /Sending is not on/);
    }
    assert.deepEqual(await getNumbers(), {});
  });
  test('no bank details for that currency: it waits, says why, and goes with the daily check once they are there', async () => {
    await act('bank', { currency: 'USD', remove: true });
    const c = await client('Tom', 'accelerator', 'USD');
    const { said } = await c.press('paperSent');
    assert.match(said!, /hasn’t gone\. Add your dollar bank details/);
    assert.equal((await c.bills()).length, 0);
    await dailyRun();
    assert.ok(notes().some((m) => /Invoices to look at/.test(m.text) && /Tom: the invoice for First half/.test(m.text)));
    await act('bank', { currency: 'USD', ...USD });
    await dailyRun();
    assert.equal((await c.bills()).length, 1);
    assert.equal(toClients().length, 1);
  });
  test('a mistyped or missing email address stops it', async () => {
    for (const [name, email] of [['Dan', 'dan@gmial.com'], ['Eve', 'eve@gmail.con'], ['Fay', '']]) {
      const c = await client(name); await changeLead(c.id, (l) => { l.email = email; });
      const { said } = await c.press('paperSent');
      assert.match(said!, /hasn’t gone/, email);
      assert.equal((await c.bills()).length, 0);
    }
    assert.equal(toClients().length, 0);
  });
  test('an ordinary address is not called a mistake', () => {
    const lead = (email: string) => ({ name: 'A', email, business: {} }) as Lead;
    for (const email of ['a@gmail.com', 'a@company.co', 'a@yahoo.co.uk', 'a@shop.com.ng', 'a@icloud.com', 'a@hotmail.com', 'a@outlook.com', 'a@telecom.com', 'a@b.community', 'a@googlemail.com']) assert.equal(problem(lead(email), { amount: 1, currency: 'USD', lines: [{ what: 'x', each: 1, many: 1 }] }, { usd: USD }), undefined, email);
  });
  test('switching invoices on never sends the old ones by itself', async () => {
    await act('billing', { on: false });
    const c = await client(); await c.press('agreed'); await c.press('paperSent');
    await new Promise((r) => setTimeout(r, 5));
    await act('billing', { on: true });
    await dailyRun();
    assert.equal((await c.bills()).length, 0);
    await act('invSend', { id: c.id, part: 0 });
    assert.equal((await c.bills()).length, 1);
  });
  test('a lost sale lines nothing up', async () => {
    const c = await client(); await c.press('agreed'); await c.press('lost', { reason: 'price' });
    assert.equal(lineUp(await c.now(), await getBilling()).length, 0);
  });
});

describe('the numbers', () => {
  test('follow each other with no gap and no repeat, whoever comes first', async () => {
    const all = await Promise.all(['Ann', 'Ben', 'Cat', 'Dee', 'Eli'].map((n) => client(n)));
    world.state.clash = 3;
    await Promise.all(all.map((c) => c.press('paperSent')));
    const used = (await Promise.all(all.map((c) => c.bills()))).flat().map((p) => p.bill.no).sort();
    assert.deepEqual(used, [1, 2, 3, 4, 5].map((n) => `SWO-${year}-00${n}`));
  });
  test('two presses at the same moment make one invoice', async () => {
    const c = await client();
    await changeLead(c.id, (l) => { l.deal!.paperAt = new Date().toISOString(); });
    await Promise.all([sendDue(c.id), sendDue(c.id), sendDue(c.id)]);
    assert.equal((await c.bills()).length, 1);
    assert.equal(toClients().length, 1);
    assert.equal((await getNumbers())[`invoice${year}`], 1);
  });
  test('carry on after the ones he already used, and never go back', async () => {
    await act('invStart', { last: 4 }); await act('invStart', { last: 2 });
    const c = await client(); await c.press('paperSent');
    assert.equal((await c.bills())[0].bill.no, `SWO-${year}-005`);
  });
  test('a cancelled number stays used', async () => {
    const c = await client(), d = await client('Dami');
    await c.press('paperSent');
    await c.press('invCancel', { pay: (await c.bills())[0].id, tell: true });
    assert.ok(toClients().some((m) => /is cancelled/.test(m.subject)));
    await d.press('paperSent');
    assert.equal((await d.bills())[0].bill.no, `SWO-${year}-002`);
    await dailyRun();
    assert.equal((await c.bills()).length, 1, 'a cancelled invoice never goes again by itself');
  });
  test('a card with invoices can’t be deleted', async () => {
    const c = await client(); await c.press('paperSent');
    await assert.rejects(act('remove', { id: c.id }), /need to keep those/);
  });
});

describe('the next one', () => {
  test('the second half waits for the tests, and the two halves add up', async () => {
    const c = await client(); await c.press('agreed'); await c.press('paperSent'); await c.press('signed');
    await paidIn(c, 0);
    assert.equal((await c.now()).stage, 'won');
    assert.equal((await c.bills()).length, 1);
    await c.press('reached', { part: 1 });
    const bills = await c.bills();
    assert.deepEqual(bills.map((p) => p.bill.no), [`SWO-${year}-001`, `SWO-${year}-002`]);
    assert.equal(bills[0].amount + bills[1].amount, 4499600);
    assert.equal(bills[1].bill.why, 'when it passes your tests, before final handover');
    assert.equal(lineUp(await c.now(), await getBilling()).length, 0);
  });
  test('the biggest package goes 40, 30 and 30, each at its own point', async () => {
    const c = await client('Bisi', 'transformation', 'USD'); await c.press('paperSent');
    await c.press('reached', { part: 1 }); await c.press('reached', { part: 2 });
    assert.deepEqual((await c.bills()).map((p) => p.amount), [4000, 3000, 3000]);
  });
  test('the audit comes off the first one only', async () => {
    const c = await client('Tom', 'accelerator', 'USD'); await c.press('deal', { auditOff: 499 }); await c.press('paperSent'); await c.press('reached', { part: 1 });
    const [a, b] = await c.bills();
    assert.deepEqual([a.bill.lines[0].each, a.bill.less!.amount, a.amount, b.amount, b.bill.less], [2499.5, 499, 2000.5, 2499.5, undefined]);
  });
  test('a line added by hand is on top, and leaves the next invoice alone', async () => {
    const c = await client('Tom', 'starter', 'USD');
    await c.press('invEdit', { part: 0, lines: [{ what: 'First half', each: 1607, many: 1 }, { what: 'Extra training', each: 50.25, many: 2 }] });
    await c.press('paperSent'); await c.press('reached', { part: 1 });
    assert.deepEqual((await c.bills()).map((p) => p.amount), [1707.5, 1607]);
  });
  test('one that is held back waits, even when its moment comes', async () => {
    const c = await client(); await c.press('invEdit', { part: 0, hold: true }); await c.press('paperSent'); await dailyRun();
    assert.equal((await c.bills()).length, 0);
    await c.press('invEdit', { part: 0, hold: false });
    assert.equal((await c.bills()).length, 1);
  });
  test('Monthly Care goes a week before each month', async () => {
    const c = await client('Ola', 'care', 'USD', { startOn: inDays(-20) }); await c.press('paperSent');
    assert.equal((await c.bills()).length, 1);
    await paidIn(c, 0);
    const start = inDays(-20), next = Date.parse(`${plusMonths(start, 1)}T06:00:00Z`) - 7 * DAY;
    await dailyRun(next - DAY); assert.equal((await c.bills()).length, 1);
    await dailyRun(next + 3_600_000); assert.equal((await c.bills()).length, 2);
    await dailyRun(next + DAY); assert.equal((await c.bills()).length, 2);
  });
  test('the second half of an earlier sale still goes after a new sale starts', async () => {
    const c = await client(); await c.press('agreed'); await c.press('paperSent'); await c.press('signed'); await paidIn(c, 0);
    await c.press('newSale');
    assert.deepEqual(lineUp(await c.now(), await getBilling()).map((l) => [l.sale, l.part]), [[1, 1]]);
    await c.press('reached', { sale: 1, part: 1 });
    assert.deepEqual((await c.bills()).map((p) => [p.sale, p.part]), [[1, 0], [1, 1]]);
  });
  test('the end of a month never spills into the next', () => assert.deepEqual([plusMonths('2027-01-31', 1), plusMonths('2027-11-30', 3), plusMonths('2027-01-15', 12)], ['2027-02-28', '2028-02-29', '2028-01-15']));
});

describe('receipts', () => {
  test('one goes when he records the money, and says what is still to pay', async () => {
    const c = await client(); await c.press('paperSent');
    const { said } = await paidIn(c, 0);
    assert.match(said!, new RegExp(`Receipt SWO-R-${year}-001 has gone`));
    const r = (await c.bills())[0].bill.receipt!;
    assert.deepEqual([r.no, r.left, r.next], [`SWO-R-${year}-001`, 2249800, 'when it passes your tests, before final handover']);
    await dailyRun();
    assert.equal(toClients().filter((m) => /Receipt/.test(m.subject)).length, 1);
  });
  test('the last one says it is paid in full', async () => {
    const c = await client(); await c.press('paperSent'); await c.press('reached', { part: 1 }); await paidIn(c, 0); await paidIn(c, 1);
    assert.deepEqual((await c.bills()).map((p) => p.bill.receipt!.left), [2249800, 0]);
  });
  test('less money than the invoice asks for makes no receipt', async () => {
    const c = await client(); await c.press('paperSent');
    const [p] = await c.bills();
    await assert.rejects(c.press('payByHand', { pay: p.id, amount: p.amount - 1, on: today }), /was due/);
    assert.equal((await c.bills())[0].bill.receipt, undefined);
  });
  test('someone who stopped all emails still gets their invoice and receipt', async () => {
    const c = await client(); await c.press('paperSent'); await stopAll(c.id, 'They asked'); await paidIn(c, 0);
    assert.ok((await c.bills())[0].bill.receipt!.mailed);
  });
});

describe('putting things right', () => {
  test('a corrected invoice takes a new number, and the old page points to it', async () => {
    const c = await client(); await c.press('paperSent');
    const [old] = await c.bills();
    await act('invFix', { id: c.id, pay: old.id, lines: [{ what: 'First half, corrected', each: 2000000, many: 1 }], due: inDays(5) });
    const [a, b] = await c.bills();
    assert.deepEqual([a.status, a.bill.replacedBy!.no, b.bill.no, b.bill.replaces, b.amount, b.part], ['cancelled', `SWO-${year}-002`, `SWO-${year}-002`, `SWO-${year}-001`, 2000000, 0]);
    const view = await viewInvoice(c.id, a.key);
    assert.ok(view.state === 'cancelled' && !('bank' in view && view.bank));
    await c.press('reached', { part: 1 });
    assert.equal((await c.bills())[2].amount, 2249800, 'the second half stays as it was agreed');
  });
  test('a paused invoice says so and hides the bank details', async () => {
    const c = await client(); await c.press('paperSent'); const [p] = await c.bills();
    await c.press('invPause', { pay: p.id, on: true });
    const view = await viewInvoice(c.id, p.key);
    assert.ok(view.state === 'paused' && !view.bank);
    await assert.rejects(act('invAgain', { id: c.id, pay: p.id }), /Only an open invoice/);
  });
  test('sending again: not twice in a minute, and to the corrected address', async () => {
    const c = await client(); await c.press('paperSent'); const [p] = await c.bills();
    await assert.rejects(act('invAgain', { id: c.id, pay: p.id }), /less than a minute/);
    await changeLead(c.id, (l) => { l.deal!.payments[0].bill!.tried = new Date(Date.now() - 120_000).toISOString(); });
    await c.press('billTo', { email: 'accounts@example.com', address: 'Yaba, Lagos' });
    await act('invAgain', { id: c.id, pay: p.id });
    assert.deepEqual(toClients().at(-1)!.to, ['accounts@example.com']);
    assert.equal((await c.bills())[0].bill.no, `SWO-${year}-001`);
  });
  test('when the email service refuses, it isn’t sent again by itself, and he is told', async () => {
    const c = await client(); world.state.refuseEmail = 1;
    const { said } = await c.press('paperSent');
    assert.match(said!, /may not have gone/);
    await dailyRun(Date.now() + 120_000);
    assert.equal(toClients().length, 0);
    assert.ok(notes().some((m) => /the email with invoice SWO-\d{4}-001 may not have gone/.test(m.text)));
  });
  test('an extra invoice takes up to five lines, and the same one can’t go twice', async () => {
    const c = await client('Tom', 'starter', 'USD');
    const lines = [{ what: 'Extra landing page', each: 200, many: 2 }, { what: 'Photos', each: 49.99 }];
    await act('invNew', { id: c.id, lines, due: inDays(7) });
    assert.equal((await c.bills())[0].amount, 449.99);
    await assert.rejects(act('invNew', { id: c.id, lines, due: inDays(7) }), /already an open invoice/);
    await assert.rejects(act('invNew', { id: c.id, lines: Array(6).fill(lines[0]), due: inDays(7) }), /five lines/);
    await assert.rejects(act('invNew', { id: c.id, lines, due: inDays(-1) }), /hasn’t passed/);
    await c.press('paperSent');
    assert.equal((await c.bills())[1].amount, 1607, 'it takes nothing off the agreed price');
  });
});

describe('bank details', () => {
  test('are typed twice, checked, and never come back whole', async () => {
    await assert.rejects(act('bank', { currency: 'NGN', ...NGN, again: '0123456780' }), /not the same/);
    await assert.rejects(act('bank', { currency: 'NGN', ...NGN, number: '12345', again: '12345' }), /10 digits/);
    await assert.rejects(act('bank', { currency: 'USD', ...USD, routing: '123456789' }), /doesn’t add up/);
    await assert.rejects(act('bank', { currency: 'USD', ...USD, routing: '' }), /routing number or a SWIFT/);
    const c = await client(); await c.press('paperSent');
    const loaded = JSON.stringify(await act('load', {}));
    for (const secret of [NGN.number, USD.number]) assert.ok(!loaded.includes(secret));
    assert.ok(loaded.includes('•••• 6789'));
    assert.equal(routingOk('000000000') && !routingOk('000000001'), true);
  });
  test('live in one private record and nowhere on the cards', async () => {
    const c = await client(); await c.press('paperSent');
    const holding = [...world.docs].filter(([, d]) => JSON.stringify(d.fields).includes(NGN.number)).map(([k]) => k);
    assert.deepEqual(holding, ['/crmSettings/billing']);
  });
  test('a change is always reported to Ismail, with the last four digits only', async () => {
    world.sent.length = 0;
    await act('bank', { currency: 'NGN', ...NGN, number: '9876543210', again: '9876543210' });
    assert.match(notes()[0].text, /ending 3210/); assert.ok(!notes()[0].text.includes('9876543210'));
  });
  test('only the right link shows them, in the client’s own currency', async () => {
    const c = await client(); await c.press('paperSent'); const [p] = await c.bills();
    const view = await viewInvoice(c.id, p.key);
    assert.ok(view.state === 'open' && view.bank!.number === NGN.number);
    for (const [id, key] of [[c.id, 'a'.repeat(32)], [c.id, ''], ['sample', 'b'.repeat(32)], ['../crmSettings', p.key]]) assert.deepEqual(await viewInvoice(id, key), { state: 'gone' });
    await paidIn(c, 0);
    const after = await viewInvoice(c.id, p.key);
    assert.ok(after.state === 'paid' && !after.bank);
  });
  test('taking the last account away switches invoices off', async () => {
    await act('bank', { currency: 'NGN', remove: true }); await act('bank', { currency: 'USD', remove: true });
    const b = await getBilling(); assert.deepEqual([b.on, b.ngn, b.usd], [false, undefined, undefined]);
  });
  test('the sample goes to Ismail alone, uses no number, and its page opens', async () => {
    await act('invSample', {});
    const mail = world.sent.at(-1)!;
    assert.deepEqual(mail.to, ['info@scalewitholaiya.com']);
    const [, id, key] = /\/invoice\/(sample)\/([0-9a-f]{32})/.exec(mail.text)!;
    assert.equal((await viewInvoice(id, key)).state, 'open');
    assert.deepEqual(await getNumbers(), {});
  });
});

test('a preview changes nothing', async () => {
  const c = await client(), lead = await c.now(), before = JSON.stringify(lead), billing = await getBilling();
  preview(lead, lineUp(lead, billing)[0], billing);
  assert.equal(JSON.stringify(lead), before);
  assert.throws(() => { const l = structuredClone(lead), item = lineUp(l, billing)[0]; issue(l, item, () => 1); issue(l, item, () => 2); }, /already an invoice/);
  assert.deepEqual(totals([{ what: 'a', each: 0.1, many: 3 }, { what: 'b', each: 0.2, many: 1 }], 'USD', 0.05), { subtotal: 0.5, total: 0.45 });
});
test('what he typed in the settings survives a save of something else', async () => {
  await saveBilling({ days: 10 });
  const b = await getBilling(); assert.deepEqual([b.days, b.on, b.ngn!.number], [10, true, NGN.number]);
});
