// The short way: understanding one line, ideas that fit, fresh words, and the roadmap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintLine } from '../src/offer/lint.ts';
import { AT_YOURS, blocksFor } from '../src/offer/engine.ts';
import { kit } from '../src/offer/kit.ts';
import { draft, emptyEntry, expressDone, exportJson, importJson } from '../src/offer/model.ts';
import type { Entry } from '../src/offer/model.ts';
import { roadmapPdf } from '../src/offer/pdf.ts';
import { alternatives, compose, quickGap, readyOffers, settlePrice, understand, useKind, whoOptions } from '../src/offer/quick.ts';
import { LEVELS, buildRoadmap, levelOf } from '../src/offer/roadmap.ts';
import { reportText } from '../src/offer/report.ts';
import { NICHES, TRADES, guessNiches } from '../src/offer/trades.v1.ts';

const now = '2026-12-23T10:00:00Z';
/** What a visitor's taps add up to. */
function built(kind: string, option = '0', words = 'We do this for people nearby', unit = ''): Entry {
  const e = emptyEntry(), a = e.a;
  a.route = 'new'; a.q01 = words; e.original = words;
  useKind(a, kind);
  if (!a.label) a.label = 'our work';
  a.q03 = whoOptions(a)[0];
  a.problems = [blocksFor(a)[0].id];
  Object.assign(a, { price: '100', currency: 'GBP', q05: 'none', minTerm: '0', ...(unit && { unit }) });
  if (a.kindOf !== 'service') Object.assign(a, { gets: 'door', delivN: '3', delivU: 'calendar days' });
  settlePrice(a);
  compose(a, option);
  Object.assign(a, { pledgeOk: 'yes', pay: a.q16 === 'recurring' ? 'period' : 'after', extraPay: 'no' });
  return e;
}

test('one line is enough: over seventy ways of saying it land on the right kind of business', () => {
  const said: Record<string, string[]> = {
    braids: ['I braid hair at home for working women', 'knotless braids and wigs', 'We run a hair salon'], barber: ['I’m a barber', 'mens haircuts and beard trims'], nails: ['I do nails', 'acrylic nails and pedicures'], makeup: ['I’m a make-up artist for weddings', 'lash extensions'], spa: ['facials and massage', 'I run a small spa'],
    catering: ['Catering for weddings and birthday parties', 'I cook for events'], cakes: ['I bake birthday cakes', 'wedding cakes and cupcakes'], meals: ['weekly meal prep for busy people', 'I cook and sell soup bowls'], eatery: ['We own a small restaurant', 'I run a café'], snacks: ['small chops for parties', 'smoothies and juices'],
    trainer: ['I’m a personal trainer', 'fitness coach for mums'], classes: ['yoga classes', 'we run a gym'], weight: ['I help women lose weight', 'I’m a nutritionist'], clinic: ['We run a dental clinic'], talk: ['I’m a therapist', 'counselling for couples and individuals'], physio: ['physiotherapy at home'], homecare: ['we provide home care for the elderly'],
    homeclean: ['We clean homes', 'Weekly home cleaning', 'house cleaner'], officeclean: ['We clean offices for small teams', 'office cleaning'], laundry: ['laundry and ironing', 'We wash and iron clothes'], letclean: ['end of tenancy cleaning', 'airbnb cleaning'], pests: ['fumigation and pest control'],
    cars: ['I fix cars', 'mobile mechanic'], phones: ['phone repair', 'I repair laptops'], plumbing: ['I’m a plumber'], power: ['solar and inverter installation', 'I’m an electrician'], builders: ['house painting', 'We build and renovate homes', 'carpenter'], cooling: ['AC repair and servicing', 'I repair fridges'],
    tutor: ['I teach maths to children', 'private tutor for WAEC'], driving: ['driving lessons for nervous adults', 'driving instructor'], music: ['piano lessons'], languages: ['I teach English online', 'IELTS lessons'], skills: ['digital skills training', 'online course on data'], coach: ['time management coaching', 'I’m a life coach', 'business coach'],
    planner: ['event planning', 'I plan weddings'], photos: ['wedding photography', 'I take photos and videos'], decor: ['balloon decoration', 'party rentals'], dj: ['DJ for weddings and events'],
    clothes: ['I sell clothes', 'online boutique'], tailor: ['I’m a tailor', 'made to measure suits'], shoesbags: ['handmade shoes', 'I sell bags'], gifts: ['gift boxes', 'I sell jewellery and perfume'], furniture: ['we make furniture'], farm: ['I sell eggs from my farm', 'fresh vegetables delivered'],
    books: ['bookkeeping for shops', 'accountant'], socials: ['social media management', 'I manage social media accounts', 'digital marketing'], design: ['logo and brand design', 'graphic designer'], admin: ['virtual assistant'], hiring: ['recruitment agency'], legal: ['I’m a lawyer', 'company registration'],
    websites: ['I build websites', 'web design for small businesses'], automation: ['AI automation for clinics', 'We set up CRM and business automation'], software: ['we build mobile apps', 'IT support'],
    childcare: ['nursery', 'I’m a nanny'], pets: ['dog walking', 'pet grooming'], couples: ['marriage counselling', 'dating coach'], agent: ['I sell houses', 'estate agent'], lettings: ['airbnb management', 'property management'], interiors: ['interior design'], movers: ['house removals', 'packing and moving'],
    delivery: ['logistics and delivery', 'dispatch rider'], travel: ['travel and visa help'], garden: ['gardening'],
  };
  assert.deepEqual(NICHES.filter((n) => !said[n.id]).map((n) => n.id), [], 'every kind is tried');
  const wrong = Object.entries(said).flatMap(([id, list]) => list.map((t) => [t, id, guessNiches(t)[0]?.id])).filter(([, want, got]) => want !== got);
  assert.deepEqual(wrong, []);
  assert.ok(Object.values(said).flat().length >= 70);
  assert.deepEqual(guessNiches('I sharpen skates'), [], 'when we don’t know, we ask');
});

