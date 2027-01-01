// Module 3: the Prospects page, and the lead card for someone he contacted first. Everyone and everything here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { BY_HAND, CAME_FROM, LINKED, PLACES } from '../../src/content/business.ts';
import { openers } from '../../src/content/lead-messages.ts';
import { packages, startSmall } from '../../src/content/pricing.ts';
import { ASK_INTRO, FITS, LIMITS, SAY } from '../../src/content/prospects.ts';
import { SITE_PRICES } from '../../src/content/websites.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { businessStep, numbersOf, placeOf, recordsOf, toolsIn, type Docs } from '../../src/lib/leads/business.ts';
import { fridayNote } from '../../src/lib/leads/friday.ts';
import { clearOld, dueProspects, isSame, linkOf, prospectSums, whatNext, type Prospect } from '../../src/lib/leads/prospects.ts';
import { dailyRun } from '../../src/lib/leads/run.ts';
import { DAY, needsDate, service } from '../../src/lib/leads/score.ts';
import { blankLead, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, Tool } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => { world.close(); });
const at = (d: string, hour = 9) => Date.parse(`${d}T${String(hour).padStart(2, '0')}:00:00+01:00`);
const NOW = at('2027-01-05');
/** The steps on a list that lives only here. */
function desk() {
  const docs: Docs = {}, press = (action: string, body: Record<string, unknown>, now = NOW) => { const { doc, change } = businessStep(action, body, now), copy = structuredClone(docs[doc] ?? {}); change(copy); docs[doc] = copy; return copy.list as Prospect[]; };
  const id = (name: string) => (docs.prospects.list as Prospect[]).find((p) => p.name === name)!.id;
  return { docs, press, id, one: (name: string) => (docs.prospects.list as Prospect[]).find((p) => p.name === name)! };
}
const school = { path: 'general', name: 'Bright Steps School', trade: 'School', area: 'Yaba', page: 'https://www.brightsteps.example/', saw: 'Admissions are open' };

