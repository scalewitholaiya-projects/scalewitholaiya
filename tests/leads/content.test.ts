import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { GOES, KINDS, START_HERE, TOOL_WORDS, WEEKS } from '../../src/content/calendar.ts';
import { PAGES } from '../../src/content/business.ts';
import { INSTEAD, MAIN, OTHER, ON_HOLD, PUBLIC, isOnHold, isPublic, openTool, WHERE_NOW, type ToolId } from '../../src/content/tool-state.ts';
import { businessStep, numbersOf, recordsOf, type Docs } from '../../src/lib/leads/business.ts';
import { mayGoOut, peopleIn, toTakeDown, toolOfWeek, weekToShow } from '../../src/lib/leads/content-plan.ts';
import { add, weekdayOf } from '../../src/lib/leads/days.ts';
import type { Lead } from '../../src/lib/leads/types.ts';

const at = (d: string, h = 10) => Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00Z`), NOW = at('2027-01-13');
const press = (docs: Docs, action: string, body: Record<string, unknown> = {}, now = NOW) => { const { doc, change } = businessStep(action, body, now), copy = structuredClone(docs[doc] ?? {}); change(copy); docs[doc] = copy; return recordsOf(docs).content; };
const find = (docs: Docs, id: string) => recordsOf(docs).content.weeks.flatMap((w) => w.posts).find((p) => p.id === id);
const FIRST = '2027-01-04_1', STREET = '2027-01-11_2';

describe('the thirteen weeks', () => {
  test('thirteen Mondays in a row, and every tool has a week', () => {
    assert.equal(WEEKS.length, 13); WEEKS.forEach((w, i) => { assert.equal(weekdayOf(w.monday), 1); if (i) assert.equal(w.monday, add(WEEKS[i - 1].monday, 7)); assert.ok(w.tool || w.about); });
    const tools = WEEKS.flatMap((w) => w.tool ?? []); assert.equal(new Set(tools).size, 7); assert.equal(tools.length, 7); assert.deepEqual(new Set(Object.keys(TOOL_WORDS)), new Set([...tools, MAIN, OTHER])); for (const t of tools) assert.ok(!isOnHold(openTool(t)) && PAGES.some(([p]) => p === openTool(t)));
  });
  test('it adds up to the plan: videos, lessons, interviews, pictures and newsletters', () => {
    const n = (...kinds: string[]) => WEEKS.flatMap((w) => w.posts).filter((p) => kinds.includes(p.kind)).length;
    assert.equal(n('short', 'street'), 27); assert.equal(n('street'), 8); assert.equal(n('lesson'), 5); assert.equal(n('trailer'), 1); assert.equal(n('newsletter'), 13); assert.equal(n('picture'), 14);
    for (const w of WEEKS) { assert.ok(w.min <= 345); for (const p of w.posts) { assert.ok(p.day >= 0 && p.day < 7 && p.kind in KINDS && p.kind in GOES); if (!w.tool && p.words) assert.equal(p.words, 'video'); } }
  });
  test('the words are plain, honest and point to one tool', () => {
    for (const [id, t] of Object.entries(TOOL_WORDS)) { const leads = TOOL_WORDS[openTool(id as ToolId)].name; assert.ok(t.post.includes(leads) || leads === 'Ready-Made Prompts'); if (INSTEAD[id as ToolId]) assert.ok(![t.post, t.video, t.status, t.script].join(' ').includes(t.name), id); assert.match(t.script, /scalewitholaiya\.com/); assert.equal(t.gives.length, 3); }
    for (const f of ['src/content/calendar.ts', 'src/lib/leads/content-plan.ts', 'src/components/business/ContentDesk.tsx']) { const words = readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'); assert.doesNotMatch(words, /[—–]/, f); assert.doesNotMatch(words, /guaranteed results|free audit/i, f); }
    assert.match(START_HERE, /first call is free/);
  });
});

describe('the tool of the week', () => {
  test('it changes at midnight in Lagos, and stops outside the plan', () => {
    assert.equal(toolOfWeek({}, at('2026-12-30')), undefined); assert.equal(toolOfWeek({}, Date.parse('2027-01-03T22:59:00Z')), undefined); assert.equal(toolOfWeek({}, Date.parse('2027-01-03T23:00:00Z')), 'lost-customer-check');
    assert.equal(toolOfWeek({}, at('2027-01-10')), 'lost-customer-check'); assert.equal(toolOfWeek({}, at('2027-01-18')), openTool(WEEKS[2].tool!)); assert.equal(toolOfWeek({}, at('2027-03-02')), undefined); assert.equal(toolOfWeek({}, at('2027-05-01')), undefined);
  });
  test('he chooses it only for a week the plan leaves open', () => {
    const d: Docs = {}, w = press(d, 'weekTool', { week: '2027-03-01', tool: MAIN }).weeks.find((x) => x.monday === '2027-03-01')!;
    assert.equal(w.tool, MAIN); assert.equal(w.chosen, true); assert.equal(toolOfWeek(d, at('2027-03-02')), MAIN); assert.equal(w.posts.find((p) => p.kind === 'short')!.words, TOOL_WORDS[MAIN].video);
    press(d, 'weekTool', { week: '2027-03-01', tool: '' }); assert.equal(toolOfWeek(d, at('2027-03-02')), undefined);
    assert.throws(() => press(d, 'weekTool', { week: '2027-01-04', tool: 'offer' }), /already/); assert.throws(() => press(d, 'weekTool', { week: '2027-03-01', tool: 'constructor' }), /list/); for (const tool of [...ON_HOLD, 'assessment', 'calculator']) assert.throws(() => press(d, 'weekTool', { week: '2027-03-01', tool }), /list/); assert.throws(() => press(d, 'weekTool', { week: '2027-03-02', tool: 'offer' }), /week/);
  });
  test('a broken record never breaks the free tools page', () => { assert.equal(toolOfWeek({ content: { tools: { '2027-03-01': 'nonsense' } } }, at('2027-03-02')), undefined); assert.equal(toolOfWeek({ content: {} }, at('2027-03-02')), undefined); });
});

describe('the posts', () => {
  test('stages, and the day it went out', () => {
    const d: Docs = {}; assert.equal(find(d, FIRST)!.stage, 'todo'); press(d, 'postStage', { id: FIRST, stage: 'made' }); assert.equal(find(d, FIRST)!.out, undefined);
    press(d, 'postStage', { id: FIRST, stage: 'posted' }); assert.equal(find(d, FIRST)!.out, '2027-01-13'); press(d, 'postStage', { id: FIRST, stage: 'todo' }); assert.equal(find(d, FIRST)!.out, undefined);
    assert.throws(() => press(d, 'postStage', { id: FIRST, stage: 'gone' }), /list/); assert.throws(() => press(d, 'postStage', { id: 'nothing', stage: 'made' }), /list any more/); assert.throws(() => press(d, 'postStage', { id: '../x', stage: 'made' }), /again/); assert.throws(() => press(d, 'postStage', { id: FIRST, stage: 'posted', out: '2027-02-01' }), /not come/);
  });
  test('his words win, and an empty box brings the plan back', () => {
    const d: Docs = {}, plan = find(d, FIRST)!; press(d, 'postSave', { id: FIRST, title: 'Mine', words: 'One\n\nTwo', on: '2027-01-05' }); const mine = find(d, FIRST)!; assert.deepEqual([mine.title, mine.words, mine.on], ['Mine', 'One\n\nTwo', '2027-01-05']);
    press(d, 'postSave', { id: FIRST, words: '' }); assert.equal(find(d, FIRST)!.words, plan.words); assert.equal(find(d, FIRST)!.title, 'Mine'); press(d, 'postSave', { id: FIRST, title: ' ' }); assert.equal(find(d, FIRST)!.title, plan.title);
  });
  test('he adds and removes, and the plan’s own can come back', () => {
    const d: Docs = {}; let c = press(d, 'postAdd', { title: 'A visit to a school', kind: 'short', on: '2027-04-08' }); assert.equal(c.weeks.length, 14); const own = c.weeks.at(-1)!.posts[0]; assert.equal(own.mine, true); assert.equal(c.weeks.at(-1)!.monday, '2027-04-05');
    press(d, 'postStage', { id: own.id, stage: 'made' }); c = press(d, 'postDrop', { id: own.id }); assert.equal(c.weeks.length, 13); assert.equal(own.id in d.content.posts, false);
    c = press(d, 'postDrop', { id: FIRST }); assert.equal(find(d, FIRST), undefined); assert.equal(c.weeks[0].gone, true); c = press(d, 'postBack', { week: '2027-01-04' }); assert.ok(find(d, FIRST)); assert.equal(c.weeks[0].gone, false);
    assert.throws(() => press(d, 'postAdd', { title: '', kind: 'short', on: '2027-04-08' }), /about/); assert.throws(() => press(d, 'postAdd', { title: 'x', kind: 'nope', on: '2027-04-08' }), /kind/);
  });
  test('it opens on this week, or the first one ahead', () => { const c = recordsOf({}).content; assert.equal(weekToShow(c, at('2026-12-30')), '2027-01-04'); assert.equal(weekToShow(c, at('2027-01-13')), '2027-01-11'); assert.equal(weekToShow(c, at('2027-06-01')), '2027-03-29'); });
  test('people are counted by the day they used the tool', () => {
    const lead = (o: object) => ({ tools: { assessment: { startedAt: '2027-01-12T09:00:00Z', ...o } } }) as unknown as Lead;
    assert.deepEqual(peopleIn([lead({}), lead({ finishedAt: '2027-01-12T09:10:00Z' }), lead({ startedAt: '2027-01-09T09:00:00Z' }), { ...lead({}), imported: true } as Lead, { tools: {} } as Lead], 'assessment', '2027-01-11'), { started: 2, finished: 1 });
  });
});

describe('people who were filmed', () => {
  test('no interview goes out without its person', () => {
    const d: Docs = {}; assert.throws(() => press(d, 'postStage', { id: STREET, stage: 'posted' }), /whose/); assert.throws(() => press(d, 'filmedAdd', { name: 'Ada', on: '2027-01-12' }), /signed/); assert.throws(() => press(d, 'filmedAdd', { name: '', on: '2027-01-12', signed: true }), /name/); assert.throws(() => press(d, 'filmedAdd', { name: 'Ada', on: '2027-02-12', signed: true }), /not come/);
    const f = press(d, 'filmedAdd', { name: 'Ada', on: '2027-01-12', signed: true, shows: ['face', 'home'] }).filmed[0]; assert.deepEqual(f.shows, ['face']); assert.equal(mayGoOut([f]).length, 0);
    const seen = press(d, 'filmedSeen', { id: f.id }).filmed; assert.equal(mayGoOut(seen).length, 1); press(d, 'postStage', { id: STREET, stage: 'posted', who: f.id }); assert.equal(find(d, STREET)!.who, f.id);
  });
  test('a video comes down within a week, and his numbers page says so', () => {
    const d: Docs = {}, id = press(d, 'filmedAdd', { name: 'Ada', on: '2027-01-12', signed: true }).filmed[0].id, needs = (now: number) => numbersOf([], recordsOf(d), { now }).needs.filter((n) => n.text.includes('Ada'));
    assert.equal(needs(NOW).length, 0); assert.throws(() => press(d, 'filmedDown', { id }), /haven’t asked/); const c = press(d, 'filmedAsk', { id }); assert.equal(toTakeDown(c.filmed)[0].by, '2027-01-20'); assert.equal(mayGoOut(c.filmed).length, 0);
    assert.match(needs(NOW)[0].text, /asked you to take/); assert.match(needs(at('2027-01-22'))[0].text, /today/); assert.ok(needs(NOW)[0].go.endsWith('content?tab=interviews')); press(d, 'filmedDown', { id }); assert.equal(needs(at('2027-01-22')).length, 0);
  });
});

test('the short addresses lead to the right tools', () => { const c = readFileSync(new URL('../../next.config.ts', import.meta.url), 'utf8'); assert.match(c, /'\/plan', destination: '\/shop'/); assert.match(c, /'\/check', destination: '\/start'/); assert.equal(MAIN, 'lost-patient-check'); });

describe('free tools on hold', () => {
  test('four are public, one needs its link, and four wait, the calculator among them', () => { assert.deepEqual([[...PUBLIC].sort(), [...ON_HOLD].sort(), isPublic('assessment'), WHERE_NOW('calculator'), ...(['offer', 'checklist', 'diagnostic'] as const).map(WHERE_NOW)], [['lost-customer-check', 'lost-patient-check', 'prompts', 'website-check'], ['calculator', 'checklist', 'diagnostic', 'offer'], false, '/start', '/shop', '/shop', '/shop']); });
  test('nothing people read sends them to a tool that waits', () => {
    const files = ['src/components/AiNews.tsx', 'src/components/Footer.tsx', 'src/content/ai-in-business.ts', 'src/content/series.ts', 'src/content/lead-emails.ts', 'src/content/business.ts', 'src/app/sitemap.ts', ...['assessment', 'prompts', 'website-check'].map((t) => `tools/free-tools/src/${t}/app.ts`)];
    const map = readFileSync(new URL('../../src/app/sitemap.ts', import.meta.url), 'utf8'); for (const t of [...ON_HOLD, 'assessment', 'calculator']) assert.ok(!map.includes(`'${t}'`), t);
    for (const f of files) assert.doesNotMatch(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'), /(href(=|: ?)["']|\/\/www\.scalewitholaiya\.com|LINKS\.|\[')\/?(offer|checklist|diagnostic|calculator)\b/, f);
  });
});

test('his choice of tool is kept for five minutes, because reading it fresh stops the free tools page from refreshing', () => { assert.match(readFileSync(new URL('../../src/lib/this-week.ts', import.meta.url), 'utf8'), /unstable_cache\(.*revalidate: 300/); });
