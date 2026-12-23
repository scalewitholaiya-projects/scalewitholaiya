// The brief's own checks from reference.mjs, word for word, run against our port.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availability, capacity, clarity as score, divCeil, economics as run, expectedCost as expected, labour as cost, market, nextFix as fix, overheadVolume, rankSegments, remainder, remedyExposure, suggestTestPrice, timing, urgencyAllowed } from '../src/offer/core.ts';
import { lintPublic } from '../src/offer/lint.ts';
import { whatsappText } from '../src/offer/kit.ts';

const BP = 10000;
// The brief's checks are plain JavaScript, so types are loosened here only.
const [economics, labour, expectedCost, clarity, nextFix] = [run, cost, expected, score, fix] as ((...a: any[]) => any)[];

test('every check in the brief’s reference file passes', () => {
  // Buyer situations
  assert.equal(market([3, 3, 2, 1]).score, 75);
  assert.equal(market([3, 3, 2, 1]).eligible, true);
  assert.equal(market([3, 3, 0, 3]).eligible, false);
  assert.deepEqual(market([3, 3, 0, 3]).deficits, ['reach']);
  assert.equal(market([3, 3, null, 1]).score, null);
  assert.deepEqual(market([3, 3, null, 1]).unknown, ['reach']);
  assert.equal(market([3, 3, 3, 3], false).eligible, false);
  assert.equal(market([3, 0, 3, 3]).eligible, false); // high pain, zero purchasing power
  assert.deepEqual(rankSegments([
    { id: 'A', ratings: [3, 3, 2, 1], repeat: true }, { id: 'B', ratings: [1, 2, 3, 2], repeat: true },
    { id: 'C', ratings: [3, null, 2, 2], repeat: true }]), { order: ['A'], ownerChooses: false });
  assert.equal(rankSegments([{ id: 'A', ratings: [3, 3, 2, 2], repeat: true },
    { id: 'B', ratings: [3, 3, 2, 2], repeat: true }]).ownerChooses, true);
  // Lever checks and next fix
  assert.equal(clarity(Array(16).fill(1)).total, 100);
  assert.equal(clarity(Array(16).fill(0)).total, 0);
  const fixtureAfter = [1, 1, 1, 1, 1, 1, 0, 1, ...Array(8).fill(1)];
  assert.equal(clarity(fixtureAfter).total, 93.75);
  assert.equal(clarity(Array(16).fill(null)).total, null);
  assert.deepEqual(clarity([1, 0, null, null, ...Array(12).fill(0)]).cards[0], [25, 75]);
  assert.deepEqual(nextFix(fixtureAfter), { id: 'L3', reason: 'weakest lever' });
  assert.deepEqual(nextFix([...Array(8).fill(1), 1, null, 1, 1, 0, 0, 1, 1], 'effort'), { id: 'T2', reason: 'unknown' });
  assert.deepEqual(nextFix([0, 1, 1, 1, ...Array(8).fill(1), 0, 1, 1, 1], 'effort'), { id: 'E1', reason: 'weakest lever' });
  assert.equal(nextFix(Array(16).fill(1)).id, null);
  assert.deepEqual(nextFix(Array(16).fill(1), null, ['price below cost']), { id: 'price below cost', reason: 'blocker' });
  // Unit economics (USD cents): 600 min @ $30 + 120 min @ $50 = $400; + $50 + $10 + 25% × $80 = $480
  const L = labour([{ minutes: 600, hourlyMinor: 3000 }, { minutes: 120, hourlyMinor: 5000 }]);
  assert.equal(L, 40000);
  const C = L + 5000 + 1000 + expectedCost([{ useBp: 2500, costMinor: 8000 }]);
  assert.equal(C, 48000);
  const core = economics({ costMinor: C, feeBp: 300, marginBp: 5000, priceMinor: 120000 });
  assert.equal(core.breakEven, 49485);
  assert.equal(core.floor, 102128);
  assert.equal(core.contribution, 68400);
  assert.equal(core.marginBp, 5700);
  assert.equal(core.status, 'meets target');
  assert.equal(economics({ costMinor: C, feeBp: 300, marginBp: 5000, priceMinor: 135000 }).contribution, 82950);
  assert.equal(economics({ costMinor: C, feeBp: 300, marginBp: 9700 }).floor, null);
  assert.equal(economics({ costMinor: C, feeBp: 300, marginBp: 5000, priceMinor: 40000 }).status, 'loss');
  assert.equal(economics({ costMinor: C, feeBp: 300, marginBp: 5000, priceMinor: 90000 }).status, 'margin miss');
  assert.equal(economics({ costMinor: null, feeBp: 300, marginBp: 5000 }), null);
  assert.ok(economics({ costMinor: 0, feeBp: 300, marginBp: 5000 }).needsReview);
  assert.equal(economics({ costMinor: C, feeBp: 300, marginBp: 5000, refundBp: 1000 }).floor, divCeil(C * BP, 3700));
  // Capacity, overhead and remainder
  const cap = capacity([[3600, 600], [960, 120]]);
  assert.equal(cap, 6);
  assert.equal(capacity([[0, 600]]), 0);
  assert.equal(capacity([[null, 600]]), null);
  assert.equal(overheadVolume(200000, 68400), 3);
  assert.equal(remainder(4, cap, 68400, 200000), 73600);
  // Price comparison at 10 offers: 4 wins × $684 beats 3 wins × $829.50
  assert.ok(4 * core.contribution > 3 * 82950);
  assert.deepEqual(suggestTestPrice(core.floor, [110000, 120000, 130000], 120000),
    { price: 120000, median: 120000, note: 'test price' });
  assert.equal(suggestTestPrice(core.floor, [80000, 90000]).note, 'economics floor only: no payment evidence');
  assert.match(suggestTestPrice(core.floor, [80000, 90000, 95000]).note, /floor exceeds/);
  // Levels: smaller $300 (cost $120), premium $1,600 (cost $650)
  assert.equal(economics({ costMinor: 12000, feeBp: 300, marginBp: 0, priceMinor: 30000 }).contribution, 17100);
  const prem = economics({ costMinor: 65000, feeBp: 300, marginBp: 0, priceMinor: 160000 }).contribution;
  assert.equal(prem, 90200);
  assert.equal(prem - core.contribution, 21800);
  // Constraints and remedies
  assert.equal(availability(10, 4, 6), 6);
  assert.equal(availability(10, 7, 6), 3);
  assert.equal(availability(3, 4), null);
  assert.equal(urgencyAllowed({ cutoff: '2027-01-31T17:00:00+00:00', now: '2027-02-01T09:00:00Z',
    reason: 'cohort', consequence: 'next cohort in March', verifiedBy: 'owner' }).why, 'expired');
  assert.equal(urgencyAllowed({ cutoff: '2027-01-31T17:00:00', now: '2027-01-01T09:00:00Z',
    reason: 'x', consequence: 'y', verifiedBy: 'z' }).ok, false);
  assert.equal(urgencyAllowed({ cutoff: '2027-01-31T17:00:00Z', now: '2027-01-01T09:00:00Z',
    reason: 'cohort starts', consequence: 'joins next cohort', verifiedBy: 'owner' }).ok, true);
  assert.deepEqual(remedyExposure(cap, 8000, 12000, 50000), { worst: 48000, reserve: 12000, withinBudget: true });
  // Timing
  const wd = (n) => ({ n, unit: 'working days', start: 'complete inputs' });
  assert.equal(timing(wd(2), wd(10)).ok, true);
  assert.equal(timing({ n: 2, unit: 'calendar days', start: 'complete inputs' }, wd(10)).ok, false);
  assert.equal(timing(wd(12), wd(10)).why, 'first milestone after completion');
  // Release lint
  const approved = ['100', '2', '10', '1200', '7', '5'];
  assert.deepEqual(lintPublic('USD 1,200 for one setup. First view in 2 working days.', { approvedNumbers: approved }), []);
  assert.ok(lintPublic('A revolutionary system. Only 3 spots left!', { approvedNumbers: approved }).length >= 3);
  assert.ok(lintPublic('Total value $4,997, yours for $1,200', { approvedNumbers: approved }).some((x) => /value total/.test(x)));
  assert.ok(lintPublic('Customers save 40% of admin time', { approvedNumbers: approved }).some((x) => /40/.test(x)));
  assert.ok(lintPublic('“It changed how our whole team works”').some((x) => /quotation/.test(x)));
  // Offer kit: built only from the public object; the private sentinel never appears
  const pub = { title: 'Quote Follow-Up Setup', buyerLine: 'For small teams sending quotes every week',
    benefit: 'Finish the day knowing which quotes still need attention.',
    included: ['One shared follow-up view', 'A handover session', 'A weekly review card'],
    firstMilestone: 'First working view within 2 working days of the agreed start.',
    priceOrQuote: 'USD 1,200 for one setup.', nextStep: 'Reply to see a demonstration using sample records.' };
  const wa = whatsappText(pub);
  assert.ok(wa.startsWith('*Quote Follow-Up Setup*'));
  assert.ok(!wa.includes('PRIVATE_SENTINEL_724'));
  assert.deepEqual(lintPublic(wa, { approvedNumbers: ['2', '1200'] }), []);
});
