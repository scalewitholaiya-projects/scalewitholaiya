import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS } from '../src/assessment/data.v1.ts';
import { answersFromString } from '../src/assessment/scoring.ts';
import { toFixed } from '../src/fraction.ts';
import { TASKS } from '../src/checklist/data.v1.ts';
import { CARDS } from '../src/prompts/data.v1.ts';
import { COPY, MATCH, sampleEntry } from '../src/diagnostic/data.v1.ts';
import { assess, emptyEntry, ownerErrors, startErrors } from '../src/diagnostic/model.ts';
import type { Entry } from '../src/diagnostic/model.ts';
import { buildPdf } from '../src/diagnostic/pdf.ts';
import { buildReport, reportText, resultEmail } from '../src/diagnostic/report.ts';

const NOW = new Date(2026, 5, 15, 9, 30);
const AT = '2026-06-15T09:30:00+01:00';
const fill = (c: string) => answersFromString(c.repeat(24));
/** Every answer the best it can be, with money and jobs left out. */
const plain = (more: Partial<Entry> = {}): Entry => ({
  ...emptyEntry(), profile: { sells: 'services', workers: 'solo', preference: 'Unsure' }, answers: fill('3'),
  aim: 'unsure', period: 'days', money: 'skip', jobs: 'no', owner: 'me', time: 'some', ...more,
});
const full = (change?: (e: Entry) => void) => { const e = sampleEntry(NOW); change?.(e); return e; };
const run = (e: Entry) => assess(e, AT);
const ids = (e: Entry) => run(e).steps.map((s) => s.id);

describe('the brief’s fixtures', () => {
  test('A: the three examples together keep 52.8%, 1,300 and 140 minutes apart, and practise stopping first', () => {
    const r = run(full());
    assert.equal(r.check.derived.overall!.toFixed(1), '52.8');
    assert.equal(toFixed(r.money!.derived!.full.monthly, 0), '1300');
    assert.equal(toFixed(r.jobs!.jobs.find((j) => j.id === 'c1')!.weekly!, 0), '140');
    assert.deepEqual([r.rule, r.steps[0].id], ['job', 'check-5']);
    const v = buildReport(r, '2026-06-15');
    assert.equal(v.headline, 'Start here: A way to stop it');
    assert.deepEqual(v.numbers.map((n) => n.value), ['52.8%', '+$1,300', '2 hours 20 minutes']);
    assert.match(v.lead, /^This is for “Answer the same common questions”/);
    assert.equal(v.nextMeasure, 'Minutes for each one, and how many needed fixing');
    assert.match(reportText(r), /don’t add them together. The money is not what you’d earn/);
  });
  test('B: changing A1 to “No” puts customer details first; changing it back restores the first step', () => {
    const before = ids(full());
    const r = run(full((e) => { e.answers.A1 = '0'; }));
    assert.deepEqual([r.rule, r.steps[0].id, r.over], ['safety', 'A1', 'job']);
    const v = buildReport(r);
    assert.match(v.safety!.intro, /made-up examples only/);
    assert.match(v.moneyIntro, /^Treat this as an example only/);
    assert.match(v.jobs!.brief.find((b) => b.label === 'Details it may use')!.value, /^Made-up examples only/);
    assert.ok(v.over);
    assert.deepEqual(ids(full()), before);
  });
  test('C: all “Every time” with nothing else asks for a test on purpose, and gives no money or time', () => {
    const r = run(plain());
    assert.deepEqual(r.steps.map((s) => s.id), ['STRESS']);
    const v = buildReport(r);
    assert.equal(v.headline, 'Start here: Test it on purpose');
    assert.doesNotMatch(v.why, /gap/);
    assert.equal(v.over, null);
    assert.deepEqual(v.numbers.map((n) => n.value), ['100.0%']);
    assert.equal(v.money, null);
    assert.equal(v.jobs, null);
    assert.ok(v.sheet.every((s) => s.value === 'Not known yet'));
  });
  test('D: all “I’m not sure” with missing numbers checks safety and invents nothing', () => {
    const r = run(full((e) => { e.answers = fill('U'); e.money = 'some'; e.moneyEntry.unknown = { N: true, V: true }; e.jobs = 'no'; }));
    assert.deepEqual(r.steps.map((s) => s.id), ['A1', 'A2', 'A3']);
    const v = buildReport(r);
    assert.deepEqual(v.numbers, []);
    assert.equal(v.money, null);
    assert.equal(v.safety!.items.length, 4, 'every safety point shows, not only three');
    assert.equal(v.sheet.find((s) => s.topic === 'How many people asked')!.value, 'Not known yet');
    assert.equal(v.sheet.find((s) => s.topic === 'How many bought')!.value, '18');
    assert.doesNotMatch(v.moneyIntro, /\d/);
  });
  test('E: wanting sales with no room for more puts room first', () => {
    const r = run(full((e) => { e.answers = fill('3'); e.jobs = 'no'; e.moneyEntry.values.K = '0'; }));
    assert.deepEqual([r.rule, r.steps[0].id], ['capacity', 'capacity']);
    assert.match(buildReport(r).steps[0].because, /handle 0 extra sales/);
  });
});

