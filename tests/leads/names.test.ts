// The names chosen on Dec 31, 2026: the same one on the pages, in the admin and on new papers, while anything that went out before keeps the name it had. Every person here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import type { Block } from '../../src/content/papers.ts';
import { CARE } from '../../src/content/papers.ts';
import { OLD_CARE_NAMES, OLD_NAMES, PACKAGE_NAMES, SITE_NAMES, bare, mid } from '../../src/content/names.ts';
import { carePlans, comparison, packages, pricingFaqs, startSmall } from '../../src/content/pricing.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { services } from '../../src/content/services.ts';
import { clientPrices, discountRule, offers, websiteFaqs } from '../../src/content/websites.ts';
import { careMessages } from '../../src/content/care.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { caresOf } from '../../src/lib/leads/care-plan.ts';
import { offOf, saleName, split } from '../../src/lib/leads/deal.ts';
import { lineUp } from '../../src/lib/leads/invoice.ts';
import { draw, takeBack } from '../../src/lib/leads/papers.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { changeLead, getBilling, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY), flat = (blocks: Block[]) => JSON.stringify(blocks);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on', papers: true });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true });
});
let people = 0;
async function practice(service: string) {
  const { id } = await act('add', { pathway: 'dental', name: 'Sara Haddad', email: `sara${++people}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Bright Smiles (made up)'; });
  const press = (action: string, body: object = {}) => act(action, { id, ...body }), now = async () => (await getLead(id))!;
  await press('deal', { service, currency: 'USD' });
  return { id, press, now };
}
/** Turns the card into one whose papers went out before the names changed. */
const makeOld = (id: string) => changeLead(id, (l) => { delete l.deal!.called; });

describe('one name for one thing', () => {
  test('each package has the agreed name, headline and short name', () => {
    assert.deepEqual(packages.map((p) => p.name), ['The Never-Closed Front Desk That Books Patients While You Sleep', 'The Never-Forget Follow-Up System That Brings Quiet Patients Back', 'The Self-Running Front Office That Gives You Your Evenings Back']);
    assert.deepEqual(packages.map((p) => p.line), ['How to Answer Patients at 10 PM Without Hiring Night Staff, Even If Your Front Desk Goes Home at 6', 'How to Win Back Patients Who Went Quiet Without Chasing Them Yourself, Even If They Asked Months Ago', 'How to Take Two Weeks Off Without Your Phone Buzzing, Even If Every Question Ends With You Today']);
    for (const [i, k] of (['starter', 'accelerator', 'transformation'] as const).entries()) { assert.equal(SERVICES[k].name, PACKAGE_NAMES[k].name); assert.ok(packages[i].name.startsWith(SERVICES[k].name)); assert.equal(packages[i].short, bare(SERVICES[k].name)); }
  });
  test('care, websites, the session and the workshop match on the pages and in the papers', () => {
    assert.deepEqual(carePlans.map((p) => p.name), ['The Monthly Check-Up', 'The Weekly Check-Up', 'The Check-Up and Polish', 'The Full-Care Plan']); assert.deepEqual(Object.values(CARE).map((p) => p.name), carePlans.map((p) => p.name));
    assert.deepEqual(offers.map((o) => o.name), ['The One-Week Patient Page', 'The Website Patients Trust', 'The Website That Remembers Every Patient']); for (const o of offers) assert.equal(SERVICES[o.key].name, o.name);
    for (const k of ['session', 'workshop']) for (const how of ['online', 'person']) assert.ok(startSmall.some((s) => SERVICES[`${k}-${how}`].name.startsWith(s.name)));
    assert.deepEqual(services.map((s) => s.title), ['The Lost Patient Audit', PACKAGE_NAMES.starter.name, 'The AI-Ready Practice Workshop', 'The Weekly Check-Up']);
  });
  test('no old name is left on a page, a paper or in the admin', () => {
    const all = JSON.stringify([packages, carePlans, comparison, pricingFaqs, startSmall, services, offers, websiteFaqs, clientPrices, discountRule, SERVICES, CARE]);
    assert.doesNotMatch(all, /\b(Starter|Accelerator|Transformation|Light Care|Essential Care|Growth Care|Fully Managed|Strategy Session|Workshop for Teams|Landing Page|Full Website|Website with CRM)\b/);
    // “at the The Weekly Check-Up” and a capital in the middle of a sentence.
    assert.doesNotMatch(all, /\b(the|The|a|your|Your) The\b|[a-z,] The (Never|Self|One|Weekly|Monthly|Check-Up|Full-Care|Website (Patients|That))/);
  });
  test('the one without the assistant has a name of its own, because nothing in it answers at night', () => { assert.equal(SERVICES.smaller.name, 'The Organised Front Desk'); assert.equal(SERVICES.smaller.template, undefined); });
  test('a care message reads right with a new name and with an old one', () => {
    const w = (plan: string) => careMessages({ first: 'Sara', plan, fixDays: 1, every: 'week', checks: 1, fixes: [], answers: 0, open: 0, report: false });
    assert.match(w('The Weekly Check-Up').start.email, /\nThe Weekly Check-Up starts on/); assert.match(w('The Weekly Check-Up').look.email, /You’ve had the Weekly Check-Up for/); assert.match(w('Essential Care').start.email, /Your Essential Care starts on/);
  });
});

describe('papers and invoices', () => {
  test('a new one has the new name, from the first half to the quotation', async () => {
    for (const service of ['session-online', 'workshop-online', 'site-page', 'site-full']) { const c = await practice(service), words = flat(draw(await c.now()).made[0].blocks); assert.ok(words.includes(`**${SERVICES[service].name}.**`), service); assert.ok(!words.includes(OLD_NAMES[service]), service); }
    const c = await practice('accelerator'), [proposal, agreement] = draw(await c.now()).made.map((m) => flat(m.blocks)); for (const x of [proposal, agreement]) { assert.ok(x.includes('The Never-Forget Follow-Up System')); assert.doesNotMatch(x, /Accelerator|Starter/); }
    assert.equal(split((await c.now()).deal!)[0].what, 'First half of the Never-Forget Follow-Up System');
  });
  test('one that went out before keeps its old name, on its invoice and after the next sale starts', async () => {
    const c = await practice('starter'); await c.press('proposalSent', { holdsUntil: inDays(14) }); assert.equal((await c.now()).deal!.called, 'The Never-Closed Front Desk'); await makeOld(c.id);
    let lead = await c.now(); assert.equal(saleName(lead.deal), 'AI Growth Starter'); assert.equal(lineUp(lead, await getBilling())[0].what, 'First half of AI Growth Starter');
    await c.press('agreed'); lead = await c.now(); assert.equal(saleName(lead.deal), 'AI Growth Starter', 'a yes to an old proposal doesn’t rename it');
    await c.press('lost', { reason: 'timing' }); await c.press('newSale'); await c.press('deal', { service: 'starter', currency: 'USD' }); const d = (await c.now()).deal!;
    assert.deepEqual([saleName(d.past[0]), saleName(d)], ['AI Growth Starter', 'The Never-Closed Front Desk']);
  });
  test('taken back and sent again, it goes out under today’s name', async () => {
    const c = await practice('site-full'); await c.press('paperPlan', { plan: { ready: inDays(30), hosting: 60 } }); await c.press('paperSend', {}); await makeOld(c.id); assert.equal(saleName((await c.now()).deal), 'Full Website');
    await changeLead(c.id, (l) => { takeBack(l); }); assert.equal(saleName((await c.now()).deal), SITE_NAMES['site-full']);
    await c.press('paperSend', { again: true }); assert.equal((await c.now()).deal!.called, SITE_NAMES['site-full']);
  });
  test('a name that has gone out stays, even if today’s name changes again', async () => {
    const c = await practice('session-online'); await c.press('agreed'); await changeLead(c.id, (l) => { l.deal!.called = 'A name from another day'; }); assert.equal(saleName((await c.now()).deal), 'A name from another day');
  });
  test('the discount names what they bought, as their own papers did', () => {
    const past = (called?: string) => ({ price: 750, currency: 'USD' as const, offer: { share: 50, had: 'starter' as const, saved: 750 }, past: [{ sale: 1, service: 'starter', signedAt: '2026-12-30T10:00:00Z', ...(called && { called }) }] });
    assert.match(offOf(past())!.why, /because you’ve bought AI Growth Starter$/); assert.match(offOf(past(PACKAGE_NAMES.starter.name))!.why, /because you’ve bought the Never-Closed Front Desk$/);
  });
  test('care that was signed before keeps its old plan name', async () => {
    const c = await practice('care'); await c.press('paperPlan', { plan: { care: 'essential' } }); await c.press('agreed');
    assert.equal(caresOf(await c.now())[0].name, 'The Weekly Check-Up'); await makeOld(c.id); assert.equal(caresOf(await c.now())[0].name, OLD_CARE_NAMES.essential);
  });
  test('a small job keeps the name he gave it', () => assert.equal(saleName({ service: 'small', sentAt: '2026-12-30', plan: { job: 'Instagram enquiries' } }), 'Instagram enquiries'));
  test('a name in the middle of a sentence', () => assert.deepEqual([mid('The Weekly Check-Up'), mid('Essential Care'), bare('The Weekly Check-Up')], ['the Weekly Check-Up', 'Essential Care', 'Weekly Check-Up']));
});
