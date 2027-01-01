// Run with: npm run test:brand. Every person and brand here is made up, and no real service is touched.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, describe, test } from 'node:test';
import { BRAND_WORDING, OFFER_ASKS, EARLIER, POINTS_NOTICE, QUESTIONS, STEPS, WHY_NOTICE, asked, briefText, cleanBrand, given, missing, offerGaps, question, unmet, worded } from '../../src/content/brand-brief.ts';
import { brandFollowUps } from '../../src/content/brand-messages.ts';
import { BRANDS_BUILT } from '../../src/content/brands-built.ts';
import { askText, draftOffer, offerText } from '../../src/lib/brand/offer.ts';
import { BRAND_SOURCE, MOST_BRANDS, putBrand } from '../../src/lib/brand/card.ts';
import { joined, parts } from '../../src/lib/brand/parts.ts';
import { readBrand } from '../../src/lib/brand/read.ts';
import { saveBrand } from '../../src/lib/brand/run.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { iso, morningList } from '../../src/lib/leads/card.ts';
import * as run from '../../src/lib/leads/run.ts';
import { DAY, brandWaiting, score, service } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { allLeads, findByEmail, saveSettings } from '../../src/lib/leads/store.ts';
import type { Stage } from '../../src/lib/leads/types.ts';
import { fakes } from '../leads/fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(() => world.clear());

const start = { brand: 'Sunbird Bakes', does: 'We bake celebration cakes for families.', field: 'food', stage: 'trading' };
const rest = { ...start, have: ['A logo'], places: ['WhatsApp', 'Packaging'], items: ['Logo', 'Business cards'], tagline: 'write', timing: '30days', decides: 'me', love: ['orange', 'cream'] };
const full = { ...rest, sells: 'Celebration cakes, $250\nCupcakes', best: 'Parents planning a birthday', better: 'Now they can enjoy their party', feels: ['Kind', 'Warm', 'Tasty'], contact: '0800 000 0000' };
/** The same brand, from before the questions were joined. */
const earlier = { ...rest, offers: 'Celebration cakes\nCupcakes', customer: 'Parents planning a birthday', after: 'Now they can enjoy their party', say: 'Kind, quick, tasty', feel: ['Warm', 'Playful'], pphone: '0800 000 0000' };
const send = (answers: object, more: object = {}) => readBrand({ name: 'Zainab', email: 'Zainab@Example.com', phone: '08000000001', whatsapp: true, answers, ...more });
const card = async (email = 'zainab@example.com') => (await findByEmail(email))!;

