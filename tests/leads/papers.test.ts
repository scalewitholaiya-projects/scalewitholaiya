// Proposals, agreements and signatures: the approved words, the order things happen in, and everything that must never happen. Every person here is made up.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { AGREE, OUR_AGREE, PEN_YES, SCOPE, SIGN_LINE, STAGES_OF, TESTS, YES_WORDS, type Block } from '../../src/content/papers.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { lineUp } from '../../src/lib/leads/invoice.ts';
import { draw } from '../../src/lib/leads/papers.ts';
import { paperPdf } from '../../src/lib/leads/paper-pdf.ts';
import { clientPaper, paperFile, viewPaper } from '../../src/lib/leads/paperwork.ts';
import { SCAN, scanPieces } from '../../src/lib/leads/scan-rules.ts';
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
async function client(o: { name?: string; service?: string; currency?: string; plan?: object; more?: object; path?: 'dental' | 'general' } = {}) {
  const { name = 'Amina Bello', service = 'starter', currency = 'NGN' } = o, email = `${name.split(' ')[0].toLowerCase()}@example.com`;
  const { id } = await act('add', { pathway: o.path ?? 'dental', name, email, source: 'Event', contact: 'talk' }) as Lead;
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
    const c = await client({ path: 'general' }), [first, agree] = draw(await c.now()).made, words = flat(agree.blocks);
    for (const line of ['or in the 7 days after final handover, we’ll fix it at no extra cost', 'finally settled under the Rules of Arbitration of the International Chamber of Commerce', 'The place of arbitration is Lagos, Nigeria', 'We may each sign electronically and on separate copies.', 'An empty box means no.', 'Nigeria Data Protection Act 2023', 'tell you within 24 hours']) assert.ok(words.includes(line), line);
    assert.equal(agree.blocks.filter((b) => b.t === 'h2' && /^\d+\. /.test(b.text)).length, 18);
    assert.ok(agree.blocks.some((b) => b.t === 'cl' && b.n === '17.3' && b.text.includes('International Chamber of Commerce')));
    assert.ok(agree.blocks.some((b) => b.t === 'cl' && b.n === '7.1' && b.text.includes('7 days')));
    assert.doesNotMatch(words, /30 days after|Paystack/);
    // The whole proposal is inside it as Schedule 1, without the part that asks for a yes.
    const inside = first.blocks.filter((b) => b.t !== 'box').map((b) => flat([{ ...b, page: undefined } as Block]));
    const kept = new Set(agree.blocks.map((b) => flat([{ ...b, page: undefined } as Block])));
    assert.deepEqual(inside.filter((b) => !kept.has(b)), []);
    assert.deepEqual([TESTS.starter.length, TESTS.accelerator.length, TESTS.transformation.length, SCOPE.accelerator.length], [10, 21, 21, 17]);
  });
  test('Schedule 3 says when the work ends, and that Meta’s AI is the client’s own choice, in every build', async () => {
    for (const service of ['smaller', 'starter', 'accelerator', 'transformation'] as const) {
      const c = await client({ name: `${service} Person`, service, currency: 'USD', path: 'general' });
      const { blocks } = draw(await c.now()).made.find((m) => m.kind === 'agreement')!, from = blocks.findIndex((b) => b.t === 'h1' && b.text.startsWith('Schedule 3.'));
      const rows = (blocks[from + 2] as any).rows.map((r: string[]) => r.join(': '));
      assert.ok(rows.includes('When the work ends: The work ends 7 days after final handover, or when the last fix reported in that time is finished, or when Monthly Care stops, whichever is latest'), service);
      assert.ok(rows.includes('Meta’s AI: If you use Meta’s AI on your own WhatsApp, that’s your choice. It isn’t part of our service'), service);
      assert.ok(rows.includes('How long: Until the work ends, plus up to 30 days. After that, only you hold them'), service);
    }
  });
  test('an audit that was paid for comes off the total, the first payment and the stages', async () => {
    const c = await client({ currency: 'USD' }); await c.press('deal', { auditPaid: true });
    const words = flat(draw(await c.now()).made[0].blocks);
    for (const x of ['$1,108.00', '$1,607.00', '$2,715.00', '$543.00', '$814.50']) assert.ok(words.includes(x), x);
  });
  test('no paper mentions VAT, and each one says the price is the whole price', async () => {
    for (const service of ['starter', 'accelerator', 'transformation', 'audit', 'session-online', 'workshop-person'] as const) for (const currency of ['NGN', 'USD']) {
      const c = await client({ name: `${service}${currency} Person`, service, currency });
      const { made } = draw(await c.now());
      assert.ok(made.length);
      for (const m of made) { const words = flat(m.blocks); assert.doesNotMatch(words, /\bVAT\b|value.added tax/i, service); assert.match(words, /[Oo]ur whole price/, service); }
      const agree = made.find((m) => m.kind === 'agreement');
      if (agree) assert.ok(agree.blocks.some((b) => b.t === 'cl' && b.n === (currency === 'NGN' ? '4.3' : '4.2') && b.text === 'The price in the main details is our whole price for the work. We won’t add a tax later that we didn’t tell you about, unless the law changes.'));
    }
  });
  test('it names what is still missing, and nothing goes until it is there', async () => {
    const c = await client({ plan: { told: '', keeper: '' } });
    assert.deepEqual(draw(await c.now()).missing, ['what they told you, in two or three sentences', 'who will look after the system']);
    await assert.rejects(c.press('paperSend', SIGN), /Still needed: what they told you/);
    assert.equal(world.sent.length, 0);
  });
  test('a paper that has gone out keeps its own words, number and fingerprint when the wording changes', async () => {
    const c = await client(); await c.press('paperSend', SIGN);
    // As it was sent before this change: other words, with their own fingerprint, already on the card.
    const was = 'The main details say whether VAT is added. We won’t add a tax later that we didn’t tell you about, unless the law changes.', ids: string[] = [];
    for (const kind of ['proposal', 'agreement']) {
      const { id } = await c.ref(kind), doc = world.docs.get(`/crmPapers/${id}`)!; ids.push(id);
      const words = doc.fields.text.stringValue.replace(/The price in the main details is our whole price for the work\. We won’t add a tax later that we didn’t tell you about, unless the law changes\./, was).replaceAll('**Our whole price.** The total above is all you pay us for this work.', '**Tax.** No VAT is added to this price.');
      doc.fields.text.stringValue = words;
      const print = createHash('sha256').update(words).digest('hex'); doc.fields.hash.stringValue = print;
      if (doc.fields.ours) doc.fields.ours.mapValue.fields.hash.stringValue = print;
    }
    const before = await Promise.all(ids.map(getPaper));
    await c.yes(); await c.sign();
    const after = await Promise.all(ids.map(getPaper));
    assert.deepEqual(after.map((p) => [p!.no, p!.text, p!.hash]), before.map((p) => [p!.no, p!.text, p!.hash]));
    assert.equal(after[1]!.theirs!.hash, before[1]!.hash);
    assert.ok(flat((await c.page('agreement')).blocks).includes(was));
    assert.ok(flat((await c.page('proposal')).blocks).includes('No VAT is added'));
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
    assert.match(lineUp(await c.now(), { start: 'sent', days: 7 })[0].when, /once they sign the agreement$/);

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
    assert.deepEqual([p.yes!.words, quote.yes!.words, a.theirs!.words, a.ours!.words], [YES_WORDS.proposal, [YES_WORDS.quotation, ...JSON.parse(quote.text).note].join(' '), AGREE, OUR_AGREE]);
    assert.equal(new Set([YES_WORDS.proposal, YES_WORDS.quotation, AGREE, OUR_AGREE]).size, 4);
    // The pages print those same constants beside the button or box, and never a copy typed by hand.
    const page = readFileSync('src/components/paper/PaperPage.tsx', 'utf8'), admin = readFileSync('src/components/paper/PapersPanel.tsx', 'utf8');
    assert.ok(page.includes("{YES_WORDS[quote ? 'quotation' : 'proposal']}</p>") && page.includes('<Means title="What your yes means" note={view.note} />') && page.includes('onChange={setAgree}>{view.free ? AGREE_FREE : AGREE}</TickBox>') && admin.includes('<span>{OUR_AGREE}</span>'));
    for (const source of [page, admin]) assert.doesNotMatch(source, /I’ve read this agreement and its schedules|I accept this quotation/);
  });
  test('a quotation needs no agreement, and its invoice follows the yes, travel included', async () => {
    const c = await client({ service: 'workshop-person', currency: 'USD', plan: { ready: 'Thursday 4 March 2027, 10 AM', siteBy: inDays(40), hosting: '60', travelFor: 'Ismail, Lagos to Ibadan and back', travelCost: '120' } });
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
    await assert.rejects(c.press('signed', { undo: true }), /signature is on record/);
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

/** Made-up files with the first bytes of a real PDF or photo. */
const pdf = (size: number) => Buffer.concat([Buffer.from('%PDF-1.4 made up '), Buffer.alloc(size - 17, 7)]), jpg = (size: number) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(size - 4, 3)]);
type C = Awaited<ReturnType<typeof client>>;
/** Sends files the way the page does: say what is coming, send every piece, say it's done. */
async function send(files: Buffer[], step: (s: 'start' | 'piece' | 'done', b: object) => Promise<any>, skip = -1) {
  const { set } = await step('start', { files: files.map((f, i) => ({ name: `page ${i + 1}.pdf`, size: f.length })) });
  let k = 0;
  for (const [file, f] of files.entries()) for (let n = 0; n < scanPieces(f.length); n++) if (k++ !== skip) await step('piece', { set, file, n, data: f.subarray(n * SCAN.piece, (n + 1) * SCAN.piece).toString('base64') });
  return step('done', { set });
}
const asClient = (c: C, kind = 'agreement') => (s: string, b: object) => c.ask(kind, { ...b, do: { start: 'scan', piece: 'piece', done: 'scanned' }[s] });
const asIsmail = async (c: C, kind = 'agreement') => { const paper = (await c.ref(kind)).id; return (s: string, b: object) => act({ start: 'penStart', piece: 'penPiece', done: 'penDone' }[s]!, { id: c.id, paper, ...b }) as Promise<any>; };
const record = async (c: C, more: object = {}, kind = 'agreement') => c.press('penRecord', { paper: (await c.ref(kind)).id, name: 'Amina Bello', on: today, came: 'scan', checked: true, by: { email: 'info@scalewitholaiya.com' }, ...more });
const pieces = () => [...world.docs.keys()].filter((k) => k.startsWith('/crmFiles/'));

