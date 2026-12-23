import test from 'node:test';
import assert from 'node:assert/strict';
import { ANSWERS, AREAS, COPY, QUESTIONS, SAMPLE } from '../src/assessment/data.v1.ts';
import type { Answer, Preference, Profile } from '../src/assessment/data.v1.ts';
import { answersFromString, assess, bandFor, formatPercent, scoreArea } from '../src/assessment/scoring.ts';
import { buildPdf, wrap } from '../src/assessment/pdf.ts';
import { buildReport, localTimestamp, parseDate, reportText } from '../src/assessment/report.ts';

const WHEN = '2026-01-05T09:30:00+00:00';
const team: Profile = { sells: 'services', workers: 'team', preference: 'Unsure' };
const run = (text: string, profile: Partial<Profile> = {}) => assess({ ...team, ...profile }, answersFromString(text), WHEN);
const all = (a: Answer) => a.repeat(24);
const ids = (r: ReturnType<typeof run>) => r.actions.map((a) => a.id);

test('question IDs, areas and order match the brief; every question has plain wording', () => {
  // Areas and codes copied from the brief, which isn't kept here.
  const rows = [
    ['Direction', 'D1'], ['Direction', 'D2'], ['Direction', 'D3'], ['Direction', 'D4'],
    ['Marketing', 'M1'], ['Marketing', 'M2'], ['Marketing', 'M3'], ['Marketing', 'M4'],
    ['Sales', 'S1'], ['Sales', 'S2'], ['Sales', 'S3'], ['Sales', 'S4'],
    ['Support', 'C1'], ['Support', 'C2'], ['Support', 'C3'], ['Support', 'C4'],
    ['Operations', 'O1'], ['Operations', 'O2'], ['Operations', 'O3'], ['Operations', 'O4'],
    ['Data and AI', 'A1'], ['Data and AI', 'A2'], ['Data and AI', 'A3'], ['Data and AI', 'A4'],
  ];
  assert.deepEqual(QUESTIONS.map((q) => [q.area, q.id]), rows);
  const jargon = /\b(process|exceptions|recurring|campaign|channel|qualified|opportunit|escalat|resolution|stakeholder|SOP|metric|baseline|workflow|consequential|draft)/i;
  for (const q of QUESTIONS) for (const words of [q, { ...q, ...q.solo }]) {
    assert.match(words.question, /\?$/);
    for (const text of [q.topic, words.question, words.example, words.action, words.measure]) assert.ok(text && !jargon.test(text), `${q.id}: ${text}`);
  }
});

test('worked example: areas, 52.8%, 24/24 and S1, S3, S2', () => {
  const r = assess(SAMPLE.profile, answersFromString(SAMPLE.answers), WHEN, true);
  assert.deepEqual(r.derived.areas.map((a) => formatPercent(a.percent!)), ['66.7%', '33.3%', '16.7%', '66.7%', '33.3%', '100.0%']);
  assert.equal(formatPercent(r.derived.overall!), '52.8%');
  assert.deepEqual([r.derived.answered, r.derived.applicable], [24, 24]);
  assert.equal(r.derived.band, 'Next: make one job run the same way every time');
  assert.deepEqual(ids(r), ['S1', 'S3', 'S2']);
  assert.equal(r.safety.hold, false);
  assert.equal(r.derived.strongest, 'Data and AI');
  assert.equal(buildReport(r).lead, 'For the next ten enquiries, check how often the same one appears twice. Once you trust the list, start timing how fast you reply.');
  assert.ok(reportText(r).includes(COPY.sampleLabel));
});

test('all 3: 100 and stress test', () => {
  const r = run(all('3'));
  assert.equal(r.derived.overall, 100);
  assert.equal(r.derived.band, 'Next: use what works in more places');
  assert.deepEqual(ids(r), ['STRESS']);
});

test('all 0: 0 with safeguards first, and all four listed', () => {
  const r = run(all('0'));
  assert.equal(r.derived.overall, 0);
  assert.equal(r.derived.band, 'Next: get the basics in place');
  assert.deepEqual(ids(r), ['A1', 'A2', 'A3']);
  assert.deepEqual(r.safety.items.map((i) => i.id), ['A1', 'A2', 'A3', 'A4']);
});