describe('the questions', () => {
  test('every id is used once, every choice has options, and every condition points at a real answer', () => {
    const all = [...QUESTIONS, ...EARLIER];
    assert.equal(new Set(all.map((q) => q.id)).size, all.length);
    for (const q of QUESTIONS) {
      assert.equal(['one', 'many', 'colours'].includes(q.kind), Boolean(q.options?.length), q.id);
      for (const w of q.when ?? []) { const from = QUESTIONS.find((x) => x.id === w.id)!; assert.ok(from && QUESTIONS.indexOf(from) < QUESTIONS.indexOf(q), q.id); for (const v of w.is) assert.ok(from.options!.some((o) => o.value === v), `${q.id}: ${v}`); }
    }
  });
  test('40 questions at most for everyone, and every earlier one has a place in a joined one', () => {
    assert.ok(QUESTIONS.filter((q) => !q.when).length <= 40);
    assert.deepEqual(QUESTIONS.flatMap((q) => q.from ?? []).sort(), EARLIER.map((q) => q.id).sort());
  });
  test('the timing and who-decides answers mean the same as in the seven questions', async () => {
    const { QUESTIONS: seven } = await import('../../tools/free-tools/src/questions/data.v1.ts');
    for (const id of ['timing', 'decides']) for (const o of QUESTIONS.find((q) => q.id === id)!.options!) assert.equal(seven.find((q) => q.id === id)!.options.find((x) => x.value === o.value)?.label, o.label);
  });
  test('nothing on the page uses a dash as punctuation, and no real client is named', () => {
    const all = JSON.stringify([STEPS, POINTS_NOTICE, WHY_NOTICE, BRANDS_BUILT]);
    assert.ok(!/[—–]/.test(all));
    assert.ok(!/nigeria|naira|lagos|abuja|₦/i.test(all));
    // The working draft is an inside note, so the page never mentions it.
    assert.ok(!/grand slam|value equation|draft offer|free offer/i.test(all));
  });
  test('the notice about points says what the Privacy Policy says', async () => {
    const policy = await readFile(new URL('../../src/app/privacy-policy/page.tsx', import.meta.url), 'utf8');
    for (const same of ['who to help first and which service may fit', 'points never change a price or whether you get a reply']) assert.ok(POINTS_NOTICE.text.includes(same) && policy.includes(same), same);
    assert.match(policy, /Build My Brand/);
  });
  test('only real answers to questions that were asked are kept', () => {
    const a = cleanBrand({ ...full, stage: 'nonsense', feel: ['Warm', 'Calm', 'Simple', 'Bold', 'Modern', 'made up'], feels: ['Warm', ' Tasty  cakes ', 'Tasty cakes', 7, '', 'x'.repeat(90)], stay: 'Keep the bird', sizes: 'x'.repeat(5000), people: ['a'], evil: 'x', approver: 'Hidden', __proto__: { brand: 'x' } });
    assert.equal(a.stage, undefined);
    assert.ok(!(a.feel as string[]).includes('made up'));
    assert.deepEqual(a.feels, ['Warm', 'Tasty cakes', 'x'.repeat(40)], 'their own words are kept, short and once');
    assert.equal((a.sizes as string).length, 1200);
    assert.equal(a.stay, 'Keep the bird');
    assert.equal(a.approver, undefined, 'they decide alone, so nobody else was asked about');
    assert.ok(!('evil' in a) && !('people' in a));
    assert.ok(!('sizes' in cleanBrand({ ...start, sizes: 'x' })), 'no packaging, no sizes');
  });
  test('each step knows what is still needed, and the card knows what print waits for', () => {
    assert.deepEqual(unmet(STEPS[0], {}).map((q) => q.id), ['brand', 'does', 'field', 'stage']);
    for (const s of STEPS) assert.deepEqual(unmet(s, cleanBrand(full)), [], s.id);
    const ids = missing(cleanBrand(full)).map((q) => q.id);
    for (const id of ['folder', 'sizes', 'pemail', 'prices', 'people', 'registered']) assert.ok(ids.includes(id), id);
    assert.ok(!ids.includes('pphone'));
    assert.ok(!asked(QUESTIONS.find((q) => q.id === 'folder')!, start));
    const text = briefText(cleanBrand(full), { name: 'Zainab' });
    for (const s of ['BRAND BRIEF: Sunbird Bakes', 'From Zainab', 'Brand today: I’m trading, with no proper logo yet', 'Colours they love: Orange, Cream', 'How it should feel: Kind, Warm, Tasty', '- Pack sizes', '- Email to print']) assert.ok(text.includes(s), s);
  });
});

