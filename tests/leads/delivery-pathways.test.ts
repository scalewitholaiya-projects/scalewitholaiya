// The work after the yes, and the numbers, for the two pathways: projects, Monthly Care, After the Work, and dental and general counted apart. Everyone is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { checklistFor, CHECKLIST } from '../../src/content/care.ts';
import { ANSWERS, questionsFor, stepsFor, STEPS, topicsFor } from '../../src/content/project.ts';
import { testsFor, type Build } from '../../src/content/papers.ts';
import { introMessage, pointsFor, reviewMessage, WAS_FREE } from '../../src/content/results.ts';
import { FREE_AUDIT } from '../../src/content/sales.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { numbersOf, recordsOf } from '../../src/lib/leads/business.ts';
import { sideLines, fridayNote, lastSeven } from '../../src/lib/leads/friday.ts';
import { incomeOf } from '../../src/lib/leads/income.ts';
import { askWords, resultLooks, reviewsDue, storyBlocks, underName } from '../../src/lib/leads/results-plan.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { sidesOf } from '../../src/lib/leads/sides.ts';
import { allLeads, changeLead, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, Proof } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(async () => {
  world.clear(); world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on', papers: false });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true });
  world.sent.length = 0;
});
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY), BUILDS: Build[] = ['starter', 'smaller', 'accelerator', 'transformation', 'site-crm'];
const PATIENT = /patient|practice|dentist|dental|braces|aligner|implant|gum|front desk/i, CUSTOMER = /\bcustomers?\b/i;
let n = 0;
async function client(pathway: 'dental' | 'general', service: string, { pay = true, start = false } = {}) {
  const { id } = await act('add', { pathway, name: 'Sara Haddad', email: `sara${++n}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Made Up Company'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead }; return got.lead ?? got; };
  await press('deal', { service, currency: 'USD', startOn: today });
  await press('proposalSent', { holdsUntil: inDays(10) }); await press('agreed'); if (!['session-online', 'audit'].includes(service)) await press('paperSent');
  await press('signed').catch(() => undefined);
  if (pay) { const p = (await getLead(id))!.deal!.payments[0]; if (p) await press('payByHand', { pay: p.id, amount: p.amount, on: today }); }
  if (start) await press('workStart');
  return { id, press, now: async () => (await getLead(id))! };
}

describe('the delivery words', () => {
  test('the steps, tests and questions of a project speak about the right people', () => {
    for (const s of BUILDS) {
      assert.deepEqual(stepsFor(s, 'general').map((x) => [x.key]), STEPS[s].map((x) => [x.key]), 'the same steps, so the dates never change');
      assert.doesNotMatch(JSON.stringify(stepsFor(s, 'general')), PATIENT, s); assert.doesNotMatch(JSON.stringify(testsFor(s, 'general')), PATIENT, s);
      assert.doesNotMatch(JSON.stringify(stepsFor(s, 'dental')), CUSTOMER, s); assert.doesNotMatch(JSON.stringify(testsFor(s, 'dental')), CUSTOMER, s);
    }
    assert.doesNotMatch(JSON.stringify(questionsFor('general')), PATIENT); assert.doesNotMatch(JSON.stringify(questionsFor('dental')), CUSTOMER);
    assert.ok(questionsFor('dental').length <= ANSWERS.starter && questionsFor('general').length <= ANSWERS.starter);
    assert.ok(topicsFor('dental').includes('Urgent')); assert.ok(!topicsFor('general').includes('Urgent'));
  });
  test('a project keeps the pathway its papers went out with', async () => {
    const c = await client('general', 'starter', { start: true }); let l = await c.now();
    assert.equal(l.deal!.work!.path, 'general'); assert.doesNotMatch(JSON.stringify(l.deal!.work), PATIENT);
    await c.press('pathway', { pathway: 'dental' }).catch(() => undefined); l = await c.now(); assert.equal(l.deal!.work!.path, 'general');
    const d = await client('dental', 'starter', { start: true }); assert.match(JSON.stringify((await d.now()).deal!.work), /braces/);
  });
  test('the care check has the same number of steps for both', () => {
    assert.equal(checklistFor('general').length, CHECKLIST.length); assert.doesNotMatch(checklistFor('general').join(' '), PATIENT); assert.doesNotMatch(checklistFor('dental').join(' '), CUSTOMER);
  });
  test('each pathway sends its friends to its own free check', () => {
    assert.match(introMessage('Sara', 'dental').email, /lost-patient-check/); assert.match(introMessage('Sara', 'general').email, /lost-customer-check/); assert.doesNotMatch(introMessage('Sara', 'general').email, PATIENT);
    assert.doesNotMatch(JSON.stringify(pointsFor('general')), PATIENT); assert.match(JSON.stringify(pointsFor('dental')), /dental practice/);
  });
});

describe('a free audit after the work', () => {
  const proof = (o: Partial<Proof> = {}) => ({ id: 'p', name: 'Sara Haddad', business: 'Palm Smile Dental', words: 'It showed us a lot.', bought: FREE_AUDIT, year: '2027', where: ['site'], ...o }) as Proof;
  test('wherever the words of a free client show, they say the audit was free', () => {
    assert.ok(underName(proof()).includes(WAS_FREE)); assert.ok(!underName(proof({ bought: 'The Lost Patient Audit' })).includes(WAS_FREE));
    assert.ok(askWords({ name: 'Sara Haddad' } as Lead, proof()).email.includes(WAS_FREE)); assert.match(JSON.stringify(storyBlocks(proof({ story: { who: 'A practice' } as Proof['story'] }))), /free/i);
  });
  test('the review is asked for honestly, and never for praise', () => {
    const w = reviewMessage('Sara', true).email; assert.match(w, /honest review, good or bad/); assert.doesNotMatch(w, /five stars?|positive|great|love/i);
  });
  test('it shows as a job to do until the review is written down, and is never a sale', async () => {
    const { id } = await act('add', { pathway: 'dental', name: 'Sara Haddad', email: 'sara@example.com', source: 'Event', contact: 'talk' }) as Lead;
    await changeLead(id, (l) => { l.stage = 'won'; l.deal = { ...(l.deal ?? { sale: 1, payments: [], past: [], doubts: [] }), sale: 1, service: 'audit-free', price: 0, currency: 'USD', path: 'dental', agreedAt: new Date().toISOString(), signedAt: new Date().toISOString(), wonAt: new Date().toISOString(), plan: { ready: inDays(2) }, called: FREE_AUDIT } as unknown as Lead['deal']; });
    const all = await allLeads(), s = numbersOf(all, recordsOf({}));
    assert.equal(s.won, 0); assert.deepEqual([s.sides[0].free, s.sides[0].won, s.sides[0].audits], [1, 0, 0]);
    assert.ok(reviewsDue(all, Date.now() + 40 * DAY).length); assert.ok(resultLooks(all, Date.now() + 40 * DAY).some((l) => /review/.test(l.text)));
    await act('proofNew', { id, kind: 'review' });
    const one = async () => (await getLead(id))!.proofs![0]; assert.equal((await one()).bought, FREE_AUDIT);
    await assert.rejects(act('proofSet', { id, proof: (await one()).id, set: { bought: 'The Lost Patient Audit' } }), /only the free audit/);
    await act('proofSet', { id, proof: (await one()).id, set: { words: 'It showed us a lot.' } });
    assert.equal((await one()).bought, FREE_AUDIT); assert.equal(reviewsDue(await allLeads(), Date.now() + 40 * DAY).length, 0);
  });
});

describe('the numbers, side by side', () => {
  test('leads, calls, audits, sales and money are each counted once, under their own pathway', async () => {
    const d = await client('dental', 'audit'), g = await client('general', 'audit'); await client('general', 'starter');
    for (const c of [d, g]) await changeLead(c.id, (l) => { l.history.push({ at: new Date().toISOString(), kind: 'call', text: 'The Growth Call took place' } as Lead['history'][0]); });
    const old = await act('add', { pathway: 'dental', name: 'Old Card', email: 'old@example.com', source: 'Event' }) as Lead; await changeLead(old.id, (l) => { delete l.pathway; });
    const all = await allLeads(), s = numbersOf(all, recordsOf({})), [dental, general, none] = s.sides;
    assert.deepEqual([dental.leads, dental.calls, dental.audits, dental.won, dental.received.usd], [1, 1, 1, 1, 499]);
    assert.deepEqual([general.leads, general.calls, general.audits, general.won], [2, 1, 1, 2]); assert.deepEqual([none.leads, none.won, none.received.usd], [1, 0, 0]);
    const add = (f: (x: typeof dental) => number) => s.sides.reduce((n, x) => n + f(x), 0);
    assert.deepEqual([add((x) => x.leads), add((x) => x.calls), add((x) => x.won), add((x) => x.received.usd)], [s.leads.count, s.calls, s.won, s.received.usd], 'the parts add up to the whole');
    assert.ok(s.needs.some((x) => /1 person isn’t on either side yet/.test(x.text) && x.go.endsWith('/sort')));
    const i = incomeOf(all, 'USD'); assert.equal(i.sides.reduce((n, x) => n + x.sum, 0), i.months.reduce((n, m) => n + m.care + m.other - m.back, 0)); assert.equal(i.sides[0].sum, 499);
  });
  test('money from an older sale stays with that sale’s pathway, even on a card that changed', () => {
    const at = new Date().toISOString(), pay = (sale: number, amount: number) => ({ id: `${sale}`, sale, service: 'audit', amount, currency: 'USD', status: 'paid', paid: { at, amount } });
    const l = { id: 'x', name: 'A B', pathway: 'general', createdAt: at, history: [], tools: {}, source: { first: '', latest: '' }, business: {}, deal: { sale: 2, service: 'session-online', path: 'general', payments: [pay(1, 499), pay(2, 75)], past: [{ sale: 1, service: 'audit', path: 'dental', wonAt: at }] } } as unknown as Lead;
    const [d, g] = sidesOf([l], () => true); assert.deepEqual([d.received.usd, d.audits, d.leads], [499, 1, 0]); assert.deepEqual([g.received.usd, g.leads], [75, 1]);
  });
  test('the Friday email gives each pathway its own line, and hides “not set” when there is none', async () => {
    await client('dental', 'audit');
    const note = fridayNote(await allLeads(), recordsOf({}), Date.now() + DAY).lines;
    for (const name of ['Dental practices: 1 lead, 0 calls, 1 paid audit, 1 sale, $499', 'Every other business: 0 leads, 0 calls, 0 paid audits, 0 sales, $0']) assert.ok(note.includes(name), name);
    assert.ok(!note.some((x) => x.startsWith('Not sorted yet')));
    assert.equal(sideLines(lastSeven([], Date.now()).sides).length, 2);
  });
});
