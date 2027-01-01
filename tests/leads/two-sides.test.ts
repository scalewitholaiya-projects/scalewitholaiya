// The two sides of the admin: dental practices, and every other business. Everyone and everything here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { CAME_FROM, PAGES, SIDE_PLACES, pagesFor } from '../../src/content/business.ts';
import { BOTH, otherSide } from '../../src/content/pathways.ts';
import { REACH, reachesFor, sayFor } from '../../src/content/prospects.ts';
import { PROBLEM, type Mail } from '../../src/content/lead-emails.ts';
import { CHECK_FOR } from '../../src/content/tool-state.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { businessStep, numbersOf, placesIn, recordsOf, type Docs } from '../../src/lib/leads/business.ts';
import { iso } from '../../src/lib/leads/card.ts';
import { pathwayOf, type Answers } from '../../src/lib/leads/check.ts';
import { incomeOf } from '../../src/lib/leads/income.ts';
import { unsorted } from '../../src/lib/leads/pathway.ts';
import { madeUpPath } from '../../src/lib/leads/practice.ts';
import { practiceBusiness } from '../../src/lib/leads/practice-business.ts';
import { PRACTICE_BILLING, takeFrom } from '../../src/lib/leads/practice-invoices.ts';
import { prospectSums, unsortedProspects } from '../../src/lib/leads/prospects.ts';
import { readForm } from '../../src/lib/leads/forms.ts';
import { answered, dailyRun, toolStarted } from '../../src/lib/leads/run.ts';
import { samples, samplesFor } from '../../src/lib/leads/samples.ts';
import { DAY, lagosDay, type Track } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { together } from '../../src/lib/leads/sides.ts';
import { allLeads, blankLead, changeLead, saveSettings } from '../../src/lib/leads/store.ts';
import { todayOf } from '../../src/lib/leads/today.ts';
import { TOOL_NAMES, type Lead, type Tool } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => { world.close(); });
beforeEach(() => { world.clear(); });
const blank = (name: string, business: string, days: number) => { const at = new Date(Date.now() - days * DAY).toISOString(); return { id: name.toLowerCase().replace(/\W+/g, '-'), name, email: 'x@example.com', business: { name: business }, pathway: madeUpPath(business), answers: {}, tools: {}, source: { first: 'Referral', latest: 'Referral' }, may: {}, stage: 'ready', stageAt: at, readiness: {}, checks: { problem: true, number: true, decider: true, realistic: true }, sent: {}, followUps: 0, lastActivityAt: at, createdAt: at, updatedAt: at, history: [] } as unknown as Lead; };
const made = () => practiceBusiness(blank, PRACTICE_BILLING(), takeFrom({}));

describe('two sides, and nothing lost between them', () => {
  test('income on the two sides, and what has no side, adds up to all of it', () => {
    const { leads } = made();
    for (const cur of ['USD', 'NGN'] as const) {
      const parts = (['dental', 'general', 'none'] as const).map((s) => incomeOf(leads, cur, Date.now(), 12, s)), all = incomeOf(leads, cur), money = (i: typeof all) => i.months.reduce((n, m) => n + m.care + m.other - m.back, 0);
      assert.ok(Math.abs(parts.reduce((n, i) => n + money(i), 0) - money(all)) < 0.01); assert.equal(parts.reduce((n, i) => n + i.waiting.count, 0), all.waiting.count); assert.equal(parts.reduce((n, i) => n + i.repeats.length, 0), all.repeats.length);
    }
  });
  test('the Together line is the sum of the sides, and matches the numbers on top', () => {
    const { leads, docs } = made(), n = numbersOf(leads, recordsOf(docs), { rate: 1400 }), t = together(n.sides);
    assert.deepEqual([t.leads, t.calls, t.won, t.received.usd, t.every!.usd, t.every!.ngn], [n.leads.count, n.calls, n.won, n.received.usd, n.repeats.usd, n.repeats.ngn]);
  });
  test('everyone due today is on exactly one list', () => {
    const { leads, docs } = made(), list = recordsOf(docs).prospects.list, sides = todayOf(leads, list), ids = sides.flatMap((s) => s.people.flatMap((x) => x.items.map((i) => i.id)));
    assert.equal(new Set(ids).size, ids.length); assert.deepEqual(sides.map((s) => s.key), ['dental', 'general', 'none']);
    for (const s of sides) for (const x of s.people) for (const i of x.items) assert.equal(leads.find((l) => l.id === i.id)!.pathway ?? 'none', s.key);
  });
  test('each place counts a side’s own people only', () => {
    const { leads, docs } = made(), all = () => true, of = (side?: 'dental' | 'general') => placesIn(leads, recordsOf(docs), all, all, () => 0, side), count = (x: ReturnType<typeof of>) => x.reduce((n, p) => n + p.leads, 0);
    assert.equal(count(of('dental')) + count(of('general')) + unsorted(leads).length, count(of())); assert.ok(of('dental').every((p) => !p.views), 'nobody watches a video to become a dental lead');
  });
});

