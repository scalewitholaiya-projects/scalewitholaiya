// The two pathways: a dental practice, and every other business. Run with: npm run test:leads
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fakes } from './fakes.ts';
import { DENTAL, DAY_3, DAY_7, forGeneral, forSide } from '../../src/content/lead-emails.ts';
import { doubtsFor, followUps, greeted, openers, researchNote, researchPrompt } from '../../src/content/lead-messages.ts';
import { GENERAL_NAMES, PACKAGE_NAMES } from '../../src/content/names.ts';
import { SERVICES, eightFor, nameFor } from '../../src/content/sales.ts';
import { BARS } from '../../src/content/growth-call.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { dealStep, saleName } from '../../src/lib/leads/deal.ts';
import { barOf } from '../../src/lib/leads/fits.ts';
import { handoverNote } from '../../src/lib/leads/handover.ts';
import { practiceLeads } from '../../src/lib/leads/practice.ts';
import { DAY, service, type Track } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { blankLead, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(async () => { world.clear(); await saveSettings({ sales: true, sending: 'test', alertTo: 'ismail@example.com' }); });
const TRACKS: Track[] = ['enquiries', 'replies', 'followup', 'closing', 'time'];
const DENTIST = /patient|dental|dentist|practice|braces|aligner|implant/i, SHOP = /\bcustomers?\b/i;
const add = async (name: string, more: object = {}) => await act('add', { name, email: `${name.toLowerCase()}@example.com`, source: 'Event', contact: 'talk', ...more }) as Lead;

describe('the card', () => {
  test('a card without a pathway stays without one, whatever its words say, until he chooses', async () => {
    const lead = await add('Sara', { answers: { what: 'Dental clinic in Dubai', help: 'build' } });
    assert.equal(lead.pathway, undefined);
    assert.match(handoverNote(lead), /Pathway: NOT SET/);
    const set = await act('update', { id: lead.id, change: { pathway: 'dental' } }) as Lead;
    assert.equal(set.pathway, 'dental'); assert.match(set.history.at(-1)!.text, /You set the pathway: Dental practice/); assert.match(handoverNote(set), /Pathway: Dental practice/);
    assert.equal((await act('update', { id: lead.id, change: { pathway: 'something else' } }) as Lead).pathway, undefined);
  });
  test('the service to discuss has the name of their own pathway, at the same price', async () => {
    const answers = { help: 'build', team: '3-10', problem: 'followup', often: 'daily', timing: '30days', decides: 'me' };
    assert.equal(service(await add('Dina', { pathway: 'dental', answers })), 'The Lost Patient Audit, $499, then The Never-Closed Front Desk, from $3,214');
    assert.equal(service(await add('Gary', { pathway: 'general', answers })), 'The Lost Customer Audit, $499, then The Never-Closed Sales Desk, from $3,214');
  });
  test('nothing goes out until the pathway is chosen, and a sale keeps the one it went out with', async () => {
    const { id } = await add('Noor'), step = (a: string, b: object = {}) => act(a, { id, ...b });
    await step('deal', { service: 'starter', currency: 'USD' });
    await assert.rejects(step('proposalSent', { holdsUntil: '2099-01-01' }), /whether this is a dental practice or another business/);
    await step('update', { change: { pathway: 'general' } });
    await step('proposalSent', { holdsUntil: '2099-01-01' });
    let lead = (await getLead(id))!;
    assert.equal(lead.deal!.path, 'general'); assert.equal(lead.deal!.called, GENERAL_NAMES.starter.name);
    await step('update', { change: { pathway: 'dental' } });
    lead = (await getLead(id))!;
    assert.equal(lead.pathway, 'dental'); assert.equal(lead.deal!.path, 'general'); assert.equal(saleName(lead.deal), GENERAL_NAMES.starter.name);
    // The next sale follows the card again.
    dealStep(lead, 'lost', { reason: 'timing' }); dealStep(lead, 'newSale', {}); dealStep(lead, 'deal', { service: 'starter' });
    assert.equal(lead.deal!.path, 'dental'); assert.equal(saleName(lead.deal), PACKAGE_NAMES.starter.name); assert.equal(lead.deal!.past[0].path, 'general');
  });
  test('a sale that went out before there were pathways goes on as it was', async () => {
    const { id } = await add('Old', { pathway: 'dental' });
    await act('deal', { id, service: 'audit', currency: 'USD' }); await act('proposalSent', { id, holdsUntil: '2099-01-01' });
    const lead = (await getLead(id))!; delete lead.pathway; delete lead.deal!.path;
    dealStep(lead, 'agreed', {});
    assert.ok(lead.deal!.agreedAt); assert.equal(saleName(lead.deal), 'The Lost Patient Audit');
  });
});

describe('who fits', () => {
  const lead = (path: 'dental' | 'general' | undefined, sheet: object, decides = 'me') => ({ ...blankLead({ name: 'X' }, 'x'), pathway: path, answers: { decides }, deal: { sheet, sale: 1, past: [], followUps: 0, doubts: [], payments: [], currency: 'USD' } }) as unknown as Lead;
  test('a practice needs 20 enquiries, a decision maker and a patient worth $1,000', () => {
    assert.deepEqual([BARS.dental.asked, BARS.dental.worth], [20, 1000]);
    const is = (l: Lead) => barOf(l)!.map((b) => b.ok);
    assert.deepEqual(is(lead('dental', { enquiries: 20, bought: 5, missed: 8, worth: 1000 })), [true, true, true, true]);
    assert.deepEqual(is(lead('dental', { enquiries: 19, bought: 5, missed: 8, worth: 900 }, 'other')), [false, false, false, true]);
  });
  test('another business needs its loss to be worth the audit, and no price for one customer', () => {
    const fits = barOf(lead('general', { enquiries: 60, bought: 20, missed: 20, worth: 50 }))!;
    assert.equal(fits.length, 3); assert.deepEqual(fits.map((b) => b.ok), [true, true, true]); assert.match(fits[2].says, /\$500/);
  });
  test('an open question is never a no, and a card without a pathway isn’t measured', () => {
    assert.deepEqual(barOf(lead('dental', {}, ''))!.map((b) => b.ok), [undefined, undefined, undefined, undefined]);
    assert.equal(barOf(lead(undefined, {})), undefined);
  });
});

describe('the words', () => {
  test('a general owner never reads about patients, and a practice never reads about customers', () => {
    for (const track of TRACKS) {
      const general = [...followUps({ first: 'Ben', track, path: 'general' }), ...openers({ first: 'Ben', track, path: 'general' })].flatMap((m) => [m.subject, m.email, m.whatsapp]).join('\n');
      const dental = [...followUps({ first: 'Sara', track, path: 'dental' }), ...openers({ first: 'Sara', track, path: 'dental' })].flatMap((m) => [m.subject, m.email, m.whatsapp]).join('\n');
      assert.doesNotMatch(general, DENTIST, track); assert.doesNotMatch(dental, SHOP, track); assert.match(dental, /practice/);
      assert.doesNotMatch(forGeneral(DAY_3[track]).body, DENTIST);
    }
    assert.doesNotMatch(forGeneral(DAY_7).body, DENTIST); assert.match(forGeneral(DAY_7).body, /may have cost you\.$/);
    assert.doesNotMatch(JSON.stringify([doubtsFor('general'), eightFor('general')]), /patient|dentist/i);
    assert.match(JSON.stringify([doubtsFor('general'), openers({ first: 'Ben', track: 'followup', path: 'general' })]), /lost-customer-check.*Lost Customer Check/); assert.match(JSON.stringify(doubtsFor('dental')), /lost-patient-check/);
    assert.match(JSON.stringify(eightFor('general')), /the Lost Customer Audit/); assert.match(JSON.stringify(eightFor('dental')), /the Lost Patient Audit/);
    assert.match(researchNote('dental'), /Which treatments they offer/); assert.match(researchPrompt('dental'), /patient’s name/); assert.doesNotMatch(researchNote('general'), DENTIST);
  });
  test('the emails of the 14-day series follow the pathway, and the two about a finished check don’t go to someone who never did it', () => {
    const now = Date.parse('2027-02-01T08:00:00Z'), tips = new Date(now - 30 * DAY).toISOString();
    const due = (path: 'dental' | 'general' | undefined, sent: number[]) => dueEmail({ ...blankLead({ name: 'X', email: 'x@example.com' }, 'x', tips), pathway: path, may: { tips: { at: new Date(now - 15 * DAY).toISOString(), wording: 'x' } }, sent: Object.fromEntries(sent.map((d) => [`series-${d}`, tips])) } as Lead, now)?.mail;
    assert.deepEqual(due('dental', []), DENTAL[3]); assert.deepEqual(due('dental', [3, 5, 7]), DENTAL[10]);
    assert.deepEqual(due('dental', [3, 5]), forSide(DAY_7, 'dental')); assert.doesNotMatch(due('dental', [3, 5, 7, 10])!.body, /You know your number/);
    assert.deepEqual(due('general', []), forSide(DAY_3.followup, 'general')); assert.deepEqual(due(undefined, []), DAY_3.followup);
  });
  test('his own messages open with the Tasleem, unless the card says Hello', () => {
    assert.equal(greeted('Hi Sara,\n\nThank you'), 'Assalamu alaikum Sara,\n\nThank you'); assert.equal(greeted('Hello. Here’s the price.'), 'Assalamu alaikum. Here’s the price.');
    assert.equal(greeted('Hi Ben,\n\nThank you', 'hello'), 'Hello Ben,\n\nThank you');
  });
  test('every offer with a dental word in its name has a general one, and no general name has one', () => {
    for (const [key, s] of Object.entries(SERVICES)) { if (s.free) continue; assert.doesNotMatch(nameFor(key, 'general')!, /patient|practice|front desk/i, key); assert.equal(nameFor(key), s.name); }
    assert.doesNotMatch(JSON.stringify(GENERAL_NAMES), /patient|practice|dental|front desk/i);
  });
  test('the practice page shows both, and someone who is not set yet', () => {
    const paths = practiceLeads().map((l) => l.pathway);
    for (const p of ['dental', 'general', undefined]) assert.ok(paths.includes(p as 'dental'), String(p));
  });
});