describe('the Prospects page', () => {
  test('a business goes from To check to Chosen to Contacted, with a date each time', () => {
    const d = desk(); d.press('prospectAdd', school);
    assert.deepEqual([d.one(school.name).stage, d.one(school.name).checked, d.one(school.name).next], ['check', '2027-01-05', undefined]);
    assert.throws(() => d.press('prospectChoose', { id: d.id(school.name), reach: 'visit' }), /Choose the day/);
    assert.throws(() => d.press('prospectChoose', { id: d.id(school.name), reach: 'visit', next: '2027-01-04' }), /Choose the day/);
    for (const reach of ['whatsapp', undefined]) assert.throws(() => d.press('prospectChoose', { id: d.id(school.name), reach, next: '2027-01-06' }), /Choose how/);
    d.press('prospectChoose', { id: d.id(school.name), reach: 'intro', by: 'Femi Ade', next: '2027-01-06' });
    assert.equal(whatNext(d.one(school.name)), 'Ask Femi Ade for the introduction'); assert.equal(dueProspects(d.docs.prospects.list, NOW).length, 0); assert.equal(dueProspects(d.docs.prospects.list, at('2027-01-06')).length, 1);
    d.press('prospectMet', { id: d.id(school.name), how: 'intro' }, at('2027-01-06'));
    assert.deepEqual([d.one(school.name).stage, d.one(school.name).next], ['contacted', '2027-01-13']);
    assert.throws(() => d.press('prospectMet', { id: d.id(school.name), how: 'intro' }), /recorded that already/);
  });
  test('one reminder, and never a second', () => {
    const d = desk(); d.press('prospectAdd', school);
    assert.throws(() => d.press('prospectAgain', { id: d.id(school.name) }), /first contact/);
    d.press('prospectMet', { id: d.id(school.name), how: 'visit' }); d.press('prospectAgain', { id: d.id(school.name) }, at('2027-01-12'));
    assert.equal(d.one(school.name).next, '2027-01-19'); assert.throws(() => d.press('prospectAgain', { id: d.id(school.name) }), /reminded them once/);
  });
  test('a mistake can be taken back, and the count with it', () => {
    const d = desk(); d.press('prospectAdd', school); d.press('prospectMet', { id: d.id(school.name), how: 'visit', on: '2027-01-04' });
    assert.deepEqual(d.docs.prospects.days, { '2027-01-04': { met: 1, general_met: 1 } }); d.press('prospectBack', { id: d.id(school.name) });
    assert.deepEqual(d.docs.prospects.days, {}); assert.deepEqual([d.one(school.name).stage, d.one(school.name).met], ['chosen', undefined]);
    d.press('prospectBack', { id: d.id(school.name) }); assert.deepEqual([d.one(school.name).stage, d.one(school.name).next], ['check', undefined]);
  });
  test('phone numbers, emails and WhatsApp links are turned away, and ordinary numbers are not', () => {
    const d = desk();
    for (const bad of [{ saw: 'Call 0801 234 5678' }, { saw: 'Call +234 (801) 234-5678' }, { name: 'Owner owner@example.com' }, { area: 'ask 08012345678' }, { page: 'wa.me/2348012345678' }, { page: 'https://api.whatsapp.com/send?phone=1' }, { page: '08012345678' }]) assert.throws(() => d.press('prospectAdd', { ...school, ...bad }), /Leave out phone numbers/, JSON.stringify(bad));
    d.press('prospectAdd', { ...school, saw: 'Open since 1998, with 300 pupils, 12 classes and fees of 250,000 naira', page: 'instagram.com/brightsteps2019' }); assert.equal(d.docs.prospects.list.length, 1);
    assert.throws(() => d.press('prospectChoose', { id: d.id(school.name), reach: 'intro', by: 'Femi 08012345678', next: '2027-01-06' }), /only a name/);
  });
  test('several at once: known ones are left out, and a bad line is named', () => {
    const d = desk(), cards = [{ name: 'Glow House', person: 'Ada' }, { name: 'Old Town Motors', person: 'Musa', stop: true }];
    d.press('prospectAdd', { many: 'Bright Steps School | School | Yaba | brightsteps.example | Open day | on Saturday\n\nGlow House | Beauty\n| | |\nbright steps school\nOld Town Motors\nOak Tree', cards });
    assert.deepEqual(d.docs.prospects.list.map((p: Prospect) => p.name), ['Bright Steps School', 'Oak Tree']); assert.equal(d.one(school.name).saw, 'Open day on Saturday');
    assert.throws(() => d.press('prospectAdd', { many: 'Fine\nBad | | | | 08012345678' }), /Line 2: Leave out/); assert.equal(d.docs.prospects.list.length, 2, 'nothing is half added');
    assert.throws(() => d.press('prospectAdd', { many: Array.from({ length: LIMITS.paste + 1 }, (_, i) => `B${i}`).join('\n') }), /more than 30/);
    assert.throws(() => d.press('prospectAdd', { name: 'Glow House', cards }), /under Leads already, on Ada’s card/); assert.throws(() => d.press('prospectAdd', { name: 'old town motors', cards }), /asked you to stop/); assert.throws(() => d.press('prospectAdd', { name: 'Oak Tree' }), /on this list already/);
    assert.throws(() => d.press('prospectAdd', { name: ' ' }), /name of the business/);
  });
  test('the same page is the same business, and two on one website are not', () => {
    assert.ok(isSame({ page: 'https://www.a.example/shop/' }, { page: 'a.example/shop' })); assert.ok(isSame({ name: 'Zao’s Treat' }, { name: 'ZAOS TREAT' }));
    assert.ok(!isSame({ name: 'One', page: 'instagram.com/one' }, { name: 'Two', page: 'instagram.com/two' })); assert.ok(!isSame({ name: '', page: '' }, { name: '', page: '' }));
    for (const v of ['javascript:alert(1)', 'data:text/html,x', 'Seen on a sign', 'https://user:pass@a.example', 'localhost', '']) assert.equal(linkOf(v), undefined, v); assert.equal(linkOf('a.example/x'), 'https://a.example/x');
  });
  test('someone who asked to stop keeps only a name, and can’t be contacted or added again', () => {
    const d = desk(); d.press('prospectAdd', school); d.press('prospectStop', { id: d.id(school.name) });
    assert.deepEqual(Object.keys(d.one(school.name)).sort(), ['checked', 'id', 'name', 'page', 'path', 'stage', 'touched']);
    for (const [a, b] of [['prospectChoose', { reach: 'visit', next: '2027-01-06' }], ['prospectMet', { how: 'visit' }]] as const) assert.throws(() => d.press(a, { id: d.id(school.name), ...b }), /asked you to stop/);
    assert.throws(() => d.press('prospectAdd', { name: 'BRIGHT STEPS SCHOOL' }), /asked you to stop/); assert.equal(clearOld(structuredClone(d.docs.prospects), NOW + 400 * DAY), 0, 'and is never cleared');
  });
  test('a business with no answer is cleared after 90 days, and the counts stay', () => {
    const d = desk(); d.press('prospectAdd', school); d.press('prospectMet', { id: d.id(school.name), how: 'visit' });
    assert.equal(clearOld(structuredClone(d.docs.prospects), NOW + 90 * DAY), 0); const doc = structuredClone(d.docs.prospects); assert.equal(clearOld(doc, NOW + 91 * DAY), 1); assert.deepEqual([doc.list, doc.days], [[], { '2027-01-05': { met: 1, general_met: 1 } }]);
  });
  test('it shows in what needs him and in the Friday numbers', () => {
    const d = desk(), quiet = fridayNote([], recordsOf({}), at('2027-01-08', 7)).lines.join('\n'); assert.doesNotMatch(quiet, /New businesses/);
    d.press('prospectAdd', school); d.press('prospectMet', { id: d.id(school.name), how: 'visit' }); const r = recordsOf(d.docs);
    assert.match(fridayNote([], r, at('2027-01-08', 7)).lines.join('\n'), /New businesses: you contacted 1, and 0 answered/); assert.deepEqual(prospectSums(r.prospects, '2027-01-05', '2027-01-06'), { met: 1, answered: 0 }); assert.deepEqual(prospectSums(r.prospects, '2027-01-01', '2027-01-05'), { met: 0, answered: 0 });
    assert.ok(!numbersOf([], r, { now: at('2027-01-08') }).needs.some((n) => n.go.includes('prospects'))); assert.ok(numbersOf([], r, { now: at('2027-01-12') }).needs.some((n) => n.go.includes('prospects') && /Every other business: 1 business is due/.test(n.text)));
  });
});