describe('signing on paper', () => {
  const atAgreement = async () => { const c = await client(); await c.press('paperSend', SIGN); await c.yes(); return c; };
  test('they choose paper, send it back, Ismail checks it, and then everything follows as it does online', async () => {
    const c = await atAgreement(); world.sent.length = 0;
    const chose = await c.ask('agreement', { do: 'pen' }) as any;
    assert.equal(chose.view.state, 'open'); assert.ok(chose.view.pen.at);
    const print = toClients()[0] as any;
    assert.equal(print.subject, `Your agreement to sign on paper, SWO-A-${year}-001`);
    assert.equal(print.attachments[0].filename, `Paper copy SWO-A-${year}-001.pdf`);
    assert.match(notes()[0].subject, /^They chose paper/);
    await c.ask('agreement', { do: 'pen' });
    assert.equal(world.sent.length, 2, 'a second press sends nothing');

    const scan = [pdf(SCAN.piece + 5000), jpg(9000)];
    const back = await send(scan, asClient(c) as any);
    assert.ok(back.view.pen.sent);
    assert.equal((await c.now()).deal!.signedAt, undefined, 'nothing counts before Ismail has looked');
    assert.equal((await c.now()).deal!.payments.length, 0);
    assert.match(notes().at(-1)!.subject, /^Signed on paper, for you to check/);
    const kept = await act('penSee', { id: c.id, paper: (await c.ref('agreement')).id }) as any;
    assert.deepEqual(kept.files.map((f: any) => [f.type, f.size, f.hash]), scan.map((b, i) => [['application/pdf', 'image/jpeg'][i], b.length, createHash('sha256').update(b).digest('hex')]));

    const { said } = await record(c, { ticks: { pictures: true, made: true }, mine: today });
    assert.match(said!, /signed copy of SWO-A-\d{4}-001 has gone.*Invoice SWO-\d{4}-001/);
    const lead = await c.now(), r = await c.ref('agreement'), a = (await getPaper(r.id))!;
    assert.deepEqual([r.signed!.pen, r.signed!.ticks], [today, { name: false, pictures: true, results: false }]);
    assert.deepEqual([a.theirs!.name, a.theirs!.pen!.on, a.theirs!.pen!.files!.length, a.theirs!.hash === a.hash, a.theirs!.words, a.theirs!.ip], ['Amina Bello', today, 2, true, SIGN_LINE, undefined]);
    assert.match(a.theirs!.how, /Signed a printed copy by hand.*as a scan or photos.*Ismail Olaiya checked it and recorded it, signed in to the company’s own admin as info@scalewitholaiya\.com$/);
    assert.equal(a.ours!.pen!.on, today);
    assert.equal(lead.deal!.payments[0].bill!.no, `SWO-${year}-001`);
    const copy = toClients().find((m) => m.subject.startsWith('Your signed agreement')) as any;
    assert.deepEqual(copy.attachments.map((x: any) => x.filename), [`Signed agreement SWO-A-${year}-001.pdf`, `Signed by hand SWO-A-${year}-001, 1.pdf`, `Signed by hand SWO-A-${year}-001, 2.jpg`]);
    assert.ok(Buffer.from(copy.attachments[1].content, 'base64').equals(scan[0]), 'the scan arrives whole');
    const page = await c.page('agreement');
    assert.deepEqual([page.state, page.theirs.pen], ['signed', { on: today }]);
    const count = toClients().length; await dailyRun(); await dailyRun();
    assert.equal(toClients().length, count, 'the daily run sends none of it again');
    await assert.rejects(record(c), /waits for a signature/);
    await assert.rejects(c.press('paperBack'), /signed, so it can’t be taken back/);
  });
  test('Ismail can choose it for them, and record the paper itself with no scan', async () => {
    const c = await atAgreement(); await c.press('penWant', { paper: (await c.ref('agreement')).id });
    assert.match(toClients().at(-1)!.subject, /to sign on paper/);
    await assert.rejects(record(c), /Add the scan or photos first/);
    await record(c, { came: 'paper' });
    assert.equal((await c.now()).deal!.payments.length, 1);
    assert.match((await getPaper((await c.ref('agreement')).id))!.theirs!.how, /as the paper itself/);
  });
  test('a quotation can be signed on paper too, and its invoice follows', async () => {
    const c = await client({ service: 'audit', currency: 'USD', plan: { ready: inDays(15) } }); await c.press('paperSend', {});
    await c.ask('quotation', { do: 'pen' }); await send([pdf(4000)], asClient(c, 'quotation') as any);
    assert.equal((await c.now()).deal!.agreedAt, undefined);
    await record(c, {}, 'quotation');
    const lead = await c.now(), q = (await getPaper((await c.ref('quotation')).id))!;
    assert.deepEqual([lead.deal!.payments[0].amount, lead.deal!.papers![0].yes!.by], [499, 'paper']);
    assert.equal(q.yes!.words, [PEN_YES, ...JSON.parse(q.text).note].join(' '));
  });
  test('it is recorded only when he has checked it, with the right name and a day that can be true', async () => {
    const c = await atAgreement(); await c.ask('agreement', { do: 'pen' }); await send([pdf(4000)], asClient(c) as any);
    for (const [b, why] of [[{ checked: false }, /check the signed copy first/], [{ name: 'Someone Else' }, /for Amina Bello to sign/], [{ on: inDays(1) }, /Check the day they signed/], [{ on: inDays(-3) }, /Check the day they signed/], [{ on: '' }, /Check the day/], [{ mine: inDays(2) }, /Check the day you signed/], [{ came: 'email' }, /how the signed copy reached you/]] as const) await assert.rejects(record(c, b), why);
    assert.equal((await c.now()).deal!.signedAt, undefined);
    // A client can't record it for themselves.
    await assert.rejects(c.ask('agreement', { do: 'penRecord', name: 'Amina Bello', checked: true, came: 'scan', on: today }), /not something this page can do/);
  });
  test('they can still sign online after choosing paper, and only one of the two counts', async () => {
    const c = await atAgreement(); await c.ask('agreement', { do: 'pen' }); await c.sign();
    assert.equal((await c.ref('agreement')).signed!.pen, undefined);
    await assert.rejects(record(c, { came: 'paper' }), /waits for a signature/);
    await assert.rejects(c.ask('agreement', { do: 'pen' }), /can’t be answered any more/);
    assert.equal((await c.now()).deal!.payments.length, 1);
  });
  test('only a whole PDF, JPG or PNG that is not too big is kept, and never without end', async () => {
    const c = await atAgreement(); await c.ask('agreement', { do: 'pen' }); const step = asClient(c) as any;
    await assert.rejects(send([Buffer.from('<html><script>alert(1)</script></html>'.repeat(9))], step), /isn’t a PDF, a JPG or a PNG/);
    await assert.rejects(send([pdf(SCAN.piece * 2)], step, 1), /didn’t arrive/);
    await assert.rejects(step('start', { files: [{ name: 'x', size: SCAN.most + 1 }] }), /too big/);
    await assert.rejects(step('start', { files: [] }), /Choose the scan/);
    const { set } = await step('start', { files: [{ name: 'x', size: 5000 }] });
    for (const b of [{ set, file: 0, n: 1, data: 'AAAA' }, { set, file: 1, n: 0, data: 'AAAA' }, { set: 'other', file: 0, n: 0, data: 'AAAA' }, { set, file: 0, n: 0, data: 'AAAA' }]) await assert.rejects(step('piece', b));
    assert.equal((await c.ref('agreement')).pen!.sent, undefined);
    await send([pdf(4000)], step); await send([pdf(5000)], step);
    assert.equal(pieces().length, 1, 'a better copy takes the old one’s place');
    for (let i = 0; i < 3; i++) await send([pdf(4000)], step).catch(() => undefined);
    await assert.rejects(send([pdf(4000)], step), /sent this a few times already/);
  });
  test('a scan opens for nobody but Ismail, stays off the client’s page, and goes with an unsigned card', async () => {
    const c = await atAgreement(), other = await client({ name: 'Grace Mensah' }); await c.ask('agreement', { do: 'pen' }); await send([pdf(4000)], asClient(c) as any);
    const paper = (await c.ref('agreement')).id;
    assert.equal(JSON.stringify(await c.page('agreement')).includes('hash":"' + createHash('sha256').update(pdf(4000)).digest('hex')), false);
    await assert.rejects(act('penSee', { id: other.id, paper }), /not on this card/);
    await assert.rejects(act('penStart', { id: other.id, paper, files: [{ name: 'x', size: 500 }] }), /isn’t waiting/);
    assert.equal(pieces().length, 1);
    await act('remove', { id: c.id });
    assert.equal(pieces().length, 0);
  });
  test('the biggest scan allowed fits the free plans: small requests, small records, one email under the limit', async () => {
    const c = await atAgreement(), big = pdf(SCAN.most); await c.ask('agreement', { do: 'pen' });
    let most = 0;
    await send([big], ((s: string, b: object) => { most = Math.max(most, JSON.stringify(b).length); return asClient(c)(s as any, b); }) as any);
    assert.ok(most < 699_000, 'the page’s own limit, far under the 4.5 MB the host allows');
    assert.equal(pieces().length, scanPieces(SCAN.most));
    assert.ok(pieces().every((k) => Buffer.from(world.docs.get(k)!.fields.data.bytesValue, 'base64').length <= SCAN.piece), 'each record is under half of the 1 MiB the database allows');
    const paper = (await c.ref('agreement')).id, seen = await act('penSee', { id: c.id, paper, file: 0, n: 0 });
    assert.ok(JSON.stringify(seen).length < 699_000);
    world.sent.length = 0; await record(c, { mine: today });
    const copy = toClients().find((m) => m.subject.startsWith('Your signed agreement')) as any;
    assert.ok(Buffer.from(copy.attachments[1].content, 'base64').equals(big));
    assert.ok(JSON.stringify(copy).length < 18_000_000, 'well under the 40 MB the email service takes, and what common mailboxes take');
  });
  test('a proposal has nothing to sign, a waiting agreement can’t be chosen yet, and the morning email names a copy to check', async () => {
    const c = await client(); await c.press('paperSend', SIGN);
    await assert.rejects(c.ask('proposal', { do: 'pen' }), /needs no signature/);
    await assert.rejects(c.press('penWant', { paper: (await c.ref('agreement')).id }), /once they say yes/);
    const key = (await c.ref('proposal')).key; assert.equal(await paperFile(c.id, key, true), null);
    await c.yes(); await c.ask('agreement', { do: 'pen' }); await send([pdf(4000)], await asIsmail(c) as any);
    const a = await c.ref('agreement'); assert.match((await paperFile(c.id, a.key, true))!.name, /^Paper copy/);
    world.sent.length = 0; await dailyRun();
    assert.match(notes().map((m) => m.text).join(), /a signed copy of SWO-A-\d{4}-001 has come back\. Check it and record it/);
    await saveSettings({ papers: false });
    await assert.rejects(c.ask('agreement', { do: 'scan', files: [{ name: 'x', size: 500 }] }), /paused right now/);
  });
});

