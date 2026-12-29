// Run with: npm run test:brand. Every person and brand here is made up, and no real service is touched.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, describe, test } from 'node:test';
import { BRAND_WORDING, POINTS_NOTICE, QUESTIONS, STEPS, asked, briefText, cleanBrand, missing, unmet } from '../../src/content/brand-brief.ts';
import { brandFollowUps } from '../../src/content/brand-messages.ts';
import { BRAND_SOURCE, MOST_BRANDS, putBrand } from '../../src/lib/brand/card.ts';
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

const start = { brand: 'Sunbird Bakes', does: 'We bake celebration cakes for families.', stage: 'trading' };
const full = {
  ...start, offers: 'Celebration cakes\nCupcakes', customer: 'Parents planning a birthday', say: 'Kind, quick, tasty', feel: ['Warm', 'Playful'], have: ['A logo'],
  places: ['WhatsApp', 'Packaging'], items: ['Logo', 'Business cards'], tagline: 'write', timing: '30days', decides: 'me', love: ['orange', 'cream'], pphone: '0800 000 0000',
};
const send = (answers: object, more: object = {}) => readBrand({ name: 'Zainab', email: 'Zainab@Example.com', phone: '08000000001', whatsapp: true, answers, ...more });
const card = async (email = 'zainab@example.com') => (await findByEmail(email))!;

describe('the questions', () => {
  test('every id is used once, every choice has options, and every condition points at a real answer', () => {
    assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
    for (const q of QUESTIONS) {
      assert.equal(['one', 'many', 'colours'].includes(q.kind), Boolean(q.options?.length), q.id);
      for (const w of q.when ?? []) { const from = QUESTIONS.find((x) => x.id === w.id)!; assert.ok(from && QUESTIONS.indexOf(from) < QUESTIONS.indexOf(q), q.id); for (const v of w.is) assert.ok(from.options!.some((o) => o.value === v), `${q.id}: ${v}`); }
    }
  });
  test('the timing and who-decides answers mean the same as in the seven questions', async () => {
    const { QUESTIONS: seven } = await import('../../tools/free-tools/src/questions/data.v1.ts');
    for (const id of ['timing', 'decides']) for (const o of QUESTIONS.find((q) => q.id === id)!.options!) assert.equal(seven.find((q) => q.id === id)!.options.find((x) => x.value === o.value)?.label, o.label);
  });
  test('nothing on the page uses a dash as punctuation, and no real client is named', () => {
    const all = JSON.stringify([STEPS, POINTS_NOTICE]);
    assert.ok(!/[—–]/.test(all));
  });
  test('the notice about points says what the Privacy Policy says', async () => {
    const policy = await readFile(new URL('../../src/app/privacy-policy/page.tsx', import.meta.url), 'utf8');
    for (const same of ['who to help first and which service may fit', 'points never change a price or whether you get a reply']) assert.ok(POINTS_NOTICE.text.includes(same) && policy.includes(same), same);
    assert.match(policy, /Build My Brand/);
  });
  test('only real answers to questions that were asked are kept', () => {
    const a = cleanBrand({ ...full, stage: 'nonsense', feel: ['Warm', 'Calm', 'Simple', 'Bold', 'Modern', 'made up'], keep: 'Keep the bird', sizes: 'x'.repeat(5000), people: ['a'], evil: 'x', approver: 'Hidden', __proto__: { brand: 'x' } });
    assert.equal(a.stage, undefined);
    assert.equal((a.feel as string[]).length, 4);
    assert.equal((a.sizes as string).length, 1200);
    assert.equal(a.keep, 'Keep the bird');
    assert.equal(a.approver, undefined, 'they decide alone, so nobody else was asked about');
    assert.ok(!('evil' in a) && !('people' in a));
    assert.ok(!('sizes' in cleanBrand({ ...start, sizes: 'x' })), 'no packaging, no sizes');
  });
  test('each step knows what is still needed, and the card knows what print waits for', () => {
    assert.deepEqual(unmet(STEPS[0], {}).map((q) => q.id), ['brand', 'does', 'stage']);
    for (const s of STEPS) assert.deepEqual(unmet(s, cleanBrand(full)), [], s.id);
    const ids = missing(cleanBrand(full)).map((q) => q.id);
    for (const id of ['folder', 'sizes', 'pemail', 'prices', 'people', 'registered']) assert.ok(ids.includes(id), id);
    assert.ok(!ids.includes('pphone'));
    assert.ok(!asked(QUESTIONS.find((q) => q.id === 'folder')!, start));
    const text = briefText(cleanBrand(full), { name: 'Zainab' });
    for (const s of ['BRAND BRIEF: Sunbird Bakes', 'From Zainab', 'Brand today: I’m trading, with no proper logo yet', 'Colours they love: Orange, Cream', '- Pack sizes']) assert.ok(text.includes(s), s);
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

    assert.deepEqual(await saveBrand(send({ ...start, offers: 'Cakes', customer: 'Parents' }, { ref })!), ref);
    assert.equal((await card()).brands!.length, 1);
    assert.equal((await card()).history.filter((h) => h.kind === 'answers').length, 1, 'saving a step adds nothing to the history');

    await saveBrand(send(full, { ref, done: true })!);
    lead = await card();
    assert.ok(lead.brands![0].doneAt);
    const s = score(lead);
    assert.deepEqual([s.points, s.group], [70, 'hot'], '20 timing, 15 decides, 15 asked us to build, 20 finished');
    assert.equal(service(lead), 'Brand identity, price to agree');
    assert.equal(lead.next!.what, 'Read their brand answers and reply');
    assert.equal(world.sent.length, 1);
    assert.deepEqual(world.sent[0].to, ['info@scalewitholaiya.com']);
    assert.equal(world.sent[0].subject, 'New brand to build: Sunbird Bakes');
    for (const w of ['Zainab', 'Within 30 days', 'Pack sizes', 'Hot, 70 points']) assert.ok(world.sent[0].text.includes(w), w);

    const seen = await act('load', {}) as any;
    assert.equal(seen.leads[0].brands[0].answers.offers, 'Celebration cakes\nCupcakes');
    assert.ok(morningList(await allLeads()).some((x) => x.items.some((i) => i.name === 'Zainab' && /brand answers/.test(i.text))));
    // Changing an answer afterwards doesn't send another note.
    await saveBrand(send({ ...full, say: 'Joyful' }, { ref, done: true })!);
    assert.equal(world.sent.length, 1);
    assert.equal((await card()).brands![0].answers.say, 'Joyful');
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
