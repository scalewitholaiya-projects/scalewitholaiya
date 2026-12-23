import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECKS, CHOICES, COPY, GROUPS, NUMBERS, REASONS, TASKS, sampleEntry } from '../src/checklist/data.v1.ts';
import { assess, changedJob, emptyEntry, emptyJob, jobErrors, jobsErrors, rank, rateJob, readNumber } from '../src/checklist/model.ts';
import type { CheckAnswer, Entry, Job } from '../src/checklist/model.ts';
import { buildPdf } from '../src/checklist/pdf.ts';
import { buildReport, duration, jobCards, planFor, reportText, resultEmail, trialSheet } from '../src/checklist/report.ts';
import { frac, toFixed } from '../src/fraction.ts';

const AT = '2026-12-22T10:00:00+00:00';
/** The brief's example job. */
const job = (more: Partial<Job> = {}): Job => ({ ...emptyJob(), F: '40', T: '6', R: '2', W: '20', p: '2', d: '2', u: '1', sensitive: 'no', approved: 'yes', timing: 'measured', ...more });
const entry = (jobs: Record<string, Job>, more: Partial<Entry> = {}): Entry => ({ ...emptyEntry(), goal: 'time', picked: Object.keys(jobs), jobs, ...more });
const yes = (n: number, rest: CheckAnswer = 'no'): CheckAnswer[] => Array.from({ length: 10 }, (_, i) => (i < n ? 'yes' : rest));
const fig = (a: Parameters<typeof toFixed>[0], per = 1) => Number(toFixed(frac(a.n, a.d * BigInt(per)), 2));

test('the brief’s 24 jobs are all here, in six areas plus your own', () => {
  assert.equal(TASKS.length, 24);
  assert.equal(new Set(TASKS.map((t) => t.id)).size, 24);
  assert.equal(GROUPS.length, 7);
  assert.equal(CHECKS.length, 10);
  assert.equal(NUMBERS.length + CHOICES.length, 10);
});

test('worked example: 140 minutes, 2.33 hours, 10.11 a month, score 88', () => {
  const j = rateJob('c1', job());
  assert.deepEqual([fig(j.weekly!), fig(j.weekly!, 60), fig(j.monthly!, 60), j.score, j.category], [140, 2.33, 10.11, 88, 'pilot']);
  assert.match(reportText(assess(entry({ c1: job() }), AT)), /40 × \(6 − 2\) − 20 = 140 minutes a week\. That is 2\.33 hours a week, or 10\.11 a month/);
});

test('worked example: check 6 open holds it; nine done leaves day 7', () => {
  const six = yes(10); six[5] = 'no';
  const held = assess(entry({ c1: job() }, { checks: { c1: six } }), AT);
  // Later ticks cannot cancel an earlier hold.
  assert.deepEqual([held.stage, held.passed, held.actions], ['fix', 9, [{ kind: 'check', job: 'c1', n: 5 }]]);
  assert.match(buildReport(held).actions[0].text, /practise stopping it/);
  const nine = assess(entry({ c1: job() }, { checks: { c1: yes(9) } }), AT);
  assert.deepEqual([nine.stage, nine.passed, nine.actions.map((a) => a.kind)], ['supervised', 9, ['signoff', 'check']]);
  assert.equal(buildReport(nine).numbers[1].value, '9 of 10');
  assert.match(buildReport(nine).actions[1].text, /first week/);
});

test('each stage of the ten checks', () => {
  const stage = (checks: CheckAnswer[], more: Partial<Job> = {}) => assess(entry({ c1: job(more) }, { checks: { c1: checks }, chosen: 'c1' }), AT).stage;
  assert.deepEqual([yes(0), yes(5), yes(6), yes(8), yes(9), yes(10)].map((c) => stage(c)), ['fix', 'fix', 'practise', 'practise', 'supervised', 'review']);
  assert.equal(stage(yes(6, '')), 'practise');
  // A job that scores 50 to 74 stays with made-up examples.
  assert.equal(stage(yes(10), { p: '1', d: '1' }), 'practise');
  assert.equal(stage(yes(10), { sensitive: 'unsure' }), 'blocked');
  assert.match(buildReport(assess(entry({ c1: job() }, { checks: { c1: yes(10) } }), AT)).lead, /still needs a clear yes/);
});