describe('when someone answers', () => {
  beforeEach(() => { world.clear(); });
  const add = async (p: object = school) => { const got = await act('prospectAdd', { ...p }) as any; return got.docs.prospects.list.at(-1).id as string; };
  const next = { what: 'Call them', due: '2027-02-01' };
  test('they get one lead card with his next step, and leave the list', async () => {
    const id = await add(); await act('prospectChoose', { id, reach: 'intro', by: 'Femi Ade', next: '2999-01-01' }); await act('prospectMet', { id, how: 'intro' });
    const got = await act('prospectLead', { id, name: 'Ada Obi', phone: '0801 234 5678', said: 'Replies are slow', next }) as any;
    assert.equal(got.card.stopKey, undefined); assert.deepEqual(got.docs.prospects.list, []);
    const lead = (await getLead(got.card.id))!;
    assert.deepEqual([lead.name, lead.phone, lead.business.name, lead.business.sector, lead.next?.what, lead.next?.own, placeOf(lead), lead.sentBy?.name, lead.contact], ['Ada Obi', '+2348012345678', school.name, 'School', 'Call them', true, 'friend', 'Femi Ade', undefined]);
    assert.deepEqual(lead.may, {}, 'nothing here is a yes to messages'); assert.ok(lead.history.some((h) => h.text.includes('Replies are slow'))); assert.ok(lead.history.some((h) => h.text.includes('From Prospects'))); assert.equal(world.sent.length, 0, 'nothing is sent');
    await assert.rejects(act('prospectAdd', { name: 'bright steps school' }), /under Leads already/); await assert.rejects(act('prospectLead', { id, name: 'Ada', phone: '08012345678', next }), /isn’t on the list/);
  });
  test('a person who has a card already keeps that one', async () => {
    const lead = await act('add', { pathway: 'dental', name: 'Ada Obi', phone: '08012345678', source: 'WhatsApp' }) as Lead, id = await add();
    const got = await act('prospectLead', { id, name: 'Ada', phone: '08012345678', next, talk: true }) as any;
    assert.equal(got.card.id, lead.id); assert.deepEqual([got.card.name, got.card.business.name, got.card.source.first, got.card.contact], ['Ada Obi', school.name, 'WhatsApp', 'talk']); assert.equal((await act('load', {}) as any).leads.length, 1);
  });
  test('it needs a way to reach them, a next step and a date, and respects a stop', async () => {
    const id = await add();
    for (const [body, why] of [[{ name: 'Ada', next }, /email address or a phone/], [{ name: 'Ada', phone: '123', next }, /check the phone/], [{ name: 'Ada', phone: '08012345678' }, /next step needs words/], [{ phone: '08012345678', next }, /needs a name/]] as const) await assert.rejects(act('prospectLead', { id, ...body }), why);
    const lead = await act('add', { pathway: 'dental', name: 'Ben', phone: '08099999999' }) as Lead; await act('stopped', { id: lead.id }); await assert.rejects(act('prospectLead', { id, name: 'Ben', phone: '08099999999', next }), /asked you to stop/);
    assert.equal((await act('numbers', {}) as any).docs.prospects.list.length, 1, 'the business is still there');
  });
  test('a list the browser sends is never used in place of the real cards', async () => {
    await act('add', { pathway: 'dental', name: 'Ada', phone: '08012345678' }).then((l: any) => act('update', { id: l.id, change: { business: { name: school.name } } }));
    await assert.rejects(act('prospectAdd', { ...school, cards: [] }), /under Leads already/);
  });
  test('the morning email names the ones due, and old ones are cleared', async () => {
    await saveSettings({ sales: true, sending: 'on', alertTo: 'ismail@example.com' });
    const id = await add(); await act('prospectChoose', { id, reach: 'visit', next: '2999-01-01' }); const doc = (await act('numbers', {}) as any).docs.prospects.list[0]; assert.equal(doc.stage, 'chosen');
    const day = Date.now() + 100 * DAY; await act('prospectBack', { id }); await dailyRun(day); assert.equal((await act('numbers', {}) as any).docs.prospects.list.length, 0);
    const two = await add(); await act('prospectMet', { id: two, how: 'visit' }); world.sent.length = 0; await dailyRun(Date.now() + 8 * DAY); assert.match(world.sent.map((m) => m.text).join('\n'), /EVERY OTHER BUSINESS\n\nNew businesses to contact\nBright Steps School: See if they’ve answered/);
  });
});