describe('what comes first', () => {
  test('safety, then an owner, then the rest', () => {
    assert.deepEqual(ids(full((e) => { e.owner = 'undecided'; e.answers.A2 = 'X'; })).slice(0, 2), ['A2', 'owner']);
    assert.equal(ids(full((e) => { e.owner = 'undecided'; }))[0], 'owner');
    assert.equal(ids(plain({ owner: 'undecided', answers: { ...fill('U'), A1: '3', A2: '3', A3: '3', A4: '3' } }))[0], 'owner');
  });
  test('an owner step never repeats “Someone in charge”', () => {
    const list = ids(plain({ owner: 'undecided', answers: { ...fill('3'), D2: '0', D3: '1' } }));
    assert.deepEqual(list, ['owner', 'D3']);
  });
  test('too few answers: the first missing one comes before a chosen job', () => {
    const r = run(full((e) => { e.answers = { ...fill('U'), A1: '3', A2: '3', A3: '3', A4: '3' }; }));
    assert.deepEqual([r.rule, r.steps[0].id], ['evidence', 'D1']);
  });
  test('nothing applies: ask what does, and still hold real use', () => {
    const r = run(plain({ answers: fill('X') }));
    assert.deepEqual([r.rule, r.steps[0].id, r.hold.check], ['scope', 'SCOPE', true]);
    assert.equal(buildReport(r).headline, 'Let’s find out what applies to you');
  });
  test('weak sales numbers lead only when more sales is the goal', () => {
    for (const change of [(e: Entry) => { e.money = 'skip'; }, (e: Entry) => { e.moneyEntry.evidence = 'estimate'; }, (e: Entry) => { e.guesses.wins = true; }, (e: Entry) => { e.moneyEntry.unknown.V = true; }]) {
      assert.equal(ids(full(change))[0], 'numbers');
      assert.equal(ids(full((e) => { change(e); e.aim = 'admin'; }))[0], 'check-5');
    }
    // A guess about the price does not hide a real count.
    assert.equal(ids(full((e) => { e.guesses.V = true; }))[0], 'check-5');
  });
  test('a change that costs more than it brings is tried by hand first', () => {
    assert.equal(run(full((e) => { e.moneyEntry.values.C = '5000'; })).rule, 'trial');
  });
  test('a risky chosen job holds everything and is explained', () => {
    const r = run(full((e) => { e.jobsEntry.chosen = 'a3'; }));
    assert.deepEqual([r.rule, r.steps[0].id, r.hold.job], ['safety', 'sensitive', true]);
    assert.match(buildReport(r).safety!.items[0].topic, /^Check bills for mistakes: keep/);
  });
  test('no job is ready: getting the basics clear leads', () => {
    const r = run(full((e) => { e.jobsEntry.picked = ['c1', 's3']; e.jobsEntry.jobs.c1.approved = 'no'; e.jobsEntry.jobs.s3.p = '0'; }));
    assert.deepEqual([r.rule, r.steps[0].id], ['job', 'steps']);
  });
  test('all ten checks done: test one tricky case', () => {
    const r = run(full((e) => { e.jobsEntry.checks.c1 = Array(10).fill('yes'); }));
    assert.equal(r.steps[0].id, 'exception');
  });
  test('under an hour a week gives one step, and still shows every safety point', () => {
    const r = run(full((e) => { e.time = 'under'; e.answers = fill('0'); }));
    assert.equal(r.steps.length, 1);
    assert.equal(buildReport(r).safety!.items.length, 4);
  });
  test('leaving parts out never changes the score', () => {
    const score = (e: Entry) => run(e).check.derived.overall;
    assert.equal(score(full((e) => { e.money = 'no'; e.jobs = 'no'; })), score(full()));
  });
});

