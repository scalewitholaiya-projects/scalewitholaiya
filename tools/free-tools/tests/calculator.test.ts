import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, FIND, UNITS, fieldWording, finishedMonths, readCurrency, sampleEntry } from '../src/calculator/data.v1.ts';
import { ceil, frac, parse, toFixed } from '../src/fraction.ts';
import { activeFields, assess, emptyEntry, fieldErrors, isCurrency, moneyPlaces, setupErrors } from '../src/calculator/model.ts';
import type { Entry, Field } from '../src/calculator/model.ts';
import { buildPdf } from '../src/calculator/pdf.ts';
import { buildReport, moneyFormat, reportText, resultEmail } from '../src/calculator/report.ts';

const AT = '2026-12-22T10:00:00+00:00';
const now = new Date(2026, 11, 22);
/** The brief's detailed example, typed as percentages. */
const detailed = (values: Partial<Record<Field, string>> = {}, more: Partial<Entry> = {}): Entry => ({
  ...emptyEntry(), unit: 'enquiry', currency: 'USD', month: '2026-11', mode: 'detailed', evidence: 'records', basis: 'target', how: 'percent', margin: 'percent', ...more,
  values: { N: '200', E0: '60', R0: '15', E1: '90', V: '500', M: '40', C: '500', S: '3000', L: '0', P: '12', ...values },
});
const direct = (values: Partial<Record<Field, string>> = {}, more: Partial<Entry> = {}): Entry => ({
  ...detailed({}, { mode: 'direct', ...more }), values: { N: '500', B0: '10', B1: '15', V: '500', M: '40', C: '0', S: '0', L: '0', P: '12', ...values },
});
const run = (e: Entry) => assess(e, AT);
const fig = (a: Parameters<typeof toFixed>[0] | null) => (a === null ? null : Number(toFixed(a, 2)));

test('fractions are exact, round halves away from zero and never show minus zero', () => {
  assert.equal(toFixed(parse('0.1'), 2), '0.10');
  assert.equal(toFixed(frac(5, 1000), 2), '0.01');
  assert.equal(toFixed(frac(-5, 1000), 2), '-0.01');
  assert.equal(toFixed(frac(-1, 1000), 2), '0.00');
  assert.equal(ceil(frac(5, 2)), 3n);
  assert.equal(ceil(frac(-5, 2)), -2n);
  assert.throws(() => frac(1, 0), RangeError);
});

test('detailed example: every figure in the brief', () => {
  const r = run(detailed());
  const d = r.derived!;
  assert.deepEqual([d.baselineSales, d.candidateSales, d.currentRevenue, d.newRevenue, d.full.revenue, d.full.gross, d.full.monthly, d.firstYearNet, d.investment, d.roi].map(fig),
    [18, 27, 9000, 13500, 4500, 1800, 1300, 12600, 9000, 140]);
  assert.ok(d.payback.kind === 'months' && fig(d.payback.months) === 2.31 && !d.payback.beyond);
  assert.deepEqual([d.breakEvenOngoing, d.breakEvenPeriod], [3n, 4n]);
  assert.deepEqual([fig(d.half.monthly), fig(d.none.monthly)], [400, -500]);
  assert.deepEqual(r.actions, ['pilot']);
  const v = buildReport(r);
  assert.equal(v.headline, 'This could be worth $1,300 a month');
  assert.match(v.lead, /from 9 to 13\.5 out of every 100 enquiries.*9 more sales a month.*\$500 in new monthly costs.*\$1,300 more each month/);
});

test('the example typed as counts and costs gives the same answer', () => {
  const byCount = assess(sampleEntry(now), AT, true).derived!;
  const byPercent = run(detailed()).derived!;
  assert.deepEqual(byCount, byPercent);
});

test('limits: K 3, K 0, blank K, slow start and a worse result', () => {
  const k3 = run(detailed({ K: '3' }));
  assert.deepEqual([k3.derived!.full.monthly, k3.derived!.full.net, k3.derived!.unmet].map(fig), [100, -1800, 6]);
  assert.deepEqual(k3.actions, ['capacity', 'recover']);
  assert.match(buildReport(k3).capacity!, /handle 3 extra.*bring 9, so 6/);
  const k0 = run(detailed({ K: '0' }));
  assert.equal(fig(k0.derived!.full.monthly), -500);
  assert.equal(buildReport(k0).headline, 'You have no room for more sales yet');
  assert.match(buildReport(run(detailed())).capacity!, /weren’t sure/);
  assert.equal(fig(run(detailed({ L: '2' })).derived!.firstYearNet), 9000);
  const worse = run(detailed({ E1: '50' }));
  assert.deepEqual([worse.derived!.full.delta, worse.derived!.full.monthly].map(fig), [-3, -1100]);
  assert.match(buildReport(worse).lead, /3 fewer sales a month.*\$1,100 less each month/);
  assert.equal(buildReport(worse).headline, 'This change could mean fewer sales');
});