describe('the draft offer only Ismail sees', () => {
  const same = { tired: 'Cakes that look nothing like the picture\nThey never reply', proof: ['pictures', 'words'], mend: 'We remake it', urgent: 'month', spend: 'gladly' };
  const cake = cleanBrand({ ...full, ...same, gets: 'A tasting\nThe cake', better: 'Now they can take photos they’re proud of\n“Where did you get that cake?”', steps: 'They choose\nThey approve\nWe deliver' });
  const before = cleanBrand({ ...earlier, ...same, mainprice: '$250', inside: 'A tasting\nThe cake', after: 'Now they can take photos they’re proud of', notice: '“Where did you get that cake?”', way: 'Choose\nApprove\nWe deliver', effort: 'Choose\nApprove' });
  const smile = cleanBrand({ brand: 'Palm Court Dental', does: 'We straighten teeth.', field: 'dental', stage: 'rebrand', sells: 'Aligners', better: 'Smile in every photo', proof: ['none'] });
  const gapsOf = (a: object) => offerGaps(cleanBrand(a)).map((q) => q.id);
  test('the short form gives the same draft as the long one did', () => {
    const now = draftOffer(cake), then = draftOffer(before);
    for (const k of ['names', 'parts', 'ready', 'value', 'market', 'fixes'] as const) assert.deepEqual(now[k], then[k], k);
  });
  test('a joined answer that covers one half leaves the other half missing, and only that half is asked for', () => {
    assert.ok(part(draftOffer({ ...cake, sells: 'Cakes' }), 'price').some((l) => l.from === 'gap'));
    const gaps = gapsOf({ sells: 'Cakes', gets: 'The cake', best: 'Parents', around: 'Dubai', better: 'Now they can rest', steps: 'Scan, plan, start', soon: 'About two weeks', busy: 'About 12 cakes' });
    for (const id of ['mainprice', 'extra', 'notfor', 'gather', 'notice', 'effort', 'first', 'season']) assert.ok(gaps.includes(id), id);
    for (const id of ['offers', 'inside', 'customer', 'where', 'after', 'way', 'finish', 'room', 'sells', 'best']) assert.ok(!gaps.includes(id), id);
    assert.ok(gapsOf({}).includes('sells') && !gapsOf({}).includes('offers'), 'nothing at all asks the whole question');
    assert.ok(!gapsOf({ stops: ['trust'] }).some((id) => ['stops', 'worry', 'stall'].includes(id)), 'any choice covers it');
    assert.deepEqual(missing(cleanBrand({ contact: '+971 50 000 0000\n12 Market Street, open 9 to 6' })).map((q) => q.id).slice(0, 4), ['pemail', 'handles', 'prices', 'pay']);
  });
  test('joined answers are read the way people really write them', () => {
    const read = (id: string, text: string, want: object) => { const { [id]: _, ...got } = parts({ [id]: text }); assert.deepEqual(got, want, text); };
    read('sells', 'Braces from 9,000 AED\nImplants', { offers: 'Braces\nImplants', mainprice: 'From 9,000 AED' });
    read('sells', 'Cakes\n$250 to $400', { offers: 'Cakes', mainprice: '$250 to $400' });
    read('sells', 'Box of 12 cupcakes\nPies, $5', { offers: 'Box of 12 cupcakes\nPies', mainprice: '' });
    read('gets', 'Gluten free bread\nFree delivery\nExtra: a candle', { inside: 'Gluten free bread', extra: 'Free delivery\nA candle' });
    read('best', 'Mums aged 30. Not for people in a hurry', { customer: 'Mums aged 30.', notfor: 'people in a hurry' });
    read('better', 'They enjoy the party, and friends ask “where is it from?”', { after: 'They enjoy the party', notice: '“where is it from?”' });
    read('steps', 'They get a call\nThey need to bring an ID\nWe start', { way: 'They get a call\nBring an ID\nWe start', effort: 'Bring an ID' });
    read('soon', 'A drawing the next day, and the whole thing in about two weeks', { first: 'A drawing the next day', finish: 'About two weeks' });
    read('soon', 'A sample in two days', { first: 'A sample in two days', finish: '' });
    read('busy', '10 weddings a month, busiest in December', { room: '10 weddings a month', season: 'December' });
  });
  test('someone halfway through the long form finds every word in the new boxes, with the same draft', () => {
    const long = { ...before, never: 'Cartoon cakes', avoid: ['pink'], codes: '#0E7C66', season: 'December', stall: 'late', worry: ['trust', 'price', 'time'], respect: 'No faces', more: 'Thank you', date: '6 March', timing: 'exploring', pay: 'Half first', symbols: 'A bird' };
    const now = cleanBrand(joined(cleanBrand(long), (v) => question('avoid').options!.find((o) => o.value === v)!.label));
    assert.ok(!Object.keys(now).some((id) => EARLIER.some((q) => q.id === id)));
    const text = JSON.stringify(now).toLowerCase();
    for (const w of ['cartoon cakes', 'pink', '#0e7c66', 'december', 'no faces', 'thank you', '6 march', 'half first', 'a bird', 'quick', 'tasty', 'playful', '$250', 'where did you get']) assert.ok(text.includes(w), w);
    assert.deepEqual(now.stops, ['trust', 'price', 'time', 'late']);
    assert.deepEqual(draftOffer(now).parts.map((p) => p.lines.filter((l) => l.from === 'gap').length), draftOffer(long as never).parts.map((p) => p.lines.filter((l) => l.from === 'gap').length));
  });
  test('a brand sent on the long form keeps its answers, in their own words, in the right step', () => {
    const kept = cleanBrand(earlier);
    for (const [id, v] of Object.entries(earlier)) assert.deepEqual(kept[id], v, id);
    assert.deepEqual(STEPS.flatMap((s) => given(s, kept)).map((q) => q.id).sort(), Object.keys(earlier).sort());
    for (const w of ['What they offer:\nCelebration cakes\nCupcakes', 'Three words: Kind, quick, tasty', 'Phone to print: 0800 000 0000']) assert.ok(briefText(kept).includes(w), w);
    assert.ok(!missing(kept).some((q) => q.id === 'pphone'));
  });
  const part = (d: ReturnType<typeof draftOffer>, id: string) => d.parts.find((p) => p.id === id)!.lines;
  test('the promise uses their own words, said to the customer', () => {
    assert.equal(part(draftOffer(cake), 'promise')[0].text, 'Take photos you’re proud of, without cakes that look nothing like the picture.');
    assert.equal(part(draftOffer(smile), 'promise')[0].text, 'Smile in every photo.');
  });
  test('proof, a guarantee, a limit and a price are never made up', () => {
    const d = draftOffer(smile);
    for (const id of ['proof', 'mend', 'now', 'price']) { assert.ok(part(d, id).some((l) => l.from === 'gap'), id); assert.ok(!part(d, id).some((l) => l.from === 'theirs'), id); }
    assert.equal(part(draftOffer(cake), 'mend')[0].text, 'We remake it');
    assert.ok(d.ready < draftOffer(cake).ready);
  });
  test('a claim nobody can prove is pointed out', () => {
    assert.equal(draftOffer(cake).watch.length, 0);
    assert.equal(draftOffer({ ...cake, after: 'Get guaranteed results and 90% less stress' }).watch.length, 1);
  });
  test('every kind of business gets names and ideas, and a brand from before these questions still works', () => {
    for (const o of QUESTIONS.find((q) => q.id === 'field')!.options!) { const d = draftOffer({ ...cake, field: o.value }); assert.ok(d.names.length >= 2 && part(d, 'extras').some((l) => l.from === 'idea'), o.value); }
    const old = draftOffer({ brand: 'Old One', does: 'We sell soap.', stage: 'new', offers: 'Soap' });
    assert.ok(old.asks.length > 14 && offerText({ brand: 'Old One' }).includes('STILL MISSING'));
  });
  test('the missing questions can be sent as a message about the brand, in words that fit', () => {
    const text = askText('Noor Hadi', draftOffer(smile).asks);
    assert.ok(text.startsWith('Hi Noor,') && !/offer\b/i.test(text.replace(/Which treatments do you offer[^?]*\?/, '')));
    assert.match(text, /What exactly|what exactly/); assert.match(text, /patient/);
    assert.ok(!/patient/.test(askText('Sam', offerGaps({ field: 'food' }).map((q) => q.ask))));
    for (const id of OFFER_ASKS) assert.ok(QUESTIONS.some((q) => q.id === id), id);
    assert.equal(worded(question('best'), smile).ask, 'Who is your best patient, and who is it not right for?');
  });
});