test('exactly 60 minutes scores 100, 59 scores 88', () => {
  const best = { p: '2', d: '2', u: '2' } as const;
  assert.deepEqual([rateJob('c1', job({ ...best, F: '10', T: '10', R: '4', W: '0' })).score, rateJob('c1', job({ ...best, F: '10', T: '10', R: '4', W: '1' })).score], [100, 88]);
});

test('more checking than doing shows added work and stays manual', () => {
  const r = assess(entry({ c1: job({ R: '9' }) }), AT);
  assert.deepEqual([fig(r.jobs[0].weekly!), r.jobs[0].parts!.h, r.jobs[0].category, r.selected], [-140, 0, 'manual', null]);
  assert.match(jobCards(r.entry)[0].rows[2].value, /2 hours 20 minutes more work/);
  assert.equal(rateJob('c1', job({ F: '0' })).reasons[0], 'never');
  assert.deepEqual(rateJob('c1', job({ T: '2', W: '0' })).reasons, ['nogain']);
});

test('a perfect score without approval is still held, with every reason listed', () => {
  const j = rateJob('c1', job({ u: '2', approved: 'unsure' }));
  assert.deepEqual([j.score, j.category, j.eligible], [100, 'hold', false]);
  assert.deepEqual(rateJob('c1', job({ sensitive: 'yes', approved: 'no', u: '0', T: '', p: '0', d: '0' })).reasons, ['sensitive', 'approval', 'undo', 'timing', 'steps', 'details']);
  assert.match(planFor(entry({ c1: job({ approved: 'no' }) }, { plans: { c1: { inputs: 'Real customer files' } } }), j).inputs, /Made-up examples only/);
});

test('unclear steps or poor details go back to basics, and the score never decides alone', () => {
  assert.equal(rateJob('c1', job({ p: '0' })).category, 'standardise');
  assert.equal(rateJob('c1', job({ d: '0' })).category, 'standardise');
  for (const p of ['1', '2'] as const) for (const d of ['1', '2'] as const) for (const u of ['1', '2'] as const) for (const W of ['20', '159']) {
    const j = rateJob('c1', job({ p, d, u, W }));
    assert.ok(j.eligible && j.score! >= 50);
    assert.equal(j.category, j.score! >= 75 ? 'pilot' : 'rehearse');
  }
});

test('no jobs, all held, and ties', () => {
  assert.throws(() => assess(emptyEntry(), AT), /Cannot assess/);
  assert.deepEqual(Object.keys(jobsErrors(emptyEntry())), ['goal', 'jobs']);
  const none = assess(entry({ a3: job({ sensitive: 'yes' }), c1: job({ T: '' }) }), AT);
  assert.deepEqual([none.selected, none.order, none.stage], [null, [], 'none']);
  assert.match(buildReport(none).headline, /None of these/);
  assert.deepEqual(none.actions.map((a) => a.job), ['a3', 'c1'], 'each job gets a first step, with no winner');
  assert.deepEqual(rank(entry({ s2: job(), c1: job(), m1: job() })).order, ['s2', 'c1', 'm1'], 'ties keep the picked order');
  assert.deepEqual(rank(entry({ s2: job({ W: '30' }), c1: job() })).order, ['c1', 's2'], 'then more time back wins');
});

test('missing numbers mean no score and no place in the order; zero is a real answer', () => {
  const missing = rateJob('c1', job({ W: '' }));
  assert.deepEqual([missing.score, missing.weekly, missing.category], [null, null, 'measure']);
  assert.equal(rateJob('c1', job({ W: '0' })).score, 88);
  assert.equal(jobCards(entry({ c1: job({ R: '' }) }))[0].place, 'Not ready yet');
});

test('changing how a job works clears its tests only, and only for that job', () => {
  const e = entry({ c1: job(), s2: job() }, { checks: { c1: yes(10), s2: yes(10) } });
  assert.equal(changedJob(e, 'c1'), true);
  assert.deepEqual(e.checks.c1, yes(6, ''));
  assert.deepEqual(e.checks.s2, yes(10));
  assert.match(buildReport(assess({ ...e, chosen: 'c1' }, AT)).notices.join(' '), /checks 7 to 10 again/);
  assert.equal(changedJob(e, 'c1'), false, 'nothing left to clear');
});