test('direct example: no costs, no return ratio, and time is asked for', () => {
  const r = run(direct());
  const d = r.derived!;
  assert.deepEqual([d.full.revenue, d.annualRevenue, d.full.monthly].map(fig), [12500, 150000, 5000]);
  assert.equal(d.roi, null);
  assert.equal(d.payback.kind, 'none');
  assert.deepEqual(r.actions, ['pilot', 'time']);
  // Leftover answers from the other mode are ignored.
  assert.deepEqual(run(direct({ E0: '99', R0: 'rubbish', E1: '1', R1: '3' })).derived, d);
});

test('awkward inputs: late start, zero price, no enquiries and payback past the end', () => {
  const late = run(detailed({ L: '12', P: '12' })).derived!;
  assert.equal(fig(late.activeMonths), 0);
  assert.equal(late.breakEvenPeriod, null);
  assert.equal(fig(late.full.net), -9000);
  assert.ok(late.payback.kind === 'months' && late.payback.beyond);
  const free = run(detailed({ V: '0' })).derived!;
  assert.equal(free.breakEvenOngoing, null);
  assert.equal(free.payback.kind, 'never');
  const none = run(detailed({ N: '0' }));
  assert.deepEqual([fig(none.derived!.full.delta), fig(none.derived!.full.monthly)], [0, -500]);
  assert.deepEqual(none.actions, ['measure', 'trial']);
  const slow = run(detailed({ S: '13000', P: '6' })).derived!;
  assert.ok(slow.payback.kind === 'months' && fig(slow.payback.months) === 10 && slow.payback.beyond);
  const noSetup = run(detailed({ S: '0', E1: '61' }));
  assert.match(buildReport(noSetup).costs[1].answer, /no setup cost to earn back\. You would still lose/);
  assert.deepEqual(run(detailed({ C: '1000' })).actions, ['sensitive']);
});

test('running total ends at the chosen-period total', () => {
  for (const L of ['0', '2', '12']) {
    const d = run(detailed({ L, P: '18' })).derived!;
    assert.equal(d.running.length, 19);
    assert.equal(fig(d.running[0]), -3000);
    assert.deepEqual(d.running[18], d.full.net);
  }
});

test('missing numbers and zero counts give a way to measure, never a forecast', () => {
  const unknown = run(detailed({ R0: '' }, { unknown: { R0: true } }));
  assert.equal(unknown.derived, null);
  assert.deepEqual([unknown.missing, unknown.actions], [['R0'], ['measure']]);
  const v = buildReport(unknown);
  assert.equal(v.find.length, 1);
  assert.deepEqual([v.numbers, v.cases, v.costs, v.derivation], [[], [], [], []]);
  for (const values of [{ N: '0', engaged: '0', wins: '0' }, { N: '5', engaged: '0', wins: '0' }]) {
    const r = run(detailed(values, { how: 'counts' }));
    assert.equal(r.derived, null);
    assert.deepEqual(r.actions, ['measure']);
  }
  assert.equal(run(detailed({}, { evidence: 'estimate' })).actions[0], 'measure');
  assert.match(buildReport(run(detailed({}, { evidence: 'partial' }))).notice!, /rough idea/);
});

test('bad entries are refused with a plain reason and never become zero', () => {
  const error = (values: Partial<Record<Field, string>>, f: Field, more: Partial<Entry> = {}) => {
    const e = detailed(values, more);
    return { ...fieldErrors(e, 'today'), ...fieldErrors(e, 'change') }[f];
  };
  assert.match(error({ E0: '101' }, 'E0')!, /100/);
  assert.match(error({ E0: '1.23456' }, 'E0')!, /4 digits/);
  assert.match(error({ N: '' }, 'N')!, /type a number/);
  assert.match(error({ N: '2.5' }, 'N')!, /whole number/);
  assert.match(error({ N: '-1' }, 'N')!, /below zero/);
  assert.match(error({ N: '1000000001' }, 'N')!, /too big/);
  assert.match(error({ V: '1000000000001' }, 'V')!, /too big/);
  assert.match(error({ V: '1.234' }, 'V')!, /2 digits/);
  assert.match(error({ V: '1.2' }, 'V', { currency: 'JPY' })!, /no smaller coins/);
  for (const bad of ['abc', '1e5', 'Infinity', 'NaN', '1,00', '٣', '0x10', '1 000']) assert.match(error({ V: bad }, 'V')!, /digits only/, bad);
  assert.equal(error({ V: '1,500.50' }, 'V'), undefined);
  assert.equal(error({ K: '' }, 'K'), undefined);
  assert.match(error({ L: '13' }, 'L')!, /0 to 12/);
  assert.match(error({ P: '0' }, 'P')!, /1 to 36/);
  assert.match(error({ L: '' }, 'L')!, /number of months/);
  assert.match(error({ cost: '501' }, 'cost', { margin: 'cost' })!, /loses money/);
  assert.match(error({ N: '10', engaged: '11', wins: '1' }, 'engaged', { how: 'counts' })!, /more than the 10/);
  assert.match(error({ N: '10', engaged: '5', wins: '6' }, 'wins', { how: 'counts' })!, /more than the 5/);
  assert.throws(() => run(detailed({ E0: '101' })), /Cannot calculate/);
  assert.equal(Object.keys(setupErrors(emptyEntry())).length, 6);
  assert.ok(setupErrors(detailed({}, { currency: 'XXZ' })).currency);
});

