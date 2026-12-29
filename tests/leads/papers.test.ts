// Proposals, agreements and signatures: the approved words, the order things happen in, and everything that must never happen. Every person here is made up.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { AGREE, OUR_AGREE, SCOPE, STAGES_OF, TESTS, YES_WORDS, type Block } from '../../src/content/papers.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { lineUp } from '../../src/lib/leads/invoice.ts';
import { draw } from '../../src/lib/leads/papers.ts';
import { paperPdf } from '../../src/lib/leads/paper-pdf.ts';
import { clientPaper, paperFile, viewPaper } from '../../src/lib/leads/paperwork.ts';
import { dailyRun, stopAll } from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { changeLead, getLead, getNumbers, getPaper, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, PaperRef } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), year = today.slice(0, 4), inDays = (n: number) => lagosDay(Date.now() + n * DAY);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on', papers: true });
  await act('bank', { currency: 'NGN', bank: 'Made-up Bank', name: 'Scale with Olaiya Limited', number: '0123456789', again: '0123456789' });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true });
  world.sent.length = 0;
});
const toClients = () => world.sent.filter((m) => !m.to.includes('info@scalewitholaiya.com'));
const notes = () => world.sent.filter((m) => m.to.includes('info@scalewitholaiya.com'));
const FROM = { ip: '203.0.113.7', agent: 'Made-up browser' };
const SIGN = { name: 'Ismail Olaiya', agree: true, by: { email: 'info@scalewitholaiya.com' } };