describe('a quotation in plain words, with every cost on it', () => {
  test('the note says what a yes means, and it is the same on the page, in the email and in the record', async () => {
    const P = { ready: 'Thursday 4 March 2027, 10 AM', siteBy: inDays(40), hosting: '60' };
    for (const [service, late] of [['session-online', /less than 48 hours/], ['workshop-online', /less than 7 days/], ['audit', /first working call has happened, there’s no refund/]] as const) {
      const c = await client({ name: `${service} Person`, service, currency: 'USD', plan: { ...P, ...(service === 'audit' && { ready: inDays(15) }) } }); await c.press('paperSend', {});
      const note = (await c.page('quotation')).note as string[], total = { 'session-online': '$99.99', 'workshop-online': '$1,299.99', audit: '$499.00' }[service];
      assert.match(note[0], /firm agreement/); assert.ok(note[1].includes(`You’ll owe ${total}`), note[1]); assert.match(note[2], late); assert.match(note[3], /If you’re not sure yet/);
      assert.ok(toClients().at(-1)!.text.includes(`What your yes means: ${note.join(' ')}`));
      await c.yes('quotation');
      const p = (await getPaper((await c.ref('quotation')).id))!;
      assert.equal(p.yes!.words, [YES_WORDS.quotation, ...note].join(' '));
      assert.equal(p.hash, createHash('sha256').update(p.text).digest('hex')); assert.ok(p.text.includes(note[2]), 'the fingerprint covers the note');
    }
  });
  test('every other cost is named, and one that is missing stops it from going', async () => {
    const c = await client({ service: 'workshop-person', currency: 'USD', plan: { ready: 'Thursday 4 March 2027, 10 AM', siteBy: inDays(40), extraFor: 'Room for the day' } });
    assert.deepEqual(draw(await c.now()).missing, ['what a web address and hosting cost a year', 'both the other cost and its amount']);
    await c.press('paperPlan', { plan: { hosting: '60', extraCost: '150', buy: 'ChatGPT Plus, $20 a month for each person' } });
    const words = flat(draw(await c.now()).made[0].blocks);
    for (const x of ['What else you could pay', 'ChatGPT Plus, $20 a month for each person', 'About $60.00 a year', 'Our travel', 'Room for the day', '$150.00', '$1,949.99', 'Your own bank', 'The total above is all you pay us for this work']) assert.ok(words.includes(x), x);
    await c.press('paperSend', {}); await c.yes('quotation');
    assert.equal((await c.now()).deal!.payments[0].amount, 1949.99);
    const s = await client({ name: 'Grace Mensah', service: 'session-online', plan: { ready: 'Friday, 2 PM' } });
    assert.match(flat(draw(await s.now()).made[0].blocks), /None\. You don’t need to buy any for this work/);
  });
});