describe('the brands on show', () => {
  test('every picture is there, and every name is used once', async () => {
    assert.equal(new Set(BRANDS_BUILT.map((b) => b.id)).size, BRANDS_BUILT.length);
    assert.deepEqual([BRANDS_BUILT[0].id, BRANDS_BUILT[1].id, BRANDS_BUILT.at(-1)!.id], ['rok', 'olaiya', 'mystique']);
    assert.deepEqual(BRANDS_BUILT.filter((b) => b.before).map((b) => b.id), ['olaiya']);
    for (const b of BRANDS_BUILT) for (const src of [b.logo.src, ...b.shots.map((x) => x.src), ...(b.before ? [b.before.src] : [])]) assert.ok((await readFile(new URL(`../../public${src}`, import.meta.url))).length > 1000, src);
  });
});

describe('from the page to the lead card', () => {
  test('nothing is kept without a name, an email, a brand and what they do', () => {
    assert.ok(send(start));
    for (const wrong of [{ name: '' }, { email: 'no' }]) assert.equal(send(start, wrong), null);
    assert.equal(send({ brand: 'X' }), null);
    for (const odd of [null, 7, [], 'x']) assert.equal(readBrand(odd), null);
  });
  test('the whole path: register, carry on, finish, and Ismail reads it', async () => {
    await saveSettings({ sending: 'on' });
    const ref = (await saveBrand(send(start)!))!;
    let lead = await card();
    assert.equal(lead.source.first, BRAND_SOURCE);
    assert.equal(lead.business.name, 'Sunbird Bakes');
    assert.equal(lead.phone, '+2348000000001');
    assert.equal(lead.stage, 'qualifying');
    assert.equal(score(lead).group, 'unknown', 'too little is known yet');
    assert.match(lead.next!.what, /haven’t finished/);
    assert.ok(lead.may.contact!.wording.includes(BRAND_WORDING) && lead.may.whatsapp);
    assert.ok(lead.history.some((h) => h.text.includes(POINTS_NOTICE.title)));
    assert.equal(world.sent.length, 0, 'registering alone sends no email');

    assert.deepEqual(await saveBrand(send({ ...start, sells: 'Cakes', best: 'Parents' }, { ref })!), ref);
    assert.equal((await card()).brands!.length, 1);
    assert.equal((await card()).history.filter((h) => h.kind === 'answers').length, 1, 'saving a step adds nothing to the history');

    await saveBrand(send(full, { ref, done: true })!);
    lead = await card();
    assert.ok(lead.brands![0].doneAt);
    const s = score(lead);
    assert.deepEqual([s.points, s.group], [70, 'hot'], '20 timing, 15 decides, 15 asked us to build, 20 finished');
    assert.equal(service(lead), 'Brand kit, $350 or $950');
    assert.equal(lead.next!.what, 'Read their brand answers and reply');
    assert.equal(world.sent.length, 1);
    assert.deepEqual(world.sent[0].to, ['info@scalewitholaiya.com']);
    assert.equal(world.sent[0].subject, 'New brand to build: Sunbird Bakes');
    for (const w of ['Zainab', 'Within 30 days', 'Pack sizes', 'Hot, 70 points']) assert.ok(world.sent[0].text.includes(w), w);

    const seen = await act('load', {}) as any;
    assert.equal(seen.leads[0].brands[0].answers.sells, 'Celebration cakes, $250\nCupcakes');
    assert.ok(morningList(await allLeads()).some((x) => x.items.some((i) => i.name === 'Zainab' && /brand answers/.test(i.text))));
    // Changing an answer afterwards doesn't send another note.
    await saveBrand(send({ ...full, feels: ['Joyful'] }, { ref, done: true })!);
    assert.equal(world.sent.length, 1);
    assert.deepEqual((await card()).brands![0].answers.feels, ['Joyful']);
    // Once Ismail has written, the card moves on.
    const after = await act('wrote', { id: lead.id, by: 'email', text: 'Hello' }) as any;
    assert.equal(brandWaiting(after), undefined);
    assert.match(after.next.what, /Personal follow-up 2/);
  });
  test('someone already on the list keeps one card, and their earlier answers', async () => {
    await run.toolStarted({ name: 'Zainab', email: 'zainab@example.com', tool: 'offer', tips: true });
    await run.answered({ name: 'Zainab', email: 'zainab@example.com', from: 'Offer Builder', answers: { what: 'Cakes', problem: 'enquiries', often: 'daily', help: 'self' }, contact: 'email', whatsapp: false });
    await saveBrand(send(full, { done: true })!);
    const all = await allLeads();
    assert.equal(all.length, 1);
    assert.equal(all[0].source.first, 'Offer Builder');
    assert.equal(all[0].source.latest, BRAND_SOURCE);
    assert.equal(all[0].answers.problem, 'enquiries');
    assert.equal(score(all[0]).group, 'hot');
  });
  test('a registration never starts an automatic email by itself', async () => {
    await saveSettings({ sending: 'on' });
    await saveBrand(send({ ...start, timing: 'exploring' })!);
    const lead = await card();
    for (const d of [1, 2, 3, 7, 14, 30, 95]) assert.equal(dueEmail(lead, Date.now() + d * DAY), null, `day ${d}`);
    await saveBrand(send({ ...full, timing: 'exploring' }, { ref: { id: lead.brands![0].id, key: lead.brands![0].key }, done: true })!);
    for (const d of [1, 2, 3, 7, 14, 30, 95]) assert.equal(dueEmail(await card(), Date.now() + d * DAY), null, `finished, day ${d}`);
  });
  test('nobody can change someone else’s brand by typing their email', async () => {
    const ref = (await saveBrand(send(full, { done: true })!))!;
    const other = (await saveBrand(send({ ...start, brand: 'Not mine' }, { ref: { id: ref.id, key: 'guess' } })!))!;
    assert.notEqual(other.id, ref.id);
    const lead = await card();
    assert.deepEqual(lead.brands!.map((b) => b.answers.brand), ['Sunbird Bakes', 'Not mine']);
    for (let i = 2; i < MOST_BRANDS; i++) assert.ok(await saveBrand(send({ ...start, brand: `B${i}` })!));
    assert.equal(await saveBrand(send({ ...start, brand: 'One too many' })!), null);
    assert.equal((await card()).brands!.length, MOST_BRANDS);
  });
  test('the kind of business picks the side, and never moves a card he has sorted', () => {
    const at = (answers: object, pathway?: string) => { const lead = { id: 'a', name: 'A', email: 'a@example.com', business: {}, answers: {}, tools: {}, source: {}, may: {}, stage: 'new', readiness: {}, checks: {}, sent: {}, followUps: 0, history: [], ...(pathway && { pathway }) } as never; putBrand(lead, send(answers)!, true, { id: 'b', key: 'k' }); return (lead as { pathway?: string }).pathway; };
    assert.equal(at({ ...start, field: 'dental' }), 'dental');
    assert.equal(at(start), 'general');
    assert.equal(at({ ...start, field: 'dental' }, 'general'), 'general');
    assert.equal(at({ ...start, field: '' }), undefined);
  });
  test('someone who stopped all emails stays stopped, and Ismail is told', async () => {
    await saveSettings({ sending: 'on' });
    await saveBrand(send(start)!);
    await run.stopAll((await card()).id, 'They asked to stop');
    world.sent.length = 0;
    await saveBrand(send(full, { done: true })!);
    const lead = await card();
    assert.equal(lead.stage, 'stop');
    assert.ok(lead.may.contact!.stoppedAt && lead.may.whatsapp!.stoppedAt);
    assert.match(world.sent[0].subject, /stopped your emails before/);
  });
  test('sending off keeps the answers and sends nothing; a refused email loses nothing', async () => {
    await saveBrand(send(full, { done: true })!);
    assert.equal(world.sent.length, 0);
    assert.ok((await card()).brands![0].doneAt);
    await saveSettings({ sending: 'test' });
    world.state.refuseEmail = 1;
    assert.ok(await saveBrand(send(full, { email: 'two@example.com', done: true })!));
    assert.ok((await card('two@example.com')).brands![0].doneAt);
  });
  test('two saves at once are both kept, and joined cards keep every brand', async () => {
    const refs = await Promise.all(Array.from({ length: 4 }, (_, i) => saveBrand(send({ ...start, brand: `B${i}` })!)));
    assert.equal(new Set(refs.map((r) => r!.id)).size, 4);
    assert.equal((await allLeads()).length, 1);
    await saveBrand(send(start, { email: 'two@example.com' })!);
    const joined = await act('join', { id: (await card()).id, other: (await card('two@example.com')).id }) as any;
    assert.equal(joined.brands.length, 5);
  });
  test('a sale in progress keeps its next step; a client or an old lead with a new brand comes back to the top', async () => {
    await saveBrand(send(start)!);
    const at = async (stage: Stage) => { const lead = await card(); Object.assign(lead, { stage, stageAt: iso() }); delete lead.next; return lead; };
    const fresh = { id: 'b', key: 'k' };
    for (const stage of ['lost', 'later', 'notfit'] as Stage[]) { const lead = await at(stage); putBrand(lead, send(full, { done: true })!, false, fresh); assert.equal(lead.stage, 'qualified', stage); assert.match(lead.next!.what, /brand answers/); }
    const won = await at('won'); putBrand(won, send(full, { done: true })!, false, fresh);
    assert.equal(won.stage, 'won'); assert.match(won.next!.what, /brand answers/);
    const deciding = await at('deciding'); putBrand(deciding, send(full, { done: true })!, false, fresh);
    assert.equal(deciding.stage, 'deciding'); assert.match(deciding.next!.what, /doubt/);
  });
  test('six messages for a finished and an unfinished brand', () => {
    for (const done of [true, false]) for (const first of ['Zainab', '']) {
      const all = brandFollowUps({ first, brand: 'Sunbird Bakes', done, missing: done ? ['the email address to print'] : [] });
      assert.equal(all.length, 6);
      for (const m of all) assert.ok(!/[—–]|undefined/.test(m.subject + m.email + m.whatsapp), m.name);
    }
  });
});
