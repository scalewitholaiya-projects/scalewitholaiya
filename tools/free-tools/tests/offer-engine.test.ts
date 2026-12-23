// The part that builds a stronger offer: worries, fixes, promise, name, market and posts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATES, LIMITS, PLEDGES, SAFETY, SCREENS, showcase } from '../src/offer/data.v1.ts';
import type { Row } from '../src/offer/data.v1.ts';
import { angles, bonusesOf, copyTips, crowd, evenIfOf, gains, ideasOf, joinName, nameParts, nudge, ownLadder, promise, refresh, stackOf, whoLine, worthWords } from '../src/offer/engine.ts';
import { extract } from '../src/offer/extract.ts';
import { kit } from '../src/offer/kit.ts';
import { draft, emptyEntry, exportJson, importJson, longName, nameIdeas, priceRoom, safety, screenErrors } from '../src/offer/model.ts';
import { buildReport, reportText } from '../src/offer/report.ts';
import { BELIEFS, BRICK, EASIER, FASTER, LADDERS, NIGERIA, TRADES, guessTrade } from '../src/offer/trades.v1.ts';

const now = '2026-12-22T10:00:00Z';
const example = (more: Row = {}) => { const e = Object.assign(emptyEntry(), showcase()); Object.assign(e.a, more); return e; };

test('the visitor’s example is clean and complete, and no longer reads “For X”', () => {
  const d = draft(example(), now);
  assert.deepEqual([d.issues, d.missing], [[], []]);
  assert.equal(d.pub.title, 'The Weekend Back Clean');
  assert.equal(d.pub.headline, 'Come home on Friday to a clean house, without a cleaner who doesn’t turn up, even if you’ve been let down before.');
  assert.doesNotMatch(d.pub.buyerLine!, /^For /);
  assert.ok(kit(d.pub, false).find((k) => k.id === 'whatsapp')!.text.length <= 700);
});

test('every kind of business, worry, outcome and bonus makes an offer with no risky words', () => {
  for (const t of TRADES) for (const [i, who] of t.parts.entries()) for (const kindOf of ['service', 'product']) {
    const block = `${t.id}-${i}`;
    const e = example({ evenIf: t.evens[i % 2], trade: t.id, kindOf, made: 'order', gets: 'door', delivN: '3', delivU: 'working days', title: '', label: 'our work', q03: who, q06: t.outcomes[i % 3], problems: [block, `${t.id}-${(i + 1) % 4}`], big: block, ideas: [0, 1, 2].map((n) => `${block}.${n}`), bonus: t.extras.map((_, n) => `x-${t.id}-${n}`), belief: BELIEFS.map((b) => b.id), faster: FASTER.map((x) => x.id), easier: EASIER.map((x) => x.id), trigger: t.triggers[i % 2] });
    const d = draft(e, now), names = nameIdeas(e.a), where = `${block} ${kindOf}`;
    assert.deepEqual(d.issues.map((x) => `${x.why} | ${JSON.stringify(x)}`), [], where);
    assert.deepEqual(d.missing, [], where);
    assert.ok(names.length >= 4 && names[0].startsWith('The '), where);
    for (const x of [d.pub.headline!, d.pub.buyerLine!, ...names]) assert.doesNotMatch(x, /undefined|\bthey\b|\btheir\b|No more an? |  /, where);
    if (kindOf === 'product') assert.match(d.pub.completion!, /3 working days/, where);
  }
});