test('every business has whole sets of ideas, and none is shared with another', () => {
  assert.ok(NICHES.length >= 60);
  assert.equal(new Set([...NICHES, ...TRADES].map((n) => n.id)).size, NICHES.length + TRADES.length);
  const seen = new Map<string, string>(), twice: string[] = [];
  for (const n of NICHES) {
    assert.deepEqual([n.parts.length, n.outcomes.length, n.offers.length, n.problems.length, n.extras.length], [4, 3, 3, 4, 2], n.id);
    assert.ok(n.problems.every((p) => p.length === 6 && p.every(Boolean)), n.id);
    for (const t of [...n.offers.flat(), ...n.parts, ...n.problems.flatMap((p) => [p[1], p[3], p[4], p[5]])]) { if (seen.has(t)) twice.push(`${n.id}/${seen.get(t)}: ${t}`); seen.set(t, n.id); }
  }
  const allowed = twice.filter((t) => !/surprise|worry|chasing|photo waiting/i.test(t));
  assert.ok(allowed.length <= 25, allowed.join('\n'));
});

test('every ready-made offer is complete, safe and ready for a yes', () => {
  const wrong: string[] = [];
  for (const n of [...NICHES, ...TRADES]) for (let i = 0; i < 6; i++) {
    const e = built(n.id, String(i)), d = draft(e, now), at = `${n.id} ${i}`;
    for (const x of d.issues) wrong.push(`${at}: ${x.name} | ${x.line}`);
    for (const m of d.missing) wrong.push(`${at}: missing ${m.text}`);
    if (quickGap(e.a) || !expressDone(e)) wrong.push(`${at}: not finished`);
    const all = JSON.stringify(d.pub);
    if (/undefined|No more an? |  |\.\.|, ,/.test(all) || /\bthey can\b/.test(d.pub.headline!)) wrong.push(`${at}: odd words`);
    if (d.pub.title.split(' ').length > 9) wrong.push(`${at}: long name ${d.pub.title}`);
    if (!d.pub.approvedRemedy || d.pub.included.length < 4 || !d.pub.approvedExtras.length || !d.pub.headline) wrong.push(`${at}: thin`);
    if (kit(d.pub, true).some((k) => /undefined/.test(k.text))) wrong.push(`${at}: messages`);
  }
  assert.deepEqual(wrong.slice(0, 40), []);
});