describe('the report', () => {
  test('each part of the business has the brief’s job, prompt and measure', () => {
    assert.deepEqual(AREAS.map((a) => [MATCH[a].task, MATCH[a].prompt]), [['r1', 'P24'], ['m1', 'P02'], ['s3', 'P05'], ['c1', 'P07'], ['o4', 'P08'], ['r3', 'P09']]);
    for (const a of AREAS) { assert.ok(TASKS.some((t) => t.id === MATCH[a].task)); assert.ok(CARDS.some((c) => c.id === MATCH[a].prompt)); }
  });
  test('names both periods, and says when the visitor chose another job', () => {
    const v = buildReport(run(full((e) => { e.period = 'other'; e.periodName = 'March and April'; })));
    const facts = Object.fromEntries(v.facts.map((f) => [f.label, f.value]));
    assert.equal(facts['Your business check covers'], 'March and April');
    assert.equal(facts['Your sales numbers cover'], 'May 2026');
    assert.match(v.choice!, /pointed to “Spot prices.*You chose “Answer the same/);
  });
  test('one owner and one review date everywhere', () => {
    const v = buildReport(run(full((e) => { e.owner = 'named'; e.ownerName = 'Amina'; e.review = '2026-07-20'; e.jobsEntry.plans.c1 = { owner: 'Someone old' }; })), '2026-06-15');
    assert.equal(v.jobs!.brief.find((b) => b.label === 'Who is in charge')!.value, 'Amina');
    assert.equal(v.jobs!.brief.find((b) => b.label === 'When you’ll look at it again')!.value, '20 Jul 2026');
    assert.equal(v.facts.find((f) => f.label === 'Look at it again on')!.value, '20 Jul 2026');
    assert.equal(buildReport(run(full()), '2026-06-15').review, '14 Jul 2026');
  });
  test('says which numbers are guesses', () => {
    const v = buildReport(run(full((e) => { e.money = 'some'; e.guesses = { V: true, K: true }; })));
    assert.deepEqual(v.guesses[0], 'What a new customer usually pays: USD 500');
    assert.ok(v.money!.notice);
  });
  test('answers are kept as they were: changing them later cannot change the plan', () => {
    const e = full();
    const r = run(e);
    e.answers.A1 = '0'; e.moneyEntry.values.N = '9'; e.jobsEntry.jobs.c1.F = '1';
    assert.equal(r.check.derived.overall!.toFixed(1), '52.8');
    assert.equal(r.entry.moneyEntry.values.N, '200');
    assert.deepEqual(r.exclusions.slice(0, 3), ['one combined score', 'time turned into money', 'sales credited to the chosen job']);
  });
  test('missing answers are refused, one message each', () => {
    assert.deepEqual(Object.keys(startErrors(emptyEntry())), ['sells', 'workers', 'preference', 'aim', 'period']);
    assert.deepEqual(Object.keys(startErrors(plain({ period: 'other', periodName: ' ' }))), ['periodName']);
    assert.deepEqual(Object.keys(ownerErrors(plain({ owner: 'named' }))), ['ownerName']);
    assert.throws(() => run(plain({ answers: {} })), /D1/);
    assert.throws(() => run(plain({ money: 'yes' })), /money/);
    assert.throws(() => run(plain({ jobs: 'yes' })), /jobs/);
  });
  test('no broken words in any mix of answers, on the page, in the copy, the email or the PDF', () => {
    let seed = 7;
    const pick = <T>(list: readonly T[]): T => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[Math.floor((seed / 2147483648) * list.length)]; };
    for (let i = 0; i < 250; i++) {
      const e = full((x) => {
        x.answers = answersFromString(Array.from({ length: 24 }, () => pick([...'0123UX', '3', '3', '2'])).join(''));
        x.profile = { sells: pick(['services', 'products', 'both', 'other']), workers: pick(['solo', 'team', 'mixed']), preference: pick([...AREAS, 'Unsure']) };
        x.aim = pick(['sales', 'faster', 'admin', 'mistakes', 'unsure']); x.period = pick(['days', 'cases', 'other']); x.periodName = 'our busy season';
        x.money = pick(['yes', 'some', 'no', 'skip']); x.jobs = pick(['yes', 'no']); x.owner = pick(['me', 'named', 'undecided']); x.ownerName = 'Ẹniọlá'; x.time = pick(['under', 'some', 'more', 'unsure']);
        const m = x.moneyEntry; m.currency = pick(['NGN', 'JPY', 'USD']); m.values.K = pick(['', '0', '4']); m.values.C = pick(['0', '500', '90000']); m.values.S = pick(['0', '1000000000']); m.unknown.N = pick([true, false, false]); m.values.N = pick(['200', '120', '1000000000']);
        x.jobsEntry.chosen = pick(['', 'c1', 's3', 'a3']); x.jobsEntry.jobs.c1.T = pick(['', '0', '6', '10080']); x.jobsEntry.checks.c1 = Array.from({ length: 10 }, () => pick(['yes', 'yes', 'yes', 'no', '']));
      });
      const r = run(e);
      assert.ok(r.steps.length >= 1 && r.steps.length <= 3);
      assert.equal(new Set(r.steps.map((s) => s.id)).size, r.steps.length);
      if (r.check.safety.hold || r.hold.job) assert.ok(['safety', 'scope'].includes(r.rule));
      const text = `${reportText(r, '2026-06-15')}\n${JSON.stringify(resultEmail(r, 'Amina'))}`;
      assert.doesNotMatch(text, /NaN|Infinity|undefined|null|\[object|\{\{| {2}[a-z]| \.|\.\.(?!\.)/);
      if (i % 10 === 0) assert.doesNotMatch(Buffer.from(buildPdf(r, '')).toString('latin1'), /NaN|undefined|Infinity/);
    }
  });
  test('promises nothing, and offers paid help only when asked', () => {
    const words = `${Object.values(COPY).flat().join(' ')} ${reportText(run(full()))}`;
    assert.doesNotMatch(words, /guarantee|will double|proven|risk-free|only \d+ (places|spots)/i);
    assert.match(COPY.paidStep, /only hear about it if you ask/);
  });
});