describe('who is on which side', () => {
  test('a card added from a side starts there, and one without a side waits under To sort', async () => {
    const a = await act('add', { pathway: 'dental', name: 'Ada', phone: '08012345678', source: 'Cold outreach' }) as Lead, b = await act('add', { pathway: 'general', name: 'Ben', phone: '08012345679', source: 'Warm outreach' }) as Lead;
    assert.deepEqual([a.pathway, b.pathway], ['dental', 'general']); await changeLead(b.id, (l) => { delete l.pathway; });
    assert.deepEqual(unsorted(await allLeads()).map((l) => l.id), [b.id]); await act('update', { id: b.id, change: { pathway: 'dental' } }); assert.equal(unsorted(await allLeads()).length, 0);
  });
  test('a tool written for one side puts them there, and never moves someone who has a side', async () => {
    const who = { name: 'Ada', email: 'ada@example.com', tips: false }, side = async () => (await allLeads())[0].pathway;
    await toolStarted({ ...who, tool: 'website-check' }); assert.equal(await side(), undefined, 'an older page says nothing, so nobody guesses');
    await toolStarted({ ...who, tool: 'website-check', pathway: 'dental' }); assert.equal(await side(), 'dental'); await toolStarted({ ...who, tool: 'prompts', pathway: 'general' }); assert.equal(await side(), 'dental');
    const form = (pathway: unknown) => readForm({ kind: 'answers', name: 'Ben', email: 'ben@example.com', contact: 'email', answers: {}, pathway }); assert.deepEqual([form('general'), form('both')].map((f) => f?.kind === 'answers' && f.given.pathway), ['general', undefined]);
    const f = form('general'); if (f?.kind === 'answers') await answered(f.given); assert.equal((await allLeads()).find((l) => l.email === 'ben@example.com')!.pathway, 'general');
  });
  test('prospects are counted for their own side, can be moved, and an older one is never guessed', () => {
    const docs: Docs = {}, press = (action: string, body: object) => { const { doc, change } = businessStep(action, body, Date.now()); docs[doc] ??= {}; change(docs[doc]); };
    press('prospectAdd', { path: 'dental', name: 'Pearl Lane Dental' }); press('prospectAdd', { path: 'general', name: 'Bright Steps School' }); press('prospectAdd', { name: 'Oak Tree' });
    const list = docs.prospects.list as { id: string; name: string; path?: string }[], id = (n: string) => list.find((p) => p.name === n)!.id;
    assert.deepEqual(unsortedProspects(list as never).map((p) => p.name), ['Oak Tree']); press('prospectMet', { id: id('Pearl Lane Dental'), how: 'email' });
    const today = lagosDay(Date.now()), r = recordsOf(docs).prospects; assert.deepEqual(BOTH.map((p) => prospectSums(r, today, '9999-01-01', p).met), [1, 0]);
    assert.throws(() => press('prospectSide', { id: id('Oak Tree'), path: 'both' }), /Choose dental/); press('prospectSide', { ids: [id('Oak Tree')], path: 'general' }); assert.equal(unsortedProspects(recordsOf(docs).prospects.list).length, 0);
  });
  test('each side has its own ways in, its own first words and its own places', () => {
    assert.deepEqual(SIDE_PLACES.dental.main, ['advert', 'direct']); assert.ok(SIDE_PLACES.general.main.includes('known') && SIDE_PLACES.general.main.includes('tiktok') && !SIDE_PLACES.general.main.includes('advert'));
    for (const side of BOTH) for (const reach of reachesFor(side)) { assert.ok(reach in REACH); assert.ok(sayFor(side, reach), `${side} ${reach}`); }
    assert.doesNotMatch(reachesFor('general').map((r) => sayFor('general', r)).join('\n'), /patient|dentist|practice/i); assert.equal(CAME_FROM.dental[0], 'Paid advert'); assert.equal(CAME_FROM.general[0], 'Warm outreach');
    for (const side of BOTH) { const here = pagesFor(side).map(([p]) => p); for (const [p, , s] of PAGES) assert.equal(here.includes(p), s !== otherSide(side), p); }
  });
});