test('all U: no score, verification first', () => {
  const r = run(all('U'));
  assert.equal(r.derived.overall, null);
  assert.equal(r.derived.unresolved.length, 24);
  assert.ok(r.actions.every((a) => a.text.startsWith(COPY.unverifiedPrefix)));
  assert.equal(buildReport(r).headline, 'We need a few more answers');
  assert.ok(r.derived.areas.every((a) => a.status === 'insufficient'));
});

test('all X: no division, scope review only', () => {
  const r = run(all('X'));
  assert.equal(r.derived.overall, null);
  assert.deepEqual(ids(r), ['SCOPE']);
  assert.equal(r.experiment, null);
  assert.ok(r.derived.areas.every((a) => a.status === 'outside' && a.percent === null));
  assert.equal(buildReport(r).plan.length, 0);
});

test('A1 unknown, others 3: 100 with a safety hold and no live-use language', () => {
  const r = run('3333 3333 3333 3333 3333 U333');
  assert.equal(r.derived.overall, 100);
  assert.equal(r.safety.hold, true);
  assert.deepEqual(ids(r), ['A1']);
  const text = reportText(r);
  assert.ok(text.includes('100.0%'));
  assert.ok(text.includes('made-up examples only'));
  assert.ok(!/use what works in more places|one small automation/.test(text));
});

test('one area all X with five valid areas shows five-area scope', () => {
  const r = run('XXXX 2222 2222 2222 2222 2222');
  assert.equal(r.derived.validAreas, 5);
  assert.ok(r.derived.overall !== null);
  assert.ok(buildReport(r).scope.some((s) => s.startsWith('5 of 6 parts')));
});

test('exact boundaries 40, 70 and 85 from real answers', () => {
  // Five scored areas of 12 points: 24, 42 and 51 of 60 land exactly on the lines.
  const five = (total: number) => {
    let left = total;
    const digits = Array.from({ length: 20 }, (_, i) => { const v = Math.min(3, Math.ceil(left / (20 - i))); left -= v; return v; });
    return `XXXX${digits.join('')}`;
  };
  const cases: [number, string][] = [
    [23, 'Next: get the basics in place'], [24, 'Next: make one job run the same way every time'],
    [41, 'Next: make one job run the same way every time'], [42, 'Next: try one small automation, with a person watching'],
    [50, 'Next: try one small automation, with a person watching'], [51, 'Next: use what works in more places'],
  ];
  for (const [points, band] of cases) {
    const r = run(five(points));
    assert.equal(r.derived.areas.reduce((n, a) => n + a.points, 0), points);
    assert.equal(r.derived.band, band, `${points}/60`);
  }
  assert.equal(formatPercent(run(five(24)).derived.overall!), '40.0%');
  // Displays as 40.0% but is below 40 before rounding.
  assert.equal(formatPercent((100 * 39999) / 100000), '40.0%');
  assert.equal(bandFor(39999, 100000).label, 'Next: get the basics in place');
});

test('preferred area breaks ties without changing scores', () => {
  const base = '1111 1111 1111 1111 1111 3333';
  const pick = (preference: Preference) => run(base, { preference });
  assert.deepEqual(ids(pick('Support')), ['C1', 'C2', 'C3']);
  assert.deepEqual(ids(pick('Operations')), ['O1', 'O2', 'O3']);
  assert.deepEqual(ids(pick('Unsure')), ['D1', 'D2', 'D3']);
  assert.deepEqual(pick('Support').derived, pick('Operations').derived);
});

test('ranking: response first, then lower area score, unscored last', () => {
  assert.deepEqual(ids(run('1222 1122 2222 2222 2220 3333')), ['O4', 'M1', 'M2']);
  assert.deepEqual(ids(run('1UUU 1222 2222 2222 2222 3333')), ['M1', 'D1']);
});

test('no gaps: verify unknowns, then the first 2, then stress test', () => {
  assert.deepEqual(ids(run('3U33 3323 2333 3333 3333 3333')), ['D2', 'M3', 'STRESS']);
});

