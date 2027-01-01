// The papers of the two pathways: the dental agreement, the general template, both audits and the free one. Every client is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { AGREE_FREE, TESTS, type Block } from '../../src/content/papers.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { draw, freeGiven, paperView } from '../../src/lib/leads/papers.ts';
import { exampleView, templateParts } from '../../src/lib/leads/paper-samples.ts';
import { clientPaper, viewPaper } from '../../src/lib/leads/paperwork.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { allLeads, getLead, getPaper, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(async () => {
  world.clear(); world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on', papers: true });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true });
  world.sent.length = 0;
});
const inDays = (n: number) => lagosDay(Date.now() + n * DAY), flat = (b: Block[]) => JSON.stringify(b);
const SIGN = { name: 'Ismail Olaiya', agree: true, by: { email: 'info@scalewitholaiya.com' } };
const BUILDS = ['starter', 'smaller', 'accelerator', 'transformation', 'site-crm'], SMALLS = ['audit', 'session-online', 'session-person', 'workshop-online', 'workshop-person', 'site-page', 'site-full', 'brand-small', 'brand-full'];
let n = 0;
async function client(path: 'dental' | 'general', service: string, plan: object = {}, name = 'Sara Haddad') {
  const { id } = await act('add', { pathway: path, name, email: name === 'Sara Haddad' ? `sara${++n}@example.com` : `${name.split(' ')[0].toLowerCase()}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  const press = async (a: string, b: object = {}) => { const got = await act(a, { id, ...b }) as any; return (got.lead ?? got) as Lead; };
  await press('deal', { service, currency: 'USD', startOn: inDays(20) }); await press('sheet', { sheet: { enquiries: 40, bought: 7, missed: 12, worth: 1500, software: 50 } });
  await press('paperPlan', { client: { legal: 'The Made Up Company', address: 'Made-up Road 1', role: 'Owner' }, plan: { told: 'Told.', tools: 'Two tools', keeper: 'Rana', handover: inDays(60), departments: 'sales', assistants: 'enquiries', systems: 'calendar', app: 'a page', when: ['a', 'b', 'c', 'd'], ready: inDays(30), siteBy: inDays(40), hosting: 40, ...plan } });
  return { id, press, now: async () => (await getLead(id))! };
}
const words = async (path: 'dental' | 'general', service: string) => { const d = draw(await (await client(path, service)).now()); assert.deepEqual(d.missing, [], service); return d.made.map((m) => flat(m.blocks) + (m.note ?? []).join(' ')).join('\n').replace(/WhatsApp Business|Business cards/g, ''); };

describe('the words of each pathway', () => {
  test('a practice never reads about customers, and another business never reads about patients, in any paper', async () => {
    for (const s of [...BUILDS, ...SMALLS]) {
      const d = await words('dental', s), g = await words('general', s);
      assert.doesNotMatch(d, /\bcustomers?\b|\bbusiness\b/i, `${s}, dental: ${d.match(/.{60}(\bcustomers?\b|\bbusiness\b).{30}/i)?.[0]}`);
      assert.doesNotMatch(g, /patient|practice|dentist|dental|braces|front desk/i, `${s}, general: ${g.match(/.{60}(patient|practice|dent|braces|front desk).{30}/i)?.[0]}`);
    }
  });
  test('both audits cost the same, and keep the same promise and the same guarantee', async () => {
    const [d, g] = [await words('dental', 'audit'), await words('general', 'audit')];
    for (const w of [d, g]) for (const x of ['$499', 'If we can’t show you at least $499 a month slipping away, you get your money back.', 'within 7 days of giving you the report', 'within 60 days of getting the report', 'Three replies, ready to use', 'Within 10 working days of our first working call']) assert.ok(w.includes(x), x);
    assert.match(d, /The Lost Patient Audit/); assert.match(g, /The Lost Customer Audit/); assert.match(g, /you’ll know where your customers slip away/);
  });
  test('what he typed stays exactly as he typed it, whatever it says', async () => {
    const c = await client('dental', 'starter', { told: 'Our customers ask about the business.' });
    assert.match(flat(draw(await c.now()).made[0].blocks), /Our customers ask about the business\./);
  });
});

describe('the two agreements', () => {
  const agree = async (path: 'dental' | 'general', service = 'starter', plan: object = {}) => { const d = draw(await (await client(path, service, plan)).now()); return { d, a: d.made.find((m) => m.kind === 'agreement')!, w: flat(d.made.find((m) => m.kind === 'agreement')!.blocks) }; };
  test('the dental one has its own parts about patients, and names no patient data that we keep', async () => {
    const { a, w } = await agree('dental');
    assert.equal(a.title, 'Dental agreement');
    for (const x of ['Your patients, and who cares for them', 'How the assistant behaves with a patient', 'Your patients’ details stay in your practice’s own accounts', 'We build and test with made-up patients only', 'When someone writes about pain, swelling, bleeding or an injury, it gives no advice', 'We never show, name or describe a patient']) assert.ok(w.includes(x), x);
    assert.doesNotMatch(w, /Nigeria Data Protection Act|Until the work ends, plus up to 30 days/);
  });
  test('nothing can be taken out of the dental one', async () => {
    const before = (await agree('dental')).w, later = (await agree('dental', 'starter', { cut: ['show', 'serious', 'tests', 'care'], extra: 'Something else' })).w;
    const plain = (s: string) => s.replace(/\d{1,2} \w+ 20\d\d|sara\d+@/g, '');
    assert.equal(plain(later), plain(before));
  });
  test('the template lets him take parts out, and every number and pointer still fits', async () => {
    const cut = ['tests', 'private', 'show', 'serious', 'control', 'care', 'ai'];
    for (const service of BUILDS) {
      const { d, a, w } = await agree('general', service, { cut, extra: 'We visit your showroom once.\nYou pay no travel.' });
      assert.deepEqual(d.missing, []);
      const heads = a.blocks.filter((b) => b.t === 'h2' && /^\d+\. /.test(b.text)).map((b) => (b as { text: string }).text);
      heads.forEach((h, i) => assert.ok(h.startsWith(`${i + 1}. `), h));
      for (const gone of ['Keeping things private', 'Showing the work', 'Ending because of a serious problem', 'Things nobody can control', 'The test sheet']) assert.ok(!w.includes(gone), gone);
      assert.equal(w.includes('How the AI behaves'), ['starter', 'accelerator', 'transformation'].includes(service), service);
      assert.ok(w.includes('What else we agreed') && w.includes('You pay no travel.') && w.includes('You tell us each result by email.'));
      const n = heads.findIndex((h) => h.includes('If we disagree')) + 1;
      assert.ok(w.includes(`clause ${n}.3 applies`) && a.blocks.some((b) => b.t === 'cl' && b.n === `${n}.3` && b.text.includes('International Chamber of Commerce')));
      const schedules = a.blocks.filter((b) => b.t === 'h1').map((b) => (b as { text: string }).text);
      assert.deepEqual(schedules, ['Schedule 1. The proposal', 'Schedule 2. Looking after your customers’ details']); assert.match(w, /customers’ details as Schedule 2 says/);
      assert.doesNotMatch(w, /\{[§S]|undefined|Schedule 0|section 0/);
    }
  });
  test('a part that protects someone always stays, even when it’s asked to go', async () => {
    const all = templateParts(templateParts().map((p) => p.key)), stays = all.filter((p) => p.stays).map((p) => p.key);
    for (const k of ['price', 'stopping', 'own', 'details', 'ai', 'disagree', 'commitment']) assert.ok(stays.includes(k), k);
    assert.ok(all.every((p) => Boolean(p.stays) !== p.out));
  });
  test('Monthly Care stays in while it is offered, and a later plan joins an agreement that never had its schedule', async () => {
    const { w } = await agree('general', 'starter', { cut: ['care'], care: 'essential', carePrice: 300 });
    assert.match(w, /Monthly Care/); assert.match(w, /The Weekly Tune-Up/);
    const c = await client('general', 'starter', { cut: ['care'] }); let lead = await c.now();
    lead.deal!.past.push({ sale: 1, service: 'starter', path: 'general', signedAt: new Date().toISOString(), plan: { cut: ['care'] } } as never); lead.deal!.sale = 2; lead.deal!.service = 'care'; lead.deal!.price = 100; lead.deal!.plan = { care: 'light' };
    const quote = flat(draw(lead).made[0].blocks);
    assert.match(quote, /It joins our agreement of/); assert.doesNotMatch(quote, /Schedule 4/);
  });
  test('a paper that has gone keeps its words when the card changes after it', async () => {
    const c = await client('general', 'starter'); let lead = await c.press('paperSend', SIGN);
    const ref = lead.deal!.papers!.find((p) => p.kind === 'agreement')!, text = (await getPaper(ref.id))!.text;
    await c.press('update', { change: { pathway: 'dental' } }); lead = await c.now();
    assert.equal((await getPaper(ref.id))!.text, text); assert.equal(lead.deal!.path, 'general');
    await assert.rejects(c.press('paperPlan', { plan: { cut: ['show'] } }), /have gone out/);
  });
  test('every one of them can be read in the admin before a client gets it', () => {
    for (const which of ['dental', 'general', 'free'] as const) { const v = exampleView(which) as any; assert.equal(v.state, 'draft'); assert.doesNotMatch(flat(v.blocks), /…|undefined|Nigeria, |naira/); }
    assert.equal(TESTS.starter.length, 10);
  });
});

describe('the free audit', () => {
  const free = async (name = 'Omar Nasser') => client('dental', 'audit-free', {}, name);
  test('its agreement says what is free, what we ask for, and who sees it first', async () => {
    const d = draw(await (await free()).now()), w = flat(d.made[0].blocks);
    assert.deepEqual(d.missing, []); assert.equal(d.made.length, 1); assert.equal(d.made[0].title, 'Free audit agreement');
    for (const x of ['You never get an invoice', 'Good or bad, in your own words', 'we say that the audit was free', 'We send you the exact words, numbers, pictures and video before we publish anything', 'We never show, name or describe a patient', 'within a week', 'Either of us can stop at any time']) assert.ok(w.includes(x), x);
    assert.doesNotMatch(w, /\$|money back\b(?! guarantee)/);
  });
  test('it is for dental practices only, and it has no price to change', async () => {
    await assert.rejects(client('general', 'audit-free'), /first dental practices/);
    const c = await free(); await assert.rejects(c.press('deal', { price: 100 }), /no price/);
  });
  test('from sending to signing: no invoice, no waiting for money, and both get a copy', async () => {
    const c = await free(); let lead = await c.press('paperSend', SIGN);
    assert.equal(lead.stage, 'proposal'); const ref = lead.deal!.papers![0]; assert.equal(ref.waits, undefined); assert.ok(ref.until);
    const mail = world.sent.find((m) => m.to.includes('omar@example.com'))!; assert.match(mail.subject, /^Your free audit/);
    const page = (await viewPaper(c.id, ref.key)).view as any; assert.equal(page.free, true); assert.equal(page.state, 'open');
    await clientPaper({ card: c.id, key: ref.key, do: 'code' }, {}); const code = world.sent.at(-1)!.subject.slice(0, 6);
    await clientPaper({ card: c.id, key: ref.key, do: 'sign', name: 'Omar Nasser', agree: true, ticks: { video: true }, hash: page.hash, code }, {});
    lead = await c.now();
    assert.equal(lead.stage, 'won'); assert.ok(lead.deal!.signedAt); assert.deepEqual(lead.deal!.payments, []); assert.deepEqual(lead.deal!.papers![0].signed!.ticks, { name: false, video: true });
    const paper = (await getPaper(ref.id))!; assert.equal(paper.theirs!.words, AGREE_FREE); assert.equal((paperView(lead, lead.deal!.papers![0], paper) as any).next.invoice, undefined);
    assert.ok(world.sent.some((m) => m.subject.startsWith('A free audit is yours to start'))); assert.ok(!world.sent.some((m) => /invoice/i.test(m.subject)));
  });
  test('the number he set is where they stop, and he can raise it', async () => {
    await act('settings', { freeAudits: 1 });
    await (await free('One Person')).press('paperSend', SIGN); assert.equal(freeGiven(await allLeads()), 1);
    const two = await free('Two Person'); await assert.rejects(two.press('paperSend', SIGN), /You’ve given 1 free audit, and 1 is the number you set/);
    await act('settings', { freeAudits: 20 }); assert.equal((await two.press('paperSend', SIGN)).stage, 'proposal');
    await two.press('paperBack'); assert.equal(freeGiven(await allLeads()), 1);
    await assert.rejects(act('settings', { freeAudits: 'many' }), /whole number/);
  });
});
