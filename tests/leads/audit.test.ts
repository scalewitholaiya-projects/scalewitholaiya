// The Lost Patient Audit: one name, one promise and one guarantee everywhere, and older quotations left exactly as they went out. Every person here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Block } from '../../src/content/papers.ts';
import { AUDIT_NAME, AUDIT_PRICE, OLD_AUDIT_NAME, auditBack, auditGuarantee, auditPromise, pricingFaqs, startSmall } from '../../src/content/pricing.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { services } from '../../src/content/services.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { saleName } from '../../src/lib/leads/deal.ts';
import { lineUp } from '../../src/lib/leads/invoice.ts';
import { draw, takeBack } from '../../src/lib/leads/papers.ts';
import { clientPaper, viewPaper } from '../../src/lib/leads/paperwork.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { paperWords, secondCheck } from '../../src/lib/leads/second-check.ts';
import { changeLead, getBilling, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on', papers: true });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true });
  world.sent.length = 0;
});
let people = 0;
async function practice(currency = 'USD') {
  const { id } = await act('add', { pathway: 'dental', name: 'Sara Haddad', email: `sara${++people}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Bright Smiles (made up)'; });
  const press = (action: string, body: object = {}) => act(action, { id, ...body });
  await press('deal', { service: 'audit', currency }); if (currency === 'NGN') await press('naira');
  await press('paperPlan', { plan: { ready: inDays(15) } });
  const now = async () => (await getLead(id))!;
  return { id, press, now, words: async () => flat(draw(await now()).made[0].blocks) };
}
const flat = (blocks: Block[]) => JSON.stringify(blocks);
/** Turns the card into one whose quotation went out before the change. */
const makeOld = (id: string) => changeLead(id, (l) => { delete l.deal!.guarantee; });

describe('one name, one promise, one guarantee', () => {
  test('the agreed words, and the same ones on both pages', () => {
    assert.equal(AUDIT_NAME, 'The Lost Patient Audit'); assert.equal(AUDIT_PRICE, 499);
    assert.equal(auditPromise, 'In 10 working days, you’ll know where your braces, aligner and implant patients slip away, what it costs you, and what to fix first.');
    assert.equal(auditGuarantee('$499'), 'If we can’t show you at least $499 a month slipping away, you get your money back.');
    const card = startSmall[0], home = services[0];
    assert.deepEqual([card.name, card.summary, card.guarantee, card.prices[0].price], [AUDIT_NAME, auditPromise, auditGuarantee('$499'), '$499']);
    assert.deepEqual([home.title, home.promise, home.guarantee, home.includes], [card.name, card.summary, card.guarantee, card.includes]);
    assert.ok(card.includes.includes(auditBack)); assert.equal(SERVICES.audit.name, AUDIT_NAME);
    assert.ok(pricingFaqs.some((f) => f.answer.startsWith(auditGuarantee('$499'))));
  });
});

describe('the quotation', () => {
  test('has the whole rule: the sum, the money back, their part, and the three replies', async () => {
    const words = await (await practice()).words();
    for (const x of ['**The Lost Patient Audit.** Within 10 working days of our first working call, you’ll know where your braces', `**${auditGuarantee('$499')}**`, 'We send back the full $499 within 7 days of giving you the report', 'You keep the report and the three replies', 'You agree each one with us on the second working call', 'ten recent enquiries with the names taken out', '30 days after our first working call', 'It’s not a promise of new patients or more income', 'Three replies, ready to use', 'We tell you before we send them', 'within 60 days of getting the report', 'If you’ve had that money back, there’s nothing to take off']) assert.ok(words.includes(x), x);
    assert.ok(!words.includes(OLD_AUDIT_NAME)); assert.doesNotMatch(words, /no refund for the audit/);
  });
  test('the amount we have to find is always the price on it, in naira too', async () => {
    const c = await practice('NGN'), words = await c.words(); assert.match(words, /at least ₦698,600 a month slipping away/); assert.ok(!words.includes('$499'));
    const d = await practice(); await d.press('deal', { price: '400', why: 'one channel only' }); assert.match(await d.words(), /at least \$400 a month slipping away/);
  });
  test('no other quotation has a guarantee', async () => {
    const c = await practice(); await c.press('deal', { service: 'session-online' }); assert.doesNotMatch(await c.words(), /guarantee/i);
  });
  test('the second check lets the agreed guarantee through, and still stops any other', async () => {
    const lead = await (await practice()).now(), text = paperWords(lead)!.text, bold = (t: string) => secondCheck(t, { piece: 'paper', client: lead }).find((f) => f.title === 'It may promise too much');
    assert.equal(bold(text), undefined, JSON.stringify(bold(text))); assert.ok(bold(`${text} We guarantee ten new patients.`)); assert.ok(bold('This is our guarantee: ten new patients.'));
  });
});

describe('an audit from before the change', () => {
  test('keeps its old name on the card and on the invoice that follows, and its page keeps its words', async () => {
    const c = await practice(); await c.press('paperSend', {}); assert.equal((await c.now()).deal!.guarantee, true); await makeOld(c.id);
    const lead = await c.now(), ref = lead.deal!.papers![0];
    // As it was sent then: the old name inside the paper itself.
    const doc = world.docs.get(`/crmPapers/${ref.id}`)!; doc.fields.text.stringValue = doc.fields.text.stringValue.replaceAll(AUDIT_NAME, OLD_AUDIT_NAME);
    assert.equal(saleName(lead.deal), OLD_AUDIT_NAME); assert.equal(lineUp(lead, await getBilling())[0].what, OLD_AUDIT_NAME);
    const page = (await viewPaper(c.id, ref.key)).view as any; assert.ok(flat(page.blocks).includes(OLD_AUDIT_NAME) && !flat(page.blocks).includes(AUDIT_NAME));
    await clientPaper({ card: c.id, key: ref.key, do: 'yes', name: 'Sara Haddad', hash: page.hash }, {});
    const bill = (await c.now()).deal!.payments[0]; assert.deepEqual([bill.what, bill.amount], [OLD_AUDIT_NAME, 499]);
  });
  test('still has its old name after another sale starts, and a new one beside it has the new name', async () => {
    const c = await practice(); await c.press('proposalSent', { holdsUntil: inDays(14) }); await c.press('agreed'); await makeOld(c.id);
    const [p] = (await c.now()).deal!.payments; await c.press('payByHand', { pay: p.id, amount: 499, on: today }); await c.press('newSale');
    await c.press('deal', { service: 'audit', currency: 'USD' }); let d = (await c.now()).deal!;
    assert.deepEqual([saleName(d.past[0]), saleName(d)], [OLD_AUDIT_NAME, AUDIT_NAME]);
    await c.press('proposalSent', { holdsUntil: inDays(14) }); d = (await c.now()).deal!; assert.deepEqual([saleName(d.past[0]), saleName(d)], [OLD_AUDIT_NAME, AUDIT_NAME]);
  });
  test('taken back and sent again, it goes out as today’s audit', async () => {
    const c = await practice(); await c.press('paperSend', {}); await makeOld(c.id);
    await changeLead(c.id, (l) => { takeBack(l); }); assert.equal(saleName((await c.now()).deal), AUDIT_NAME);
    await c.press('paperSend', { again: true }); const d = (await c.now()).deal!; assert.deepEqual([d.guarantee, saleName(d)], [true, AUDIT_NAME]);
  });
  test('a new one moves to the past with its guarantee, and another service leaves none behind', async () => {
    const c = await practice(); await c.press('agreed'); assert.equal((await c.now()).deal!.guarantee, true);
    const [p] = (await c.now()).deal!.payments; await c.press('payByHand', { pay: p.id, amount: 499, on: today }); await c.press('newSale');
    const d = (await c.now()).deal!; assert.deepEqual([d.past[0].guarantee, saleName(d.past[0]), d.guarantee], [true, AUDIT_NAME, undefined]);
  });
});