test('area and overall evidence thresholds', () => {
  const area = (s: string) => scoreArea('Direction', answersFromString(s.padEnd(24, '3'))).status;
  assert.equal(area('33UU'), 'scored');
  assert.equal(area('3UUU'), 'insufficient');
  assert.equal(area('3XXX'), 'insufficient');
  assert.equal(area('XXXX'), 'outside');
  assert.ok(run('3333 3333 3333 2222 XXXX XXXX').derived.overall !== null, 'four valid areas');
  assert.equal(run('3333 3333 3333 XXXX XXXX XXXX').derived.overall, null, 'three valid areas');
  assert.ok(run('3333 33UX 3333 3333 UUUU UU33').derived.overall === null, '16/23 is under 70%');
  // 14/20 is exactly 70%.
  assert.ok(run('333U 333U 33UU 33UU 3333 XXXX').derived.overall !== null);
  assert.equal(run('333U 333U 33UU 33UU 333U XXXX').derived.overall, null);
});

test('every safeguard value outside 2 and 3 holds, including X', () => {
  for (const id of ['A1', 'A2', 'A3', 'A4']) for (const a of ANSWERS) {
    const answers = { ...answersFromString(all('3')), [id]: a };
    assert.equal(assess(team, answers, WHEN).safety.hold, a !== '2' && a !== '3', `${id}=${a}`);
  }
});

test('invalid or missing answers are refused', () => {
  assert.throws(() => run('3'.repeat(23)), /A4/);
  assert.throws(() => run('9' + '3'.repeat(23)), /D1/);
});

test('solo wording says you; products use orders', () => {
  const solo = reportText(run(all('0'), { workers: 'solo' }));
  assert.ok(solo.includes('Who: You'));
  assert.ok(!/handover|the owner|Decide who|next person/i.test(solo));
  const r = run('2222 2222 0222 2222 2222 3333', { sells: 'products' });
  assert.equal(buildReport(r).headline, 'Put every order in one list');
});

test('4,000 mixed inputs never print broken values and keep the invariants', () => {
  let seed = 42;
  const next = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const pick = <T,>(xs: readonly T[]) => xs[next(xs.length)];
  for (let i = 0; i < 4000; i++) {
    const text = Array.from({ length: 24 }, () => pick(ANSWERS)).join('');
    const r = run(text, {
      sells: pick(['services', 'products', 'both', 'other'] as const),
      workers: pick(['solo', 'team', 'mixed'] as const),
      preference: pick([...AREAS, 'Unsure'] as const),
    });
    assert.ok(r.actions.length >= 1 && r.actions.length <= 3);
    assert.equal(new Set(ids(r)).size, r.actions.length);
    const out = reportText(r, pick(['', '2026-01-05', '9999-99-99', 'rubbish']));
    assert.ok(!/NaN|Infinity|undefined|null|\[object|\$\{|\{\{/.test(out), text);
    if (r.safety.hold) assert.ok(!/use what works in more places|one small automation/.test(out), text);
  }
});

test('plan dates: valid, invalid and extreme starts', () => {
  const r = run(all('3'));
  assert.equal(buildReport(r, '2026-01-05').plan[3].dates, '26 Jan 2026 to 3 Feb 2026');
  for (const bad of ['', '2026-02-30', '0001-01-01', '275760-09-13']) {
    assert.equal(parseDate(bad), null);
    assert.equal(buildReport(r, bad).plan[0].dates, '');
  }
  assert.match(localTimestamp(new Date()), /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/);
});

test('saved PDF is well formed for every kind of result', () => {
  for (const answers of ['3', '0', 'U', 'X'].map((a) => all(a as Answer)).concat(SAMPLE.answers)) {
    const file = Buffer.from(buildPdf(run(answers), '2026-01-05')).toString('latin1');
    const xref = Number(/startxref\n(\d+)/.exec(file)![1]);
    assert.equal(file.slice(xref, xref + 4), 'xref');
    [...file.slice(xref).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => assert.ok(file.startsWith(`${i + 1} 0 obj`, Number(m[1]))));
    for (const m of file.matchAll(/\/Length (\d+) >>\nstream\n/g)) {
      const end = m.index + m[0].length + Number(m[1]);
      assert.equal(file.slice(end, end + 10), '\nendstream');
    }
    assert.ok(!/NaN|undefined|Infinity/.test(file));
  }
  assert.ok(wrap('word '.repeat(80), 10, 200).length > 5);
});