describe('the lead card for someone he contacted first', () => {
  const lead = (more: Partial<Lead> = {}) => ({ ...blankLead({ name: 'Ada Obi', email: 'ada@example.com' }, 'Found by you'), ...more }) as Lead;
  test('a card he adds is never left without a date', async () => {
    world.clear();
    const bare = await act('add', { pathway: 'dental', name: 'Ada', phone: '08012345678', source: 'Found by you' }) as Lead; assert.deepEqual([bare.next?.what, bare.next?.who], ['Choose the next step with them, and its date', 'Ismail']); assert.equal(bare.contact, undefined);
    const set = await act('add', { pathway: 'dental', name: 'Ben', phone: '08012345679', next: { what: 'Call Ben', due: '2027-02-01' } }) as Lead; assert.deepEqual([set.next?.what, set.next?.own], ['Call Ben', true]); await assert.rejects(act('add', { pathway: 'dental', name: 'Cee', phone: '08012345670', next: { what: 'Call', due: '' } }), /words and a date/);
    assert.ok(!needsDate(lead({ tools: { offer: { startedAt: '2027-01-01' } } }))); assert.ok(!needsDate(lead({ stage: 'nurturing' }))); assert.ok(!needsDate(lead({ imported: true }))); assert.ok(!needsDate(lead({ may: { tips: { at: '', wording: '' } } }))); assert.ok(needsDate(lead({ may: { tips: { at: '', wording: '', stoppedAt: '1' } } })));
  });
  test('its messages never thank them for something they haven’t said, promise nothing and name no price', () => {
    const all = [...openers({ first: 'Ada', track: 'followup' }).flatMap((m) => [m.email, m.whatsapp, m.subject]), ...Object.values(SAY).flatMap((s) => Object.values(s)), ASK_INTRO, ...Object.values(FITS).flat()].join('\n');
    assert.doesNotMatch(all, /You said|about your business\. |—|–|undefined|guarantee/); assert.doesNotMatch(openers({ first: '', track: 'followup' }).map((m) => m.email + m.whatsapp).join(''), /\$|undefined/);
    assert.match(openers({ first: '', track: 'time' })[0].whatsapp, /^Hello \[name\]/);
  });
  test('every “Came from” choice he can link to a place does, and nobody gets a link for being found', () => {
    for (const c of Object.values(CAME_FROM).flat()) assert.equal(Boolean(BY_HAND[c.toLowerCase()]), c !== 'Other', c); for (const p of Object.values(BY_HAND)) assert.ok(p in PLACES); assert.ok(!LINKED.includes('found'));
  });
  test('the service to discuss follows the tool’s own path, with the audit before a build', () => {
    const tool = (t: Tool, answers = {}) => service(lead({ tools: { [t]: { startedAt: '2027-01-01' } }, answers }));
    const audit = startSmall[0].prices[0].price, session = startSmall[1].prices[0].price, workshop = startSmall[2].prices[0].price;
    for (const t of ['diagnostic', 'assessment', 'calculator'] as const) assert.ok(tool(t).startsWith('The Lost Patient Audit') && tool(t).includes(audit), t);
    assert.ok(tool('calculator').includes(packages[0].price.replace(/^From/, 'from'))); assert.ok(tool('offer').includes(session)); for (const t of ['prompts', 'checklist'] as const) { assert.ok(tool(t).includes(workshop)); assert.ok(tool(t, { team: '1' }).includes(session)); }
    assert.match(tool('website-check'), /^The One-Week Patient Page, \$150, or The Website Patients Trust, \$1,500/); assert.deepEqual([SITE_PRICES['site-page'], SITE_PRICES['site-full']], [150, 1500]);
    assert.match(service(lead({ answers: { help: 'build', problem: 'closing' } })), /^The Lost Patient Audit, \$499, then The Never-Forget Follow-Up System/); assert.equal(service(lead()), 'Not known yet');
  });
});