test('each step shows enough great examples, and every market fact has a real source', () => {
  for (const f of SCREENS.flatMap((s) => s.fields)) if (f.great) assert.ok(f.great.length >= 3, f.id);
  for (const id of ['label', 'q03', 'q06', 'q14', 'steps', 'q19', 'bonus', 'kind', 'sc', 'ur', 'title']) assert.ok(SCREENS.flatMap((s) => s.fields).find((f) => f.id === id)!.great, id);
  assert.deepEqual([BELIEFS.length, BRICK.length, LADDERS.length], [10, 12, 3]);
  for (const t of TRADES) { assert.equal(t.outcomes.length, 3, t.id); assert.equal(t.problems.length, 4, t.id); }
  for (const x of [NIGERIA, ...TRADES.flatMap((t) => t.facts)]) { assert.match(x.url, /^https:\/\//); assert.match(x.text, /\d/); assert.ok(x.source); }
});

test('sorting: loved ideas go on the offer, the rest stay off it', () => {
  const { a } = example(), box = Object.fromEntries(ideasOf(a).map((x) => [x.id, x.box]));
  assert.deepEqual([box['clean-0.0'], box['clean-0.2'], box.own1], ['lead', 'heavy', 'small']);
  assert.ok(!stackOf(a).some((x) => /pen|second cleaner/i.test(x.text)));
  const e = example(), report = reportText(buildReport(e, draft(e, now), now), now);
  assert.doesNotMatch(/Worries, turned into answers([\s\S]*?)What you kept/.exec(report)![1], /second cleaner/, 'a dropped idea isn’t shown as an answer');
});

test('the promise joins what they want to what they’re tired of', () => {
  assert.equal(promise({ q06: 'they can sleep at night', myPain: 'They’re tired of lost keys.' }), 'Sleep at night, without lost keys.');
  assert.equal(promise({ q06: 'eat dinner without cooking', myPain: 'a cold plate' }), 'Eat dinner without cooking. No more cold plate.');
  assert.equal(promise({ q06: 'sleep at night' }), '');
  assert.equal(whoLine({}), '');
});

test('wide answers get a question back, and clear ones don’t', () => {
  for (const q03 of ['women', 'parents', 'businesses']) assert.match(nudge('q03', { q03 })!.say, /big crowd/);
  assert.equal(nudge('q03', { q03: 'brides getting married outdoors' }), null);
  assert.ok(nudge('q06', { q06: 'get better results', trade: 'food' })!.ideas.length === 3);
  assert.equal(nudge('q06', { q06: 'walk into a clean office every Monday' }), null);
});

test('market: weak spots are said plainly, and one visit is never compared with a whole year', () => {
  assert.match(crowd({ cr1: '3', cr2: '3', cr3: '3', cr4: '3' }).line, /hungry/);
  const weak = crowd({ cr1: '3', cr2: '1', cr3: '3', cr4: '1' });
  assert.match(weak.line, /weak spot/);
  assert.equal(weak.warnings.length, 2);
  assert.equal(crowd({ cr1: '3' }).done, false);
  assert.equal(worthWords({ worthCost: '10000', price: '100', q16: 'fixed', unit: 'session' }), '');
  assert.match(worthWords({ worthCost: '12,000', price: '100', q16: 'recurring', unit: 'month' }), /about 10 times/);
  assert.match(worthWords({ worthCost: '500', worthPaid: '1000' }), /less than they pay/);
  assert.ok(ownLadder(example().a).length === 4);
});

test('the kind of business is guessed from the first thing they say, and chips show on the right step', () => {
  const kind = (t: string) => guessTrade(t)?.id;
  assert.equal(kind('We clean offices for small teams. Includes desks, bins and kitchen.'), 'clean');
  assert.equal(kind('Weekly home cleaning'), 'clean');
  assert.equal(kind('Catering for weddings and birthday parties'), 'food');
  assert.equal(kind('Bridal hair and make-up at your home'), 'beauty');
  const at = (t: string, id: RegExp) => SCREENS[extract(t).find((f) => id.test(f.id))!.screen - 1].id;
  assert.equal(at('We clean homes. Contact us.', /^next$/), 'limits');
  for (const f of extract('We fix cars. Finished in 2 weeks.')) if (f.set.q12U || f.set.q11U || f.set.q19U) assert.equal(SCREENS[f.screen - 1].id, 'speed');
});

test('posts, writing tips and the “look how far” list come only from the finished offer', () => {
  const e = example(), { pub } = draft(e, now), list = angles(pub, e.a), text = JSON.stringify([list, copyTips(pub, e.a), gains(pub, e.a)]);
  assert.ok(list.length >= 10);
  assert.equal(copyTips(pub, e.a).length, 8);
  assert.doesNotMatch(text, /undefined|15000|4900|second cleaner|branded pen/);
});

test('every kind of guarantee, limit and date can go on an offer, with no risky words and no missing words', () => {
  const base: Row = { trigger: 'a part we agreed is missing', amount: 'half the price', moreWhat: 'two more visits' };
  for (const kindOf of ['service', 'product']) for (const p of PLEDGES) {
    const d = draft(example({ ...base, kindOf, gets: 'collect', kind: p.value }), now);
    assert.match(d.pub.approvedRemedy ?? '', /^If a part we agreed is missing, tell us .*legal rights\.$/, p.value);
    assert.doesNotMatch(d.pub.approvedRemedy!, /undefined/);
    assert.deepEqual([d.issues, d.missing], [[], []], p.value);
  }
  const real = { scTotal: '12', scBooked: '3', scPeriod: 'January 2027', scBy: 'the owner', scDate: '2026-12-22', urAt: '2027-01-10T17:00', urZone: 'Africa/Lagos', urBy: 'the owner', urWhat: 'the next one is in May' };
  for (const l of LIMITS) for (const u of DATES) {
    const d = draft(example({ ...real, sc: l.value, ur: u.value }), now);
    assert.equal(d.pub.approvedConstraint.length, 2, `${l.value} ${u.value}`);
    assert.deepEqual(d.issues, []);
    assert.doesNotMatch(d.pub.approvedConstraint.join(), /undefined/);
  }
  assert.match(draft(example({ ...real, scPeriod: '', sc: 'total' }), now).pub.approvedConstraint[0], /up to 12 customers at once/);
});

test('promises that hold from day one: only when affordable, and never at odds with when they pay', () => {
  const on = (more: Row) => safety({ safety: ['try'], tryN: '7', tryU: 'calendar days', pledgeOk: 'yes', pay: 'after', ...more });
  assert.match(on({}).text, /^Try it first for 7 days \(weekends included\)\. You pay only if/);
  assert.match(on({ pay: 'before' }).why, /pay before you start/);
  assert.match(on({ tryN: '' }).why, /how long/);
  assert.equal(on({ pledgeOk: 'unsure' }).text, '');
  assert.equal(safety({ safety: ['lock', 'life'], q16: 'fixed', kindOf: 'service', pledgeOk: 'yes' }).text, '', 'a promise that doesn’t fit is never shown');
  const d = draft(example({ kindOf: 'both', gets: 'collect', q16: 'recurring', unit: 'month', minTerm: '0', setup: 'no', q16from: 'same', safety: SAFETY.map((x) => x.value), tryN: '7', tryU: 'calendar days' }), now);
  assert.equal(d.pub.approvedRemedy!.match(/legal rights/g)!.length, 1);
  assert.match(d.pub.approvedRemedy!, /price stays the same/);
  assert.deepEqual(d.issues, []);
});

test('bonuses have a name and a reason, and a partner’s gift waits for their yes', () => {
  assert.equal(draft(example(), now).pub.approvedExtras[0], 'Bonus: The Fridge Refresh. The inside of your fridge, done on the first visit, so you open the door and smile. It’s included.');
  const e = example({ giftNext: 'A list of trusted gardeners', giftPal: 'A free coffee next door', palOk: 'no' });
  assert.doesNotMatch(JSON.stringify(draft(e, now).pub), /coffee/);
  assert.ok(draft(e, now).notes.some((n) => /until they say yes/.test(n.text)));
  e.a.palOk = 'yes';
  assert.equal(bonusesOf(e.a).length, 3);
  assert.match(JSON.stringify(draft(e, now).pub), /trusted gardeners[\s\S]*free coffee/);
});

test('“even if” speaks to the customer, a name joins from its parts, and refresh ideas go from small to big', () => {
  assert.equal(evenIfOf({ evenIf: 'Even if they’ve failed before.' }), 'you’ve failed before');
  assert.equal(promise({ q06: 'eat without cooking', myPain: 'cold plates', evenIf: 'they’re tired' }), 'Eat without cooking, even if you’re tired. No more cold plates.');
  assert.equal(joinName({ why: 'Holiday', goal: 'Weekend Back', shape: 'Plan', who: 'Busy Parents' }), 'The Holiday Weekend Back Plan for Busy Parents');
  assert.equal(joinName({ who: 'Busy Parents' }), '');
  const { a } = example();
  assert.equal(nameParts(a, longName(a)).some((p) => p.id === 'long'), false, 'no made-up length of time');
  assert.ok(nameParts({ ...a, q12: 'time', q12N: '10', q12U: 'working days' }, '10-Working-Day').some((p) => p.id === 'long'));
  const e = example(), list = refresh(draft(e, now).pub, e.a);
  assert.deepEqual([list.length, list[0].what, list.at(-1)!.what], [6, 'The picture', 'The price, or what they buy first']);
  assert.match(list[2].how, /The New Year Weekend Back Clean/);
});

test('a saved draft keeps the new answers, and none of the new questions has to be answered', () => {
  const more = { safety: ['life'], sc: 'total', ur: 'shrink', kind: 'double', giftNext: 'A list', palOk: 'no' }, read = importJson(exportJson(example(more), now));
  assert.ok('entry' in read && read.ignored === 0, JSON.stringify(read).slice(0, 300));
  for (const [k, v] of Object.entries(more)) assert.deepEqual((read as any).entry.a[k], v, k);
  assert.deepEqual(screenErrors('problems', example({ evenIf: '' }).a), {});
  assert.deepEqual(screenErrors('boost', example({ bonus: [] }).a), {});
});

test('talking to customers: no cheaper price for the same thing, no reward for reviews, no risky words', async () => {
  const { afterYes, firstFive, firstLines, notSure } = await import('../src/offer/voice.ts');
  const e = example(), d = draft(e, now), all = [...notSure(d.pub, e.a), ...afterYes(d.pub, e.a), ...firstFive({ ...e.a, q05: 'none' })];
  assert.ok(notSure(d.pub, e.a).some((m) => /leave out the beds and the washing up/.test(m.say)));
  assert.ok(all.some((m) => /Never give money, a gift or a discount for a review/.test(m.how)));
  assert.equal(firstFive({ q05: 'several' }).length, 0);
  assert.equal(firstFive({ q05: 'none' }).length, 5);
  for (const m of all) assert.doesNotMatch(m.say + m.how, /undefined|\$\{| {2}/);
  assert.doesNotMatch(JSON.stringify(kit(d.pub, true)), /beds and the washing up/, 'what they could leave out stays private');
  const lines = firstLines(d.pub, e.a);
  assert.ok(lines.length >= 12);
  assert.equal(new Set(lines.map((x) => x.line)).size, lines.length);
  for (const x of lines) assert.doesNotMatch(x.line, /undefined|\.\.$/);
  assert.ok(firstLines(draft(example({ unseen: '', honest: '', evenIf: '' }), now).pub, { q06: 'eat well' }).length > 0);
});

test('charging more: only when nearly everyone says yes, and the sum is right', () => {
  const e = example(), d = draft(e, now);
  // Keeps 46.15 a job now and 54.60 or so at a tenth more, so seven of ten beat eight.
  assert.match(priceRoom(e, d.costs), /keep USD 369\.20 after the cost of the work, before rent.* At USD 104\.50, .* only 7 of them/);
  for (const yesRate of ['5', '3', '0', 'unsure', '']) assert.equal(priceRoom(example({ yesRate }), d.costs), '');
  assert.equal(priceRoom(e, { ...d.costs, cost: null }), '', 'no costs, no sum');
});

test('word check: stiff, pushy and vague lines get a note, and plain ones don’t', async () => {
  const { wordCheck } = await import('../src/offer/voice.ts');
  for (const bad of ['We are passionate about quality service. Contact us today!', 'Welcome to our salon.', 'It’s not a haircut, it’s a feeling.', 'We offer seamless solutions at affordable prices.', 'Most people get this wrong.', 'Short one.\n\nAnother one.\n\nAnd one more.']) assert.ok(wordCheck(bad).length, bad);
  for (const good of ['Your oven, clean by three on Friday. It’s £45, and we bring everything.', 'The soup is hot, but the bread is better.', 'You get 10% off on Tuesdays.', 'At home, you can keep the braids neat with a scarf.']) assert.deepEqual(wordCheck(good), [], good);
  assert.match(JSON.stringify(wordCheck('We clean. We cook. We iron. We care for you.')), /4 times.*1 time/);
  assert.deepEqual(wordCheck('We bring the mop. We bring the soap. We lock up. You get your weekend, and your keys.'), []);
  for (const k of kit(draft(example(), now).pub, true)) assert.deepEqual(wordCheck(k.text).filter((n) => !/tiny paragraphs|one breath|first line/.test(n.what)), [], k.id);
});