describe('what each side reads', () => {
  test('the list of emails for a side never holds the other side’s', () => {
    const d = samplesFor('dental'), g = samplesFor('general');
    assert.ok(d.length && g.length && d.length < samples().length && g.length < samples().length); assert.doesNotMatch(d.map((s) => s.key).join(' '), /lost-customer-check|win-back-general/); assert.doesNotMatch(g.map((s) => s.key).join(' '), /lost-patient-check|win-back-dental/);
    assert.doesNotMatch(g.map((s) => `${s.mail.subject} ${s.mail.body}`).join('\n'), /dentist|dental|patient/i);
  });
  test('the list for a side is exactly what that side gets, word for word', () => {
    const start = Date.parse('2027-01-04T08:00:00.000Z'), at = iso(start), tracks = Object.keys(PROBLEM) as Track[];
    // These two name what the person needs help with. The list shows them once, for following up.
    const key = (m: Mail) => `${m.subject}\n${tracks.reduce((b, t) => b.replace(`help with ${PROBLEM[t]}.`, `help with ${PROBLEM.followup}.`).replace(`If ${PROBLEM[t]} is still`, `If ${PROBLEM.followup} is still`), m.body)}`;
    for (const side of BOTH) {
      const listed = new Map(samplesFor(side).filter((s) => !s.key.startsWith('call-')).map((s) => [key(s.mail), s.key])), got = new Set<string>();
      const full: Answers = { sells: side === 'dental' ? 'braces' : 'food', decides: 'me', asked: 40, booked: 8, worth: 1500, currency: 'USD', speed: 'hour', second: 4 };
      assert.equal(pathwayOf(full), side);
      const live = (change: (l: Lead) => void) => { const l = blankLead({ name: 'Amina', email: 'a@example.com' }, 'Free tools', at); l.pathway = side; change(l);
        for (let now = start; now < start + 130 * DAY; now += DAY) { const due = dueEmail(l, now); if (!due) continue; const k = listed.get(key(due.mail)); assert.ok(k, `${side}: ${due.key} went out, and the list doesn’t have it: ${due.mail.subject}`); got.add(k); l.sent[due.key] = iso(now); } };
      const may = { at, wording: 'x' }, tools = (Object.keys(TOOL_NAMES) as Tool[]).filter((t) => t !== CHECK_FOR[otherSide(side)]);
      for (const tool of tools) { live((l) => { l.tools[tool] = { startedAt: at }; }); for (const tips of [true, false]) live((l) => { l.tools[tool] = { startedAt: at, finishedAt: at }; if (tips) l.may.tips = may; }); }
      for (const problem of tracks) for (const often of ['daily', 'sometimes', undefined]) for (const timing of ['quarter', 'exploring', undefined]) for (const decides of ['together', undefined]) for (const help of ['teach', undefined]) live((l) => { l.answers = { problem, often, timing, decides, help } as Lead['answers']; l.answeredAt = at; l.may = { contact: may, tips: may }; });
      // Moved to “Not known yet” by hand, with only this one question open.
      live((l) => { l.answers = { problem: 'replies', often: 'daily', timing: 'quarter', help: 'teach' } as Lead['answers']; l.answeredAt = at; l.may = { contact: may }; l.manual = { group: 'unknown', reason: 'x' } as Lead['manual']; });
      for (const c of [full, { ...full, asked: 9, booked: 3, second: 1 }, { ...full, decides: 'other' as const }]) for (const tips of [true, false]) live((l) => { l.check = { at, pathway: side, headline: 'a', answers: c }; l.tools[CHECK_FOR[side]] = { startedAt: at, finishedAt: at }; if (tips) l.may.tips = may; });
      assert.deepEqual([...listed.values()].filter((k) => !got.has(k)), [], `${side}: the list has emails that nobody on this side ever gets`);
    }
  });
  test('the morning email has a part for each side and the total on top', async () => {
    await saveSettings({ sales: true, sending: 'on', alertTo: 'ismail@example.com' }); const due = lagosDay(Date.now());
    for (const [name, pathway, phone] of [['Ada', 'dental', '08012345678'], ['Ben', 'general', '08012345679'], ['Cee', 'general', '08012345670']] as const) await act('add', { pathway, name, phone, next: { what: `Call ${name}`, due } });
    world.sent.length = 0; await dailyRun(Date.now()); const mail = world.sent.map((m) => m.text).join('\n');
    assert.match(mail, /For today: 3\. Dental practices: 1\. Every other business: 2\./); assert.ok(mail.indexOf('DENTAL PRACTICES') < mail.indexOf('Call Ada') && mail.indexOf('Call Ada') < mail.indexOf('EVERY OTHER BUSINESS') && mail.indexOf('EVERY OTHER BUSINESS') < mail.indexOf('Call Ben'));
  });
});