test('the offer is written fresh: it never hands their own sentence back to them', () => {
  const lines: [string, string][] = [['homeclean', 'We offer quality cleaning services at affordable prices for busy families in Leeds. Contact us today.'], ['coach', 'I help professionals manage their time better so they can achieve their goals and be more productive'], ['cakes', 'I make very nice cakes for birthdays and weddings with good quality ingredients'], ['automation', 'We offer custom CRM optimisation and business automation for growing companies']];
  const runs = (t: string) => { const w = t.toLowerCase().replace(/[^a-z’' ]/g, ' ').split(/\s+/).filter(Boolean); return w.slice(3).map((_, i) => w.slice(i, i + 4).join(' ')); };
  for (const [id, words] of lines) for (const option of ['0', '1', '2', '3', '4', '5']) {
    const e = built(id, option, words), pub = draft(e, now).pub, out = JSON.stringify({ ...pub, madeFor: '' }).toLowerCase(); // who it’s for is a fact they chose
    assert.deepEqual(runs(words).filter((r) => out.includes(r)), [], `${id} ${option}`);
  }
});

test('three offers at a time are really different, and each solves the worry they tapped', () => {
  for (const n of NICHES) {
    const all = readyOffers(built(n.id).a), three = all.slice(0, 3);
    assert.equal(new Set(all.map((x) => x.name)).size, 6, `${n.id}: ${all.map((x) => x.name)}`);
    assert.equal(new Set(all.map((x) => x.line)).size, 6, n.id);
    assert.equal(new Set(three.map((x) => x.ideas[0].text)).size, 3, 'three ways to solve the same worry');
    for (const x of all) assert.ok(n.problems[0].includes(x.ideas[0].text), n.id);
  }
});

test('what they already told us isn’t asked again', () => {
  const r = understand('We clean offices for small teams from £80 a week. Includes desks, bins and kitchen. We come to you.');
  assert.deepEqual([r.niches[0].id, r.set.price, r.set.currency, r.set.unit, r.where, r.buyer], ['officeclean', '80', 'GBP', 'week', 'theirs', 'small teams']);
  const e = emptyEntry(); e.a.q01 = 'We clean offices for small teams from £80 a week. Includes desks and bins.';
  useKind(e.a, 'officeclean');
  assert.equal(e.a.price, '80');
  assert.equal(whoOptions(e.a)[0], 'small teams');
  assert.deepEqual([e.a.item2, e.a.item3], ['Desks', 'Bins']);
  // Choosing another kind of business forgets the ideas made for the old one.
  Object.assign(e.a, { problems: ['officeclean-0'], title: 'Old name' });
  useKind(e.a, 'braids');
  assert.deepEqual([e.a.problems, e.a.title, e.a.trade], [undefined, undefined, 'beauty']);
});

test('nothing goes out on a guess: the promise needs its own yes, and unticked ideas disappear', () => {
  const e = built('braids');
  e.a.pledgeOk = '';
  assert.equal(quickGap(e.a), 6);
  Object.assign(e.a, { pledgeOk: 'no', kind: 'none' });
  assert.equal(draft(e, now).pub.approvedRemedy, undefined);
  const [first] = e.a.ideas as string[], text = blocksFor(e.a)[0].fixes[Number(first.split('.')[1])];
  assert.ok(draft(e, now).pub.included.includes(text));
  e.a.ideas = (e.a.ideas as string[]).slice(1);
  assert.ok(!draft(e, now).pub.included.includes(text));
  assert.equal(draft(e, now).clean, false, 'still waits for “it’s all true”');
  // Changing only their mind about one idea survives a second visit to the same offer.
  const kept = JSON.stringify(e.a.ideas); compose(e.a, '0');
  assert.equal(JSON.stringify(e.a.ideas), kept);
});

test('changing a line is a tap: there are good words waiting', () => {
  const e = built('cakes'), d = draft(e, now);
  for (const slot of ['title', 'headline', 'benefit', 'buyerLine', 'included.1']) {
    const line = d.lines.find((l) => l.slot === slot)!, list = alternatives(slot, e.a, line.text);
    assert.ok(list.length >= 2 && !list.includes(line.text), slot);
  }
  assert.deepEqual(alternatives('priceOrQuote', e.a, ''), []);
});

test('prices by the week, month, job or after a look all read properly', () => {
  for (const unit of ['week', 'month', 'project', 'job', 'event', 'item', 'session', 'person']) { const d = draft(built('homeclean', '0', 'x', unit), now); assert.match(d.pub.priceOrQuote!, /^GBP 100/, unit); assert.deepEqual(d.missing, [], unit); }
  const e = built('builders'); delete e.a.price; e.a.q16 = 'quote'; settlePrice(e.a);
  assert.match(draft(e, now).pub.priceOrQuote!, /written price before any work starts/);
});

test('levels follow the answers, and the roadmap is about this business', () => {
  const level = (a: Record<string, string>) => levelOf(a);
  assert.deepEqual([level({ q05: 'none' }), level({ q05: 'enquiries' }), level({ q05: 'once' }), level({ q05: 'several', yesRate: 'unsure' }), level({ q05: 'several', yesRate: '0' }), level({ q05: 'several', yesRate: '8' }), level({ q05: 'several', yesRate: '8', headache: 'full' }), level({ q05: 'several', yesRate: '3', headache: 'full' })], [1, 1, 2, 3, 3, 4, 5, 3]);
  assert.equal(LEVELS.length, 5);
  const states = [{ q05: 'none' }, { q05: 'once', headache: '' }, { q05: 'several', yesRate: '3', headache: 'quiet' }, { q05: 'several', yesRate: '8', headache: 'haggle' }, { q05: 'several', yesRate: '8', headache: 'full' }];
  for (const [i, s] of states.entries()) for (const kind of ['braids', 'builders', 'other']) {
    const e = built(kind); Object.assign(e.a, s);
    const d = draft(e, now), plan = buildRoadmap(e, d), text = reportText(plan, now);
    assert.equal(plan.length, 7);
    assert.match(plan[0].title, new RegExp(`level ${i + 1}`));
    assert.ok(text.includes(d.pub.title) && text.includes(d.pub.headline!), 'uses their own offer');
    assert.doesNotMatch(text, /undefined|\[object|  \w|: \n/);
    assert.doesNotMatch(text, /hormozi|ogilvy|\bkoe\b|\$100M|grand slam|value equation|improvise|monetize/i);
    // A guide may give advice, but never a made-up result.
    assert.deepEqual(plan.flatMap((p) => p.parts).filter((x): x is string => typeof x === 'string').flatMap((x) => lintLine(x, { approvedNumbers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '30', '100'], hasEvidence: true })).filter((x) => /hype|pressure/.test(x.name)), []);
    const file = Buffer.from(roadmapPdf(plan, LEVELS.map((l) => l.name), i + 1, { paper: 'A4', made: '23 December 2026', seller: 'Example' })).toString('latin1');
    const pages = file.match(/\/Type \/Page\b(?!s)/g)!.length;
    assert.ok(pages >= 7 && pages <= 8, `${kind} level ${i + 1}: ${pages} pages`);
  }
});

test('a saved draft from the short way opens again without losing anything', () => {
  const e = built('tutor'), read = importJson(exportJson(e, now));
  assert.ok('entry' in read && read.ignored === 0, JSON.stringify(read).slice(0, 200));
  assert.deepEqual((read as { entry: Entry }).entry.a, e.a);
});

test('when they go to the customer, no line tells the customer to come in', () => {
  const place = /before you come|\bone chair\b|your chair|car park|walk out|to take home|leave it with us/i;
  for (const [kind, words] of [['braids', 'I braid hair at home visits, I come to you'], ['barber', 'Mobile barber, I come to your home'], ['spa', 'massage at your home'], ['phones', 'I repair phones, I come to you']]) for (const i of ['0', '1', '2', '3', '4', '5']) {
    const e = built(kind, i, words);
    assert.equal(e.a.where, 'theirs', kind);
    const text = readyOffers(e.a).flatMap((x) => [x.line, x.moment, ...x.ideas.map((t) => t.text)]).join('\n');
    assert.doesNotMatch(text, place, kind);
    assert.deepEqual(draft(e, now).issues, [], kind);
  }
  assert.match(blocksFor(built('braids', '0', 'my salon').a)[0].fixes[0], /before you come/, 'a salon keeps its own words');
  const all = NICHES.flatMap((n) => [...n.offers.flat(), ...n.problems.flat()]);
  assert.deepEqual(Object.keys(AT_YOURS).filter((k) => !all.includes(k)), [], 'every swap still has its line');
});