test('bad entries are refused in plain words and never become zero', () => {
  const error = (raw: string, f: 'F' | 'T' = 'T') => { const r = readNumber(raw, f); return 'error' in r ? r.error : ''; };
  assert.match(error('-1'), /below zero/);
  assert.match(error('2.5', 'F'), /whole number/);
  assert.match(error('100001', 'F'), /100,000/);
  assert.match(error('10081'), /10,080/);
  assert.match(error('1.234'), /2 digits/);
  for (const bad of ['abc', '1e3', 'NaN', 'Infinity', '1,00']) assert.match(error(bad), /digits only/, bad);
  assert.deepEqual(readNumber(' ', 'T'), { empty: true });
  assert.deepEqual(Object.keys(jobErrors(undefined)), ['p', 'd', 'u', 'sensitive', 'approved', 'timing']);
  const own = { title: 'x'.repeat(101), trigger: ' ', output: 'ok', pause: 'ok' };
  assert.deepEqual(Object.keys(jobsErrors({ ...emptyEntry(), goal: 'time', picked: ['own'], own })), ['own-title', 'own-trigger']);
});

test('times read naturally', () => {
  assert.deepEqual([frac(1), frac(45), frac(5, 2), frac(60), frac(61), frac(140), frac(-120), frac(0)].map(duration),
    ['1 minute', '45 minutes', '2.5 minutes', '1 hour', '1 hour 1 minute', '2 hours 20 minutes', '2 hours', '0 minutes']);
});

test('plain words everywhere, and no promise of savings', () => {
  const jargon = /\b(automat(e|ion)|workflow|trigger|maintenance|exception|baseline|standardise|eligible|pilot|rehears|synthetic|safeguard|rollback|revenue|savings?)\b/i;
  for (const t of [TASKS, CHECKS, NUMBERS, CHOICES, REASONS, COPY].map((x) => JSON.stringify(x).replaceAll('"trigger":', ''))) assert.doesNotMatch(t, jargon);
  const r = assess(sampleEntry(), AT, true);
  assert.doesNotMatch(reportText(r), jargon);
  assert.match(resultEmail(r, 'Amina').lines.join(' '), /Hi Amina,.*2 hours 20 minutes.*not a promise/);
});

test('trial sheet has the seven columns and ten blank rows', () => {
  const rows = trialSheet().trim().split('\r\n');
  assert.equal(rows.length, 11);
  assert.ok(rows.every((l) => l.split('","').length === 7));
});

test('2,000 mixed entries never print broken values', () => {
  let seed = 11;
  const pick = <T>(list: readonly T[]): T => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[(seed >> 8) % list.length]; };
  for (let i = 0; i < 2000; i++) {
    const make = (): Job => ({ F: pick(['', '0', '1', '40', '100000']), T: pick(['', '0', '6', '10080', '2.5']), R: pick(['', '0', '2', '10080']), W: pick(['', '0', '20', '59.99']), p: pick(['0', '1', '2']), d: pick(['1', '2', '0']), u: pick(['0', '1', '2']), sensitive: pick(['no', 'no', 'yes', 'unsure']), approved: pick(['yes', 'yes', 'no', 'unsure']), timing: pick(['measured', 'mixed', 'estimate']) });
    const ids = ['c1', 'own', 'r4'].slice(0, 1 + (i % 3));
    const e = entry(Object.fromEntries(ids.map((id) => [id, make()])), { own: { title: '<b>Stock</b>', trigger: 'Low', output: 'Order', pause: 'Price up' }, chosen: pick(['', 'c1', 'gone']), checks: { c1: Array.from({ length: 10 }, () => pick(['', 'yes', 'yes', 'no'] as const)) } });
    const r = assess(e, AT);
    assert.ok(r.actions.length >= 1 && r.actions.length <= 3);
    assert.ok(r.order.every((id) => r.jobs.find((j) => j.id === id)!.eligible));
    const text = reportText(r, '2026-01-05');
    assert.doesNotMatch(text, /NaN|Infinity|undefined|null|\[object/);
    if (i % 100 === 0) assert.doesNotMatch(Buffer.from(buildPdf(r)).toString('latin1'), /NaN|undefined| \? /);
  }
});