test('currency: codes, names and correct small units', () => {
  const list = [{ code: 'NGN', name: 'Nigerian Naira' }];
  for (const typed of ['ngn', ' NGN ', 'NGN – Nigerian Naira', 'nigerian naira']) assert.equal(readCurrency(typed, list), 'NGN');
  for (const typed of ['', 'NG', 'ZZZ', 'NGNX']) assert.equal(readCurrency(typed, list), '');
  assert.ok(isCurrency('GBP') && !isCurrency('ABC'));
  assert.deepEqual(['JPY', 'NGN', 'KWD'].map(moneyPlaces), [0, 2, 3]);
  assert.equal(moneyFormat('NGN')(frac(1500)), '₦1,500');
  assert.equal(moneyFormat('NGN', true)(frac(3001, 2)).replace(/\s/g, ' '), 'NGN 1,500.50');
  assert.deepEqual(finishedMonths(new Date(2026, 0, 31)).slice(0, 2), ['2025-12', '2025-11']);
});

test('every question reads in plain words for every kind of business', () => {
  const jargon = /\b(contribution|revenue|cohort|baseline|conversion|incremental|margin|engaged|candidate|capacity|ROI|break-even|gross|net|fulfil|opportunit)/i;
  for (const unit of Object.keys(UNITS) as (keyof typeof UNITS)[]) for (const mode of ['detailed', 'direct'] as const) for (const how of ['counts', 'percent'] as const) for (const basis of ['target', 'measured'] as const) {
    const e = detailed({}, { unit, unitName: 'bookings', mode, how, basis, sameClose: false });
    for (const f of [...activeFields(e, 'today'), ...activeFields(e, 'change')]) {
      const w = fieldWording(f, e);
      assert.match(w.question, /\?$/);
      assert.doesNotMatch(`${w.question} ${w.help}`, jargon, f);
    }
  }
  for (const t of [...Object.values(ACTIONS), ...Object.values(FIND)].map((o) => JSON.stringify(o))) assert.doesNotMatch(t, jargon);
  assert.doesNotMatch(reportText(run(detailed())), jargon);
});

test('3,000 mixed entries never print broken values and keep the invariants', () => {
  let seed = 7;
  const pick = <T>(list: readonly T[]): T => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[seed % list.length]; };
  let finished = 0;
  for (let i = 0; i < 3000; i++) {
    const e = detailed({
      N: pick(['0', '1', '7', '200', '1000000000']), engaged: pick(['0', '1', '7']), wins: pick(['0', '1']),
      E0: pick(['0', '33.3333', '100']), R0: pick(['0', '15', '100']), B0: pick(['0', '9', '100']), E1: pick(['0', '50', '100']), R1: pick(['0', '20', '100']), B1: pick(['0', '9', '14.5']),
      V: pick(['0', '1', '500', '1000000000000']), cost: pick(['0', '1']), M: pick(['0', '40', '100']), C: pick(['0', '1', '500']), S: pick(['0', '3000']), K: pick(['', '0', '3']), L: pick(['0', '3', '12']), P: pick(['1', '12', '36']),
    }, { mode: pick(['detailed', 'direct'] as const), how: pick(['counts', 'percent'] as const), margin: pick(['cost', 'percent'] as const), sameClose: pick([true, false]), evidence: pick(['records', 'partial', 'estimate'] as const), currency: pick(['NGN', 'JPY', 'KWD']), unknown: pick([{}, {}, {}, { V: true }]) });
    if (Object.keys({ ...fieldErrors(e, 'today'), ...fieldErrors(e, 'change') }).length) continue;
    const r = run(e);
    finished++;
    assert.ok(r.actions.length >= 1 && r.actions.length <= 3);
    assert.equal(r.derived === null, r.missing.length > 0);
    assert.doesNotMatch(reportText(r, '2026-01-05'), /NaN|Infinity|undefined|null|\[object|-0\b(?!\.)/);
    if (i % 100 === 0) assert.doesNotMatch(Buffer.from(buildPdf(r, '2026-01-05')).toString('latin1'), /NaN|undefined|Infinity/);
  }
  assert.ok(finished > 1000, `${finished} usable entries`);
});

test('email, PDF and text use the same result; measured changes never claim a cause', () => {
  const r = run(detailed({}, { basis: 'measured', currency: 'NGN' }));
  assert.match(resultEmail(r, 'Amina').lines.join(' '), /Hi Amina,.*₦1,300 a month.*not a promise/);
  assert.match(reportText(r), /can’t prove the change caused the difference/);
  const pdf = Buffer.from(buildPdf(r)).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-') && pdf.includes('NGN'));
  assert.doesNotMatch(pdf, / \? /, 'every sign in the workings prints');
});