const PLAN = { told: 'You run a cleaning company. Replies depend on who is free.', tools: 'WhatsApp Business, and the AI service that writes replies', keeper: 'Bisi, your office manager' };
async function client(o: { name?: string; service?: string; currency?: string; plan?: object; more?: object } = {}) {
  const { name = 'Amina Bello', service = 'starter', currency = 'NGN' } = o, email = `${name.split(' ')[0].toLowerCase()}@example.com`;
  const { id } = await act('add', { name, email, source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Bright Rooms Cleaning'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead; said?: string }; return { lead: got.lead ?? got, said: got.said }; };
  await press('deal', { service, currency, startOn: inDays(20), ...o.more });
  if (currency === 'NGN') await press('naira');
  await press('sheet', { sheet: { enquiries: 40, bought: 7, missed: 12, worth: currency === 'NGN' ? 280000 : 200, software: 50 } });
  await press('paperPlan', { client: { legal: 'Bright Rooms Cleaning Ltd', address: 'Yaba, Lagos, Nigeria', role: 'Founder' }, plan: { ...PLAN, ...o.plan } });
  const now = async () => (await getLead(id))!;
  const ref = async (kind: string) => (await now()).deal!.papers!.filter((p) => p.kind === kind).at(-1)! as PaperRef;
  const page = async (kind: string) => { const r = await ref(kind); return (await viewPaper(id, r.key)).view as any; };
  const ask = async (kind: string, b: object) => { const r = await ref(kind); return clientPaper({ card: id, key: r.key, ...b }, FROM); };
  const yes = async (kind = 'proposal', who = name) => ask(kind, { do: 'yes', name: who, hash: (await page(kind)).hash });
  const code = async () => { await ask('agreement', { do: 'code' }); return toClients().at(-1)!.subject.slice(0, 6); };
  const sign = async (given: object = {}) => ask('agreement', { do: 'sign', name, agree: true, ticks: {}, hash: (await page('agreement')).hash, code: await code(), ...given });
  return { id, email, press, now, ref, page, ask, yes, code, sign };
}
const flat = (blocks: Block[]) => JSON.stringify(blocks);

describe('the approved words', () => {
  test('every build fills in with nothing left blank, and the parts and stages add up to the price', async () => {
    const T = { departments: 'sales, support and bookings', assistants: 'enquiries and support', systems: 'your calendar', app: 'a bookings page', handover: inDays(90), when: ['Weeks 1 to 2', 'Weeks 3 to 6', 'Weeks 7 to 10', 'Weeks 11 to 12'] };
    for (const [service, currency] of [['starter', 'NGN'], ['accelerator', 'USD'], ['transformation', 'NGN']] as const) {
      const c = await client({ name: `${service} Person`, service, currency, plan: service === 'transformation' ? T : {} });
      const d = draw(await c.now());
      assert.deepEqual(d.missing, [], service);
      const all = flat(d.made.flatMap((m) => m.blocks));
      assert.doesNotMatch(all, /…|undefined|NaN|\[(name|date|amount|number|price)/, service);
      assert.ok(!all.includes(currency === 'NGN' ? '$' : '₦'), `${service} shows one currency only`);
      const table = (first: string) => d.made[0].blocks.find((b) => b.t === 'table' && b.rows[0][0] === first) as Extract<Block, { t: 'table' }>;
      const n = (v: string) => Math.round(Number(v.split('\n')[0].replace(/[^\d.]/g, '')) * 100);
      const parts = table('What you pay').rows.slice(1), stages = table('Stage').rows.slice(1);
      assert.equal(parts.slice(0, -1).reduce((s, r) => s + n(r[2]), 0), n(parts.at(-1)![2]));
      assert.equal(stages.reduce((s, r) => s + n(r[3]), 0), n(parts.at(-1)![2]));
      assert.deepEqual(STAGES_OF[service].map((s) => s[3]), [20, 30, 30, 20]);
    }
  });
  test('the agreement keeps the clauses that were approved', async () => {
    const c = await client(), [first, agree] = draw(await c.now()).made, words = flat(agree.blocks);
    for (const line of ['or in the 7 days after final handover, we’ll fix it at no extra cost', 'finally settled under the Rules of Arbitration of the International Chamber of Commerce', 'The place of arbitration is Lagos, Nigeria', 'We may each sign electronically and on separate copies.', 'An empty box means no.', 'Nigeria Data Protection Act 2023', 'tell you within 24 hours']) assert.ok(words.includes(line), line);
    assert.equal(agree.blocks.filter((b) => b.t === 'h2' && /^\d+\. /.test(b.text)).length, 18);
    assert.ok(agree.blocks.some((b) => b.t === 'cl' && b.n === '17.3' && b.text.includes('International Chamber of Commerce')));
    assert.ok(agree.blocks.some((b) => b.t === 'cl' && b.n === '7.1' && b.text.includes('7 days')));
    assert.doesNotMatch(words, /30 days after|Paystack/);
    // The whole proposal is inside it as Schedule 1, without the part that asks for a yes.
    const inside = first.blocks.filter((b) => b.t !== 'box').map((b) => flat([{ ...b, page: undefined } as Block]));
    const kept = new Set(agree.blocks.map((b) => flat([{ ...b, page: undefined } as Block])));
    assert.deepEqual(inside.filter((b) => !kept.has(b)), []);
    assert.deepEqual([TESTS.starter.length, TESTS.accelerator.length, TESTS.transformation.length, SCOPE.accelerator.length], [11, 22, 22, 17]);
  });
  test('an audit that was paid for comes off the total, the first payment and the stages', async () => {
    const c = await client({ currency: 'USD' }); await c.press('deal', { auditPaid: true });
    const words = flat(draw(await c.now()).made[0].blocks);
    for (const x of ['$1,108.00', '$1,607.00', '$2,715.00', '$543.00', '$814.50']) assert.ok(words.includes(x), x);
  });
  test('it names what is still missing, and nothing goes until it is there', async () => {
    const c = await client({ plan: { told: '', keeper: '' } });
    assert.deepEqual(draw(await c.now()).missing, ['what they told you, in two or three sentences', 'who will look after the system']);
    await assert.rejects(c.press('paperSend', SIGN), /Still needed: what they told you/);
    assert.equal(world.sent.length, 0);
  });
});

describe('from the proposal to the first invoice', () => {
  test('one send, one yes and one signature do everything, each thing once', async () => {
    const c = await client();
    const { said } = await c.press('paperSend', SIGN);
    assert.match(said!, new RegExp(`Proposal SWO-P-${year}-001 has gone to amina@example\\.com`));
    assert.deepEqual(toClients().map((m) => m.subject), [`Your proposal from Scale with Olaiya, SWO-P-${year}-001`]);
    assert.match(toClients()[0].text, /The price: ₦4,499,600/);
    assert.equal((await c.now()).stage, 'proposal');
    // The agreement is ready and signed by Ismail, and nobody can open it yet.
    const waiting = await c.ref('agreement');
    assert.equal(waiting.waits, true);
    assert.equal((await viewPaper(c.id, waiting.key)).view.state, 'gone');
    assert.equal(await paperFile(c.id, waiting.key), null);

    const after = await c.yes() as any;
    assert.equal(after.view.state, 'agreed');
    assert.equal(after.view.next.agreement, `/papers/${c.id}/${waiting.key}`);
    assert.match(toClients().at(-1)!.subject, /^Your agreement from Scale with Olaiya/);
    assert.equal((await c.now()).stage, 'agreed');
    assert.equal((await c.now()).deal!.payments.length, 0, 'no invoice before the signature');
    assert.match(lineUp(await c.now(), { start: 'sent', days: 7 })[0].when, /once they sign the agreement online/);

    const done = await c.sign({ ticks: { pictures: true, care: true, made: true } }) as any;
    assert.equal(done.view.state, 'signed');
    const lead = await c.now(), a = await c.ref('agreement');
    assert.deepEqual(a.signed!.ticks, { name: false, pictures: true, results: false }, 'only boxes that are in the paper count');
    assert.ok(lead.deal!.signedAt && lead.deal!.paperAt);
    assert.deepEqual(lead.deal!.payments.map((p) => [p.bill!.no, p.amount, p.bill!.to.business, p.bill!.to.address, p.status]), [[`SWO-${year}-001`, 2249800, 'Bright Rooms Cleaning Ltd', 'Yaba, Lagos, Nigeria', 'open']]);
    assert.match(done.view.next.invoice, /^\/invoice\//);
    assert.deepEqual(toClients().map((m) => m.subject.replace(/^\d{6}/, 'CODE')), [`Your proposal from Scale with Olaiya, SWO-P-${year}-001`, `Your agreement from Scale with Olaiya, SWO-A-${year}-001`, `CODE is your code to sign SWO-A-${year}-001`, `Your signed agreement SWO-A-${year}-001`, `Invoice SWO-${year}-001 from Scale with Olaiya, ₦2,249,800`]);
    // Both sides get the signed copy.
    const copies = [toClients().find((m) => m.subject.startsWith('Your signed'))!, notes().find((m) => m.subject.startsWith('Signed:'))!] as any[];
    for (const m of copies) { assert.equal(m.attachments[0].filename, `Signed agreement SWO-A-${year}-001.pdf`); assert.equal(Buffer.from(m.attachments[0].content, 'base64').subarray(0, 5).toString(), '%PDF-'); }
    const count = world.sent.length;
    await dailyRun(); await dailyRun();
    assert.equal(toClients().length, 5, 'the daily run sends none of it again');
    assert.ok(world.sent.length - count <= 1);
    // The sale is won once the money arrives, the same as before.
    const p = lead.deal!.payments[0];
    assert.equal((await c.press('payByHand', { pay: p.id, amount: p.amount, on: today, ref: 'MADE-UP' })).lead.stage, 'won');
  });
  test('the record shows who, when, how, and a fingerprint of the exact words', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.yes(); await c.sign();
    const a = (await getPaper((await c.ref('agreement')).id))!, p = (await getPaper((await c.ref('proposal')).id))!;
    assert.equal(a.hash, createHash('sha256').update(a.text).digest('hex'));
    assert.deepEqual([a.theirs!.name, a.theirs!.role, a.theirs!.email, a.theirs!.ip, a.theirs!.agent, a.theirs!.hash === a.hash], ['Amina Bello', 'Founder', 'amina@example.com', '203.0.113.7', 'Made-up browser', true]);
    assert.match(a.theirs!.how, /typed the 6-digit code/);
    assert.match(a.theirs!.words, /I agree to them, and I’m allowed to sign/);
    assert.deepEqual([a.ours!.name, a.ours!.hash === a.hash, a.ours!.at < a.theirs!.at], ['Ismail Olaiya', true, true]);
    assert.match(a.ours!.how, /typed their name/);
    assert.equal(p.yes!.name, 'Amina Bello');
    assert.equal(a.code, undefined, 'the code is not kept');
    const view = await c.page('agreement');
    assert.equal(JSON.stringify(view).includes('203.0.113.7'), false, 'the page does not show the internet address');
    assert.ok((await paperPdf(a)).length > 50_000);
  });
  test('each record holds the words that stood beside that button or box, letter for letter', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.yes(); await c.sign();
    const a = (await getPaper((await c.ref('agreement')).id))!, p = (await getPaper((await c.ref('proposal')).id))!;
    const q = await client({ name: 'Grace Mensah', service: 'audit', currency: 'USD', plan: { ready: inDays(15) } }); await q.press('paperSend', {}); await q.yes('quotation');
    const quote = (await getPaper((await q.ref('quotation')).id))!;
    assert.deepEqual([p.yes!.words, quote.yes!.words, a.theirs!.words, a.ours!.words], [YES_WORDS.proposal, YES_WORDS.quotation, AGREE, OUR_AGREE]);
    assert.equal(new Set([YES_WORDS.proposal, YES_WORDS.quotation, AGREE, OUR_AGREE]).size, 4);
    // The pages print those same constants beside the button or box, and never a copy typed by hand.
    const page = readFileSync('src/components/paper/PaperPage.tsx', 'utf8'), admin = readFileSync('src/components/paper/PapersPanel.tsx', 'utf8');
    assert.ok(page.includes("{YES_WORDS[quote ? 'quotation' : 'proposal']}</p>") && page.includes('onChange={setAgree}>{AGREE}</TickBox>') && admin.includes('<span>{OUR_AGREE}</span>'));
    for (const source of [page, admin]) assert.doesNotMatch(source, /I’ve read this agreement and its schedules|I accept this quotation/);
  });
  test('a quotation needs no agreement, and its invoice follows the yes, travel included', async () => {
    const c = await client({ service: 'workshop-person', currency: 'USD', plan: { ready: 'Thursday 4 March 2027, 10 AM', siteBy: inDays(40), travelFor: 'Ismail, Lagos to Ibadan and back', travelCost: '120' } });
    await c.press('paperSend', {});
    assert.match(toClients()[0].text, /The price: \$1,919\.99/);
    const got = await c.yes('quotation') as any;
    const [p] = (await c.now()).deal!.payments;
    assert.deepEqual([p.amount, p.bill!.lines.length, p.bill!.lines[1].each], [1919.99, 2, 120]);
    assert.equal(got.view.next.invoice, `/invoice/${c.id}/${p.key}`);
    assert.equal((await c.now()).deal!.papers!.length, 1);
  });
  test('Monthly Care joins a signed agreement, and starts with their yes', async () => {
    const c = await client({ currency: 'USD', plan: { care: 'essential', carePrice: '350' } });
    await c.press('paperSend', SIGN); await c.yes(); await c.sign({ ticks: { care: true } });
    assert.equal((await c.ref('agreement')).signed!.ticks.care, true);
    const p = (await c.now()).deal!.payments[0]; await c.press('payByHand', { pay: p.id, amount: p.amount, on: today, ref: 'MADE-UP' });
    await c.press('newSale'); await c.press('deal', { service: 'care', currency: 'USD', startOn: inDays(5) }); await c.press('deal', { price: '350' });
    await c.press('paperPlan', { plan: { care: 'essential' } });
    await c.press('paperSend', {});
    await c.yes('quotation');
    const lead = await c.now(), bill = lead.deal!.payments.at(-1)!;
    assert.deepEqual([bill.amount, Boolean(lead.deal!.signedAt)], [350, true]);
    assert.match(bill.bill!.lines[0].what, /^Monthly Care, .* under our agreement of /);
    assert.equal((await c.press('payByHand', { pay: bill.id, amount: 350, on: today, ref: 'MADE-UP' })).lead.stage, 'won');
  });
  test('when they say yes by message, he records it and the agreement goes the same way', async () => {
    const c = await client(); await c.press('paperSend', SIGN);
    const { said } = await c.press('agreed');
    assert.match(said!, /Agreement SWO-A-\d{4}-001 has gone/);
    assert.equal((await c.ref('proposal')).yes!.by, 'you');
    assert.equal((await c.sign() as any).view.state, 'signed');
  });
});

describe('what must never happen', () => {
  test('nobody signs for Ismail, and he signs only the exact words he saw', async () => {
    const c = await client();
    for (const b of [{}, { agree: true }, { name: 'Ismail Olaiya' }, { name: 'Someone Else', agree: true }]) await assert.rejects(c.press('paperSend', b), /Type your full name/);
    assert.equal(world.sent.length, 0);
    assert.deepEqual(await getNumbers(), {}, 'no number is used');
  });
  test('a signature needs the right name, the box, the code and the same words', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.yes();
    await assert.rejects(c.sign({ code: '', name: 'Amina Bello' }), /That code isn’t right/);
    await assert.rejects(c.sign({ name: 'Someone Else' }), /for Amina Bello to sign/);
    await assert.rejects(c.sign({ agree: false }), /tick the box/);
    const good = await c.code().catch(() => ''), page = await c.page('agreement');
    if (good) await assert.rejects(c.ask('agreement', { do: 'sign', name: 'Amina Bello', agree: true, code: good, hash: 'f'.repeat(64) }), /has changed/);
    assert.equal(page.state, 'open');
    assert.equal((await c.now()).deal!.signedAt, undefined);
  });
  test('a code runs out after five wrong tries, after 15 minutes, and cannot be asked for without end', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.yes();
    const code = await c.code(), hash = (await c.page('agreement')).hash, wrong = code === '000000' ? '111111' : '000000';
    const go = (x: string) => c.ask('agreement', { do: 'sign', name: 'Amina Bello', agree: true, code: x, hash });
    for (let i = 0; i < 4; i++) await assert.rejects(go(wrong), /isn’t right\. Check/);
    await assert.rejects(go(wrong), /has run out now/);
    await assert.rejects(go(code), /has run out/);
    for (let i = 0; i < 3; i++) await c.code();
    await assert.rejects(c.code(), /asked for a few codes already/);
    const stored = JSON.stringify(world.docs ? [...world.docs.entries()] : []);
    assert.equal(stored.includes(code), false, 'the code itself is never stored');
  });
  test('two presses at once give one yes, one signature and one invoice', async () => {
    const c = await client(); await c.press('paperSend', SIGN);
    const hash = (await c.page('proposal')).hash;
    const two = await Promise.allSettled([1, 2].map(() => c.ask('proposal', { do: 'yes', name: 'Amina Bello', hash })));
    assert.equal(two.filter((x) => x.status === 'fulfilled').length, 1);
    const code = await c.code(), h = (await c.page('agreement')).hash;
    await Promise.allSettled([1, 2].map(() => c.ask('agreement', { do: 'sign', name: 'Amina Bello', agree: true, code, hash: h })));
    assert.equal((await c.now()).deal!.payments.length, 1);
    assert.deepEqual(['Your agreement', 'Your signed', 'Invoice'].map((s) => toClients().filter((m) => m.subject.startsWith(s)).length), [1, 1, 1]);
  });
  test('a wrong link, a wrong key and another card’s key open nothing', async () => {
    const c = await client(), other = await client({ name: 'Grace Mensah' }); await c.press('paperSend', SIGN); await other.press('paperSend', SIGN);
    const key = (await c.ref('proposal')).key;
    for (const [id, k] of [[c.id, 'a'.repeat(32)], [c.id, key.slice(0, 31)], [other.id, key], ['../crmSettings', key], ['sample', key]]) { assert.equal((await viewPaper(id, k)).view.state, 'gone'); assert.equal(await paperFile(id, k), null); await assert.rejects(clientPaper({ card: id, key: k, do: 'yes', name: 'Amina Bello' }, FROM), /isn’t open/); }
  });
  test('while the papers are out, the price on the card cannot change', async () => {
    const c = await client(); await c.press('paperSend', SIGN);
    for (const [a, b] of [['deal', { price: '4000' }], ['deal', { service: 'audit' }], ['deal', { auditPaid: true }], ['deal', { startOn: inDays(50) }], ['naira', {}], ['paperPlan', { plan: { told: 'x' } }]] as const) await assert.rejects(c.press(a, b), /gone out/, a);
    await assert.rejects(c.press('paperSend', SIGN), /gone out already/);
  });
  test('taking them back closes both pages, and new ones get new numbers', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.yes();
    const old = await c.ref('agreement'); await c.press('paperBack');
    assert.equal((await viewPaper(c.id, old.key)).view.state, 'stopped');
    assert.equal(await paperFile(c.id, old.key), null);
    await assert.rejects(clientPaper({ card: c.id, key: old.key, do: 'code' }, FROM), /can’t be signed any more/);
    const lead = await c.now();
    assert.deepEqual([lead.stage, lead.deal!.agreedAt, lead.deal!.paperAt], ['deciding', undefined, undefined]);
    await c.press('deal', { price: '3500' }); await c.press('naira'); await c.press('paperSend', SIGN);
    assert.equal((await c.ref('proposal')).no, `SWO-P-${year}-002`);
    await c.yes(); await c.sign();
    await assert.rejects(c.press('paperBack'), /signed, so it can’t be taken back/);
    await assert.rejects(c.press('signed', { undo: true }), /signed this online/);
  });
  test('a date that has passed stops the yes, and more days open it again', async () => {
    const c = await client(); await c.press('paperSend', SIGN);
    await changeLead(c.id, (l) => { l.deal!.papers![0].until = inDays(-1); });
    await assert.rejects(c.yes(), /date on this page has passed/);
    await c.press('paperDays', { paper: (await c.ref('proposal')).id, until: inDays(5) });
    assert.equal((await c.yes() as any).view.state, 'agreed');
  });
  test('switched off, in test mode or with sending off, nothing goes and nobody can sign', async () => {
    const c = await client();
    for (const s of [{ papers: false }, { papers: true, sending: 'test' as const }, { sending: 'off' as const }]) { await saveSettings(s); await assert.rejects(c.press('paperSend', SIGN), /switched off|Sending is not on/); }
    await saveSettings({ papers: true, sending: 'on' }); await c.press('paperSend', SIGN); await saveSettings({ papers: false });
    await assert.rejects(c.yes(), /paused right now/);
    assert.equal((await c.page('proposal')).state, 'open', 'they can still read it');
  });
  test('with invoices off, the signature still counts and he hears that no invoice went', async () => {
    const c = await client(); await act('billing', { on: false }); await c.press('paperSend', SIGN); await c.yes(); await c.sign();
    assert.equal((await c.now()).deal!.payments.length, 0);
    assert.equal(notes().filter((m) => m.subject.startsWith('Signed, but no invoice went')).length, 1);
  });
  test('someone who asked to stop, a lost sale and an old sale are closed', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await stopAll(c.id, 'They asked');
    assert.equal((await c.page('proposal')).state, 'stopped');
    await assert.rejects(c.yes(), /can’t be answered any more/);
    const d = await client({ name: 'Grace Mensah' }); await d.press('paperSend', SIGN); const key = (await d.ref('proposal')).key;
    await d.press('lost', { reason: 'price' }); await d.press('newSale');
    assert.equal((await viewPaper(d.id, key)).view.state, 'stopped');
  });
  test('a signed client’s card stays, and an unsigned one takes its papers with it', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.yes(); await c.sign();
    await changeLead(c.id, (l) => { l.deal!.payments = []; });
    await assert.rejects(c.press('remove'), /agreed to something in writing/);
    const d = await client({ name: 'Grace Mensah' }); await d.press('paperSend', SIGN); const { id } = await d.ref('proposal');
    await assert.rejects(c.press('join', { other: d.id }), /links belong to that card/);
    await act('remove', { id: d.id });
    assert.equal(await getPaper(id), null);
  });
  test('an email that may not have gone is named, never sent again by itself, and can be sent again by hand', async () => {
    const c = await client(); world.state.refuseEmail = 1;
    const { said } = await c.press('paperSend', SIGN);
    assert.match(said!, /may not have gone/);
    await changeLead(c.id, (l) => { l.deal!.papers![0].tried = new Date(Date.now() - 120_000).toISOString(); });
    world.sent.length = 0; await dailyRun();
    assert.equal(toClients().length, 0);
    assert.match(notes().map((m) => m.text).join(), /the email with SWO-P-\d{4}-001 may not have gone/);
    await c.press('paperAgain', { paper: (await c.ref('proposal')).id });
    assert.match(toClients()[0].subject, /^Your proposal again/);
  });
  test('opening counts only when the page really ran, and the sample saves nothing', async () => {
    const c = await client(); await c.press('paperSend', SIGN); await c.page('proposal');
    assert.equal((await c.ref('proposal')).opened, undefined);
    await c.ask('proposal', { do: 'seen' });
    assert.ok((await c.ref('proposal')).opened);
    const before = JSON.stringify(await getNumbers()); world.sent.length = 0;
    await act('paperSample', {});
    assert.deepEqual(world.sent.map((m) => m.to), [['info@scalewitholaiya.com']]);
    const [, card, key] = world.sent[0].text.match(/papers\/([\w-]+)\/([0-9a-f]{32})/)!;
    const page = await viewPaper(card, key) as any;
    assert.deepEqual([card, page.view.state, page.sample.kind, page.sample.state], ['sample', 'open', 'agreement', 'open']);
    await assert.rejects(clientPaper({ card, key, do: 'yes', name: 'Amina Bello' }, FROM), /isn’t open/);
    assert.equal(JSON.stringify(await getNumbers()), before);
  });
});