describe('what each free tool brings', () => {
  const t = (day: string) => new Date(at(day)).toISOString(), person = (more: Partial<Lead>) => ({ ...blankLead({ name: 'A', email: 'a@example.com' }, 'Business Check', t('2027-01-05')), ...more }) as Lead;
  const all = () => true, line = (leads: Lead[], tool: Tool, inside: (d: string) => boolean = all) => toolsIn(leads, inside).find((x) => x.tool === tool)!;
  test('counts each step once, and only what came after the tool', () => {
    const done = person({ tools: { assessment: { startedAt: t('2027-01-05'), finishedAt: t('2027-01-05') } }, answeredAt: t('2027-01-06'), source: { first: 'x', latest: 'x', place: 'tiktok' }, history: [{ at: t('2027-01-07'), kind: 'call', text: 'Booked a Growth Call for Friday' }, { at: t('2027-01-08'), kind: 'call', text: 'Booked a Growth Call for Monday' }], deal: { past: [], payments: [], wonAt: t('2027-01-20') } as any });
    const before = person({ tools: { assessment: { startedAt: t('2027-01-10') } }, answeredAt: t('2027-01-02'), history: [{ at: t('2027-01-03'), kind: 'call', text: 'Booked a Growth Call for Friday' }], deal: { past: [], payments: [], wonAt: t('2027-01-04') } as any });
    const { opened, finished, answered, calls, won, from } = line([done, before], 'assessment'); assert.deepEqual([opened, finished, answered, calls, won, from], [2, 1, 1, 1, 1, 'TikTok']);
    assert.equal(line([done, before], 'assessment', (d) => d >= '2027-01-09').opened, 1); assert.equal(line([done], 'offer').opened, 0); assert.equal(toolsIn([], all).length, 9); assert.equal(toolsIn([done, before], all)[0].tool, 'assessment', 'the one that sells comes first');
  });
  test('every tool’s result has a button to the prices', () => {
    for (const tool of ['offer', 'assessment', 'calculator', 'checklist', 'prompts', 'diagnostic', 'website-check']) assert.match(readFileSync(new URL(`../../tools/free-tools/src/${tool}/app.ts`, import.meta.url), 'utf8'), /invitation\(\{/, tool);
    assert.match(readFileSync(new URL('../../tools/free-tools/src/ui.ts', import.meta.url), 'utf8'), /\/pricing#start-small[\s\S]*\/websites/); assert.match(readFileSync(new URL('../../src/app/pricing/page.tsx', import.meta.url), 'utf8'), /id="start-small"/);
  });
});
