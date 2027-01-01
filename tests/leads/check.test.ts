// The Lost Patient Check: the sum, who fits, the card, the emails and the test of the two headlines. Every practice here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import * as words from '../../tools/free-tools/src/lost-patient-check/data.v1.ts';
import { AUDIT, CURRENCIES, DECIDES, FIT, PLAN, SELLS, SPEEDS, check, readAnswers, tidy, type Answers } from '../../tools/free-tools/src/lost-patient-check/model.ts';
import { reportText } from '../../tools/free-tools/src/lost-patient-check/report.ts';
import { DENTAL } from '../../src/content/lead-emails.ts';
import { checkFollowUps } from '../../src/content/lead-messages.ts';
import { auditGuarantee } from '../../src/content/pricing.ts';
import { SESSION_NAME } from '../../src/content/names.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { headlinesIn, recordsOf } from '../../src/lib/leads/business.ts';
import { summary } from '../../src/lib/leads/card.ts';
import { valueCheck } from '../../src/lib/leads/deal.ts';
import { readForm } from '../../src/lib/leads/forms.ts';
import { countStep } from '../../src/lib/leads/links.ts';
import { practiceLeads } from '../../src/lib/leads/practice.ts';
import * as run from '../../src/lib/leads/run.ts';
import { DAY, HOT, score, service, track } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { allLeads, businessDocs, changeLead, findByEmail, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(() => world.clear());

const base: Answers = { sells: 'aligners', decides: 'me', asked: 40, booked: 7, worth: 1500, currency: 'USD', speed: 'nextday', second: 21 };
const small: Answers = { ...base, asked: 9, booked: 3, worth: 900, currency: 'AED', second: 2 };
const clear: Answers = { ...base, asked: 30, booked: 12, speed: 'minutes', second: 18 };
const given = (name: string, answers: Answers, more: object = {}) => ({ name, email: `${name.toLowerCase()}@example.com`, phone: '+971500000000', answers, whatsapp: false, ...more });
const card = async (name: string) => (await findByEmail(`${name.toLowerCase()}@example.com`))!;

/** Many made-up practices, the odd ones included. */
function* everyone(): Generator<Answers> {
  for (const sells of SELLS) for (const decides of DECIDES) for (const speed of SPEEDS) for (const currency of CURRENCIES)
    for (const [asked, booked] of [[1, 0], [1, 1], [3, 1], [19, 4], [20, 5], [40, 7], [60, 0], [400, 90]]) for (const worth of [50, 1000, 6000]) {
      const open = asked - booked;
      if (!open) { yield { sells, decides, speed, currency, asked, booked, worth }; continue; }
      for (const second of new Set<number | 'unknown'>([0, Math.floor(open / 2), open, 'unknown'])) yield { sells, decides, speed, currency, asked, booked, worth, second };
    }
}

describe('the sum', () => {
  test('it can be done by hand', () => {
    const r = check(base); assert.equal(r.lost, 12); assert.equal(r.amount, (12 * 7 * 1500) / 40); assert.equal(r.half, 1575); assert.equal(r.year, 37_800); assert.equal(r.kind, 'loss');
    const v = words.reveal(base, r, 'November'); assert.match(v.title[0], /^About \$3,150 /); assert.match(v.sum[2], /12 × 7 ÷ 40 × 1,500/); assert.match(v.half!, /\$1,550/); assert.match(v.note, /estimate/);
  });
  test('it never comes out above the sum the audit uses, and never above the money that was there', () => {
    for (const a of everyone()) {
      const r = check(a); assert.equal(r.again + r.lost, r.open); if (r.amount === undefined) continue;
      assert.ok(r.amount <= a.asked * a.worth); assert.ok(tidy(r.amount) <= r.amount + 0.01);
      const audit = r.kind !== 'unknown' && valueCheck({ enquiries: a.asked, bought: a.booked, worth: a.worth, missed: r.lost }); if (audit) assert.ok(r.amount <= audit.month + 1e-6);
    }
  });
  test('dirhams and riyals change the money shown, and not who fits', () => {
    const aed = check({ ...base, currency: 'AED', worth: 3673 }), usd = check({ ...base, worth: 1000 }); assert.equal(aed.next, usd.next); assert.equal(check({ ...base, currency: 'AED', worth: 3600 }).reason, 'worth'); assert.equal(check({ ...base, currency: 'SAR', worth: 3750 }).reason, undefined);
  });
});

describe('who fits', () => {
  test('twenty people, they decide, and $1,000: all three', () => {
    assert.deepEqual(FIT, { asked: 20, worth: 1000 }); assert.equal(check(base).next, 'call'); assert.equal(check({ ...base, decides: 'together' }).next, 'call');
    assert.deepEqual([check({ ...base, decides: 'other' }).reason, check({ ...base, asked: 19, second: 5 }).reason, check({ ...base, worth: 999 }).reason, check({ ...base, asked: 0, booked: 0 }).reason], ['decides', 'few', 'worth', 'nobody']);
  });
  test('nobody is sold an audit for less than it costs', () => {
    for (const a of everyone()) { const r = check(a), n = words.nextStep(a, r); if (r.next !== 'call') assert.ok(!n.small, JSON.stringify(a)); else assert.ok(r.usd === undefined || r.usd >= AUDIT); if (r.next === 'keep') assert.match(n.text.join(' '), /won’t offer it to you/); }
  });
  test('the prices, names and guarantee are the ones on the Services page', () => {
    assert.equal(AUDIT, SERVICES.audit.price); assert.equal(PLAN, SERVICES['session-online'].price); assert.equal(words.AUDIT_NAME, SERVICES.audit.name); assert.equal(words.PLAN_NAME, SESSION_NAME); assert.equal(words.AUDIT_GUARANTEE, auditGuarantee(`$${AUDIT}`));
  });
});

describe('the words', () => {
  test('every practice gets whole sentences, and never a broken number', () => {
    for (const a of everyone()) {
      const text = reportText(a, check(a), 'November'); assert.doesNotMatch(text, /undefined|NaN|Infinity|null|\$0\b|[—–]/, JSON.stringify(a)); assert.doesNotMatch(text, /naira|₦|Nigeria|lawyer|scholar|VAT\b|guaranteed/i);
    }
  });
  test('seven questions, two headlines and five messages, with nothing about a named patient', () => {
    assert.equal(words.HEADLINE_WORDS.a.join(' '), 'Three follow-up mistakes quietly costing you patients every month.'); assert.equal(words.HEADLINE_WORDS.b.join(' '), 'See how much slow replies cost you last month.');
    for (const sells of SELLS) { const m = words.messages(sells); assert.equal(m.length, 5); for (const x of m) { assert.match(x.words, /\[your name\] at \[practice\]/); assert.doesNotMatch(x.words, /guarantee|discount|today only/i); } }
    assert.match(words.MESSAGE_RULES[0], /agreed to hear from your practice/); assert.match(words.COPY.countsOnly, /don’t type any patient’s name/);
  });
  test('the emails after it are about dental practices, and hold no price', () => {
    for (const m of [...Object.values(DENTAL), ...checkFollowUps({ first: 'Layla', came: 'about $3,150', lost: 12, mistake: 'one' }).map((x) => ({ subject: x.subject, body: `${x.email}\n${x.whatsapp}` }))]) { assert.doesNotMatch(m.body, /[—–]|undefined|naira|Lagos|Lekki/); }
    for (const m of Object.values(DENTAL)) assert.doesNotMatch(m.body, /\$\d/); for (const mistake of ['late', 'one', 'list', 'none'] as const) assert.equal(checkFollowUps({ first: '', lost: 1, mistake }).length, 6);
  });
});

describe('what the internet sends', () => {
  const body = { kind: 'check', name: 'Layla', email: 'Layla@Example.com', phone: '+971 50 000 0000', whatsapp: true, headline: 'b', answers: base, place: 'tiktok' };
  test('a good one gets through, with only what we know', () => {
    const f = readForm({ ...body, answers: { ...base, patient: 'Someone' } }); assert.deepEqual(f, { kind: 'check', given: { name: 'Layla', email: 'layla@example.com', phone: '+971500000000', answers: base, whatsapp: true, headline: 'b', place: 'tiktok' } });
  });
  test('answers that don’t add up are refused', () => {
    for (const wrong of [{ booked: 41 }, { asked: -1 }, { asked: 4.5 }, { asked: '40' }, { second: 34 }, { second: undefined }, { speed: 'never' }, { currency: 'NGN' }, { decides: '' }, { worth: 0 }, { worth: 1e12 }]) { assert.equal(readAnswers({ ...base, ...wrong }), null, JSON.stringify(wrong)); assert.equal(readForm({ ...body, answers: { ...base, ...wrong } }), null); }
    assert.equal(readForm({ ...body, phone: '' }), null); assert.equal(readForm({ ...body, name: ' ' }), null); assert.equal(readForm({ ...body, email: 'x' }), null); assert.equal(readAnswers(null), null);
    assert.equal((readForm({ ...body, headline: 'z', place: 'nowhere' }) as { given: object }).given.hasOwnProperty('headline'), false);
  });
});

describe('the lead card', () => {
  test('someone who fits is hot, Ismail hears at once, and the website writes nothing to them', async () => {
    await saveSettings({ sending: 'on' }); await run.checkDone(given('Layla', base, { whatsapp: true, headline: 'b', place: 'tiktok' }));
    const lead = await card('Layla'); assert.equal(lead.group, 'hot'); assert.ok(lead.score! >= HOT && lead.score! <= 100); assert.equal(lead.stage, 'qualified'); assert.equal(lead.source.place, 'tiktok'); assert.equal(lead.phone, '+971500000000'); assert.deepEqual(lead.check!.answers, base); assert.equal(lead.check!.headline, 'b'); assert.equal(lead.pathway, 'dental'); assert.equal(lead.check!.pathway, 'dental');
    assert.ok(lead.tools['lost-patient-check']!.finishedAt); assert.match(lead.may.whatsapp!.wording, /STOP/); assert.match(lead.may.contact!.wording, /five messages/); assert.match(lead.next!.what, /personal message/); assert.match(service(lead), /^The Lost Patient Audit, \$499, then /); assert.equal(track(lead), 'replies');
    assert.equal(world.sent.length, 1); assert.deepEqual(world.sent[0].to, ['info@scalewitholaiya.com']); assert.match(world.sent[0].text, /About \$3,150 last month/); assert.match(world.sent[0].text, /12 never got a second message/); assert.equal(dueEmail(lead, Date.now() + 3 * DAY), null);
  });
  test('someone who doesn’t fit is never hot, whatever their points', async () => {
    for (const [name, a] of [['Omar', small], ['Huda', clear], ['Sami', { ...base, decides: 'other' }]] as const) { await run.checkDone(given(name, a)); const lead = await card(name); assert.equal(lead.group, 'learning', name); assert.ok(lead.score! < HOT); assert.equal(lead.may.whatsapp, undefined); }
    assert.equal(world.sent.length, 0); assert.match(service(await card('Omar')), /One-Sitting Practice Plan/); assert.match(service(await card('Huda')), /Nothing to sell yet/);
  });
  test('done again next month: the new numbers count, and the first headline stays', async () => {
    await run.checkDone(given('Omar', small, { headline: 'a' })); await run.checkDone(given('Omar', base, { headline: 'b' }));
    const all = await allLeads(); assert.equal(all.length, 1); assert.equal(all[0].check!.headline, 'a'); assert.deepEqual(all[0].check!.answers, base); assert.equal(all[0].group, 'hot');
  });
  test('it lands on the same card as the free tool list, whichever arrives first', async () => {
    await Promise.all([run.toolStarted({ name: 'Layla', email: 'layla@example.com', tool: 'lost-patient-check', tips: true }), run.checkDone(given('Layla', small))]);
    const all = await allLeads(); assert.equal(all.length, 1); assert.ok(all[0].check && all[0].may.tips && all[0].tools['lost-patient-check']!.finishedAt);
  });
  test('someone who stopped stays stopped, and Ismail is told', async () => {
    await run.checkDone(given('Omar', small)); await run.stopAll((await card('Omar')).id, 'They asked to stop'); world.sent.length = 0; await saveSettings({ sending: 'on' });
    await run.checkDone(given('Omar', base, { whatsapp: true })); const lead = await card('Omar'); assert.equal(lead.stage, 'stop'); assert.equal(lead.may.whatsapp, undefined); assert.ok(lead.may.contact!.stoppedAt); assert.equal(world.sent.length, 1); assert.match(world.sent[0].subject, /stopped your emails before/);
  });
  test('the seven questions, answered later, count from then on', async () => {
    await run.checkDone(given('Omar', small)); const lead = await card('Omar'); assert.match(summary(lead), /What slipped away/); const later = { ...lead, answers: { problem: 'time' }, answeredAt: new Date(Date.now() + 1000).toISOString() } as Lead; assert.match(summary(later), /Wants help with/); assert.equal(track(later), 'time');
  });
  test('two cards for one person keep the newest check', async () => {
    await run.checkDone(given('Omar', small)); await run.checkDone(given('Layla', base)); await act('join', { id: (await card('Omar')).id, other: (await card('Layla')).id }); const [one, ...rest] = await allLeads(); assert.equal(rest.length, 0); assert.deepEqual(one.check!.answers, base);
  });
});

describe('the emails after it', () => {
  test('tips: six emails about dental practices, on their days, and then silence', async () => {
    await run.checkDone(given('Omar', small)); let lead = await card('Omar'); const start = Date.now(); lead = (await changeLead(lead.id, (l) => { l.may.tips = { at: new Date(start).toISOString(), wording: 'x' }; }))!;
    const seen: string[] = []; for (let d = 0; d < 40; d++) { const due = dueEmail(lead, start + d * DAY); if (due) { seen.push(`${d} ${due.mail.subject}`); lead.sent[due.key] = new Date(start + d * DAY).toISOString(); } }
    assert.deepEqual(seen, ['1 Three messages to send tonight', ...([3, 5, 7, 10, 14] as const).map((d) => `${d} ${DENTAL[d].subject}`)]);
  });
  test('no tips: one question on day 2, and nothing more', async () => {
    await run.checkDone(given('Huda', clear)); const lead = await card('Huda'), seen: string[] = []; for (let d = 0; d < 30; d++) { const due = dueEmail(lead, Date.now() + d * DAY); if (due) { seen.push(due.key); lead.sent[due.key] = new Date(Date.now() + d * DAY).toISOString(); } } assert.deepEqual(seen, ['check-in']);
  });
});

describe('the two headlines', () => {
  const all = () => true, day = Date.parse('2027-01-13T10:00:00Z');
  test('each step is one more in a total, by the week', async () => {
    await countStep('a', 'seen', day); await countStep('a', 'seen', day); await countStep('b', 'number', day); const r = recordsOf(await businessDocs()); assert.deepEqual(r.checks, { '2027-01-11': { a_seen: 2, b_number: 1 } });
  });
  test('it says to wait, then too close, then which one', () => {
    const lead = (headline: 'a' | 'b', i: number) => ({ ...practiceLeads(day)[0], id: `${headline}${i}`, check: { at: new Date(day).toISOString(), headline, answers: base }, history: [] }) as unknown as Lead;
    const of = (a: number, b: number, seen: number) => headlinesIn([...Array.from({ length: a }, (_, i) => lead('a', i)), ...Array.from({ length: b }, (_, i) => lead('b', i))], recordsOf({ 'check-2027-01-11': { a_seen: seen, b_seen: seen } }), all, all);
    assert.match(of(5, 9, 120).says, /Too early/); assert.match(of(30, 34, 400).says, /too close/); const clear = of(20, 60, 400); assert.equal(clear.best, 'b'); assert.equal(clear.lines[1].left, 60); assert.equal(clear.lines[1].fits, 60); assert.match(of(0, 0, 0).says, /Too early/);
  });
});

test('the practice page shows one that fits, one that doesn’t and one that loses almost nothing', () => {
  const made = practiceLeads().filter((l) => l.check); assert.deepEqual(made.map((l) => check(l.check!.answers).next), ['call', 'plan', 'keep', 'call', 'plan']); assert.deepEqual(made.map((l) => l.pathway), ['dental', 'dental', 'dental', 'general', 'general']); assert.deepEqual(made.map((l) => score(l as Lead).group), ['hot', 'learning', 'learning', 'hot', 'learning']);
});
test('the website leads to the check, and the call is the smaller button', () => {
  const read = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'), hero = read('src/components/Hero.tsx'); assert.ok(hero.indexOf('/${MAIN}') < hero.indexOf('href={BOOKING_LINK}') && hero.includes('/${MAIN}')); assert.match(read('src/components/Header.tsx'), /OTHER : MAIN;/); assert.match(read('src/components/Header.tsx'), /: 'Lost Patient Check'\}/);
  assert.match(read('src/app/privacy-policy/page.tsx'), /we never ask for a patient’s name or details/); assert.match(read('public/free-tools/lost-patient-check.html'), /Lost Patient Check/);
});
