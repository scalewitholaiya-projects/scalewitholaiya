import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canPrint } from '../src/pdf.ts';
import { CARDS, CATEGORIES, COPY, FORMATS, QUESTIONS, SAFETY, sampleEntry } from '../src/prompts/data.v1.ts';
import { addToPack, bestMatches, buildPack, emptyEntry, exampleText, fill, keywords, openSpaces, scoreCard, search, spaces, withSafety, wordsOf } from '../src/prompts/model.ts';
import type { Entry } from '../src/prompts/model.ts';
import { buildPdf } from '../src/prompts/pdf.ts';
import { buildReport, reportText, resultEmail } from '../src/prompts/report.ts';

const AT = '2026-01-05T09:30:00+00:00';
const entry = (more: Partial<Entry>): Entry => ({ ...emptyEntry(), ...more });
const none = new Set<string>();
const found = (query: string, category = '') => search({ query, category, onlySaved: false }, none).map((c) => c.id);
const pdfText = (r: ReturnType<typeof buildPack>) => Buffer.from(buildPdf(r, '2026-01-05')).toString('latin1');

test('all 24 pairs are here, in the brief’s order, categories and formats', () => {
  assert.deepEqual(CARDS.map((c) => c.n), Array.from({ length: 24 }, (_, i) => i + 1));
  assert.deepEqual(CARDS.map((c) => CATEGORIES.find((x) => x.id === c.category)!.also), ['Marketing', 'Content', 'Sales', 'Sales', 'Sales', 'Support', 'Support', 'Operations', 'Operations', 'Reporting', 'Strategy', 'Planning', 'Marketing', 'Marketing', 'Content', 'Content', 'Lead generation', 'Lead generation', 'Sales', 'Sales', 'Support', 'Operations', 'Reporting', 'Planning']);
  assert.deepEqual(FORMATS.flatMap((f) => f.ids as readonly number[]).sort((a, b) => a - b), Array.from({ length: 24 }, (_, i) => i + 1));
});

test('every space has one made-up example, and examples leave nothing empty', () => {
  for (const c of CARDS) {
    assert.equal(c.examples.length, spaces(c).length, c.id);
    assert.ok(c.examples.every((x) => x.trim()) && spaces(c).every((s) => s.label), c.id);
    assert.doesNotMatch(exampleText(c, 'prompt') + exampleText(c, 'template'), /[[\]]/, c.id);
  }
});

test('brief test: Sales, no keywords, Message gives P03, P05 and P19 on 6 points', () => {
  const m = bestMatches({ category: 'sales', words: '', format: 'message' });
  assert.deepEqual(m.map((x) => [x.card.id, x.points]), [['P03', 6], ['P05', 6], ['P19', 6]]);
  assert.deepEqual(m[0].reasons, ['It’s about sales', 'It’s a message']);
});

test('points: whole words only, each once, 6 at most, and nothing for skipped answers', () => {
  const p03 = CARDS[2];
  const points = (words: string) => scoreCard(p03, { category: '', words, format: '' }).points;
  assert.equal(points('PRICE, price! price'), 2);
  assert.equal(points('pric'), 0);
  assert.equal(points('price reply question included'), 6);
  assert.equal(points('the to a'), 0);
  assert.deepEqual(keywords('The price-reply for my café'), ['price', 'reply', 'café']);
  for (const skipped of [{ category: '', words: '', format: '' }, { category: 'unsure', words: 'zebra', format: 'any' }]) assert.deepEqual(bestMatches(skipped), []);
});

test('search: brief’s “weekly figures”, any order, any case, our labels and the brief’s', () => {
  assert.deepEqual(found('weekly figures'), ['P23']);
  assert.deepEqual(found('  FIGURES   weekly '), ['P23']);
  assert.deepEqual(found('zebra'), []);
  assert.deepEqual(found("what's included", 'sales'), ['P03', 'P20']);
  assert.deepEqual(found('lead generation'), ['P17', 'P18']);
  assert.equal(found('').length, 24);
  for (const hint of ['reply', 'task', 'sales']) assert.ok(found(hint).length >= 2, `the hint “${hint}” finds something`);
  assert.deepEqual(search({ query: '', category: '', onlySaved: true }, new Set(['P09'])).map((c) => c.id), ['P09']);
});

test('a name used twice is one space; blanks are separate', () => {
  const p18 = CARDS[17];
  assert.equal(spaces(p18).filter((s) => s.key === 'something useful to share').length, 1);
  const e = entry({ values: { P18: { 'something useful to share': 'our guide' }, P04: { 'blank-2': 'Friday' } } });
  assert.match(wordsOf(e, 'P18', 'prompt'), /“our guide”/);
  assert.match(wordsOf(e, 'P18', 'template'), /share our guide\./);
  assert.match(wordsOf(e, 'P04', 'template'), /^Goal \[ \] · when they need it Friday · what shows this \[ \]/);
  assert.deepEqual(openSpaces(e, 'P04', 'template'), ['Goal', 'What shows this', 'Still to ask', 'Next step']);
});

test('typed text stays text: brackets, markup and odd names cannot break the filling', () => {
  const e = entry({ values: { P03: { 'your approved prices': '[their question] <b>x</b> $&', 'their question': '  ' } } });
  assert.match(wordsOf(e, 'P03', 'prompt'), /“\[their question\] <b>x<\/b> \$&” and \[their question\], write/);
  assert.deepEqual(fill(CARDS[2], 'prompt', Object.create({ 'their question': 'inherited' })).filter((p) => p.kind === 'filled'), []);
});

test('safety words go in front once, even after editing', () => {
  const once = (t: string) => t.split(SAFETY).length === 2 && t.startsWith(SAFETY);
  assert.ok(once(withSafety('Hello')));
  assert.ok(once(withSafety(withSafety('Hello'))));
  const r = buildPack(entry({ picked: CARDS.slice(0, 5).map((c) => c.id), edits: { P01: { prompt: `${SAFETY} Mine` } } }), AT);
  assert.ok(r.items.every((i) => once(i.prompt)));
});

test('pack: one to five, no doubles, and edited words win', () => {
  const e = emptyEntry();
  assert.throws(() => buildPack(e, AT));
  assert.deepEqual(['P01', 'P01', 'P02', 'P03', 'P04', 'P05', 'P06'].map((id) => addToPack(e, id)), ['added', 'already', 'added', 'added', 'added', 'added', 'full']);
  assert.equal(e.picked.length, 5);
  assert.throws(() => buildPack(entry({ picked: ['P01', 'P01'] }), AT));
  assert.throws(() => buildPack(entry({ picked: ['P99'] }), AT));
  const edited = entry({ picked: ['P05'], edits: { P05: { template: 'My own words about [one part of the price] and [ ]' } } });
  assert.deepEqual(openSpaces(edited, 'P05', 'template'), ['One part of the price', 'An empty space']);
  const r = buildPack(edited, AT);
  assert.match(r.items[0].template, /^My own words/);
  edited.picked.push('P06');
  assert.equal(r.items.length, 1, 'a finished pack does not change by itself');
});

test('next steps follow how often, and caution shows unless they said no', () => {
  const pack = (more: Partial<Entry>) => buildPack(entry({ picked: ['P03'], ...more }), AT);
  assert.deepEqual(pack({ often: 'weekly' }).actions, ['fill', 'try', 'system']);
  assert.deepEqual(pack({ often: 'daily' }).actions, ['fill', 'try', 'system']);
  assert.deepEqual(pack({ often: 'once' }).actions, ['fill', 'try', 'keep']);
  assert.deepEqual(pack({ often: '' }).actions, ['fill', 'try', 'count']);
  for (const risky of ['', 'yes', 'unsure']) assert.ok(reportText(pack({ risky })).includes(COPY.caution));
  assert.ok(!reportText(pack({ risky: 'no' })).includes(COPY.caution));
  assert.equal(buildReport(pack({ often: 'once' })).plan.length, 0);
  assert.match(buildReport(pack({ often: 'weekly' }), '2026-01-05').reuse, /5 Jan 2026, 12 Jan 2026, 19 Jan 2026 and 26 Jan 2026/);
  assert.doesNotMatch(buildReport(pack({ often: 'weekly' }), 'bad').reuse, /:|undefined/);
});

test('worked example: the brief’s price and reply, labelled as made up', () => {
  const r = buildPack(sampleEntry(), AT, true);
  assert.deepEqual([r.open, r.actions], [0, ['try', 'system']]);
  assert.equal(r.items[0].template, 'The starter package costs US$120 and includes a consultation and written summary. Does that fit what you need?');
  const text = reportText(r, '2026-01-05');
  assert.match(text, /made-up example[\s\S]*Would you like the scope before you decide\?/);
  assert.doesNotMatch(text, /[[\]]/);
});

test('plain words for visitors, no promises, and a personal email', () => {
  const jargon = /\b(automat(e|ion)|workflow|acquisition|hypothesis|denominator|conversion|qualify|rollback|baseline|anonymised|redacted|consequential|escalate|guaranteed)\b/i;
  assert.doesNotMatch(JSON.stringify([CARDS, COPY, QUESTIONS, CATEGORIES.map((c) => c.label)]), jargon);
  const r = buildPack(entry({ picked: ['P01', 'P23'] }), AT);
  assert.doesNotMatch(reportText(r), jargon);
  assert.match(resultEmail(r, 'Amina').lines.join(' '), /Hi Amina,.*Interview someone about a task they repeat; Check your weekly/);
});

test('saved PDF: all five cards, naira prices and marked letters, and long links fit', () => {
  const values = { P03: { 'the price': '₦45,000', 'What you sell': 'Ọlaíyá’s ẹ̀kọ́', 'your approved prices': `first line\nsecond line ${'w'.repeat(1500)}` } };
  const text = pdfText(buildPack(entry({ picked: ['P01', 'P02', 'P03', 'P04', 'P05'], values, often: 'daily' }), AT));
  assert.match(text, /NGN 45,000/);
  assert.match(text, /eko/);
  for (const id of ['P01', 'P02', 'P03', 'P04', 'P05']) assert.ok(text.includes(id));
  assert.doesNotMatch(text, /w{130}/, 'one line never holds more than the page');
  assert.doesNotMatch(text, /NaN|undefined/);
  assert.ok(canPrint('₦45,000 – ọjà? €5 “yes”\nok'));
  assert.ok(!canPrint('شكرا') && !canPrint('👍?'));
});

test('every pack prints whole sentences, with no broken values', () => {
  for (let i = 0; i < 400; i++) {
    const picked = Array.from({ length: 1 + (i % 5) }, (_, k) => CARDS[(i + k * 5) % 24].id);
    const often = ['', 'once', 'weekly', 'daily', 'unsure'][i % 5];
    const r = buildPack(entry({ picked, often, risky: ['', 'no', 'yes'][i % 3], category: CATEGORIES[i % 9].id, words: ['', 'price reply', '<script>'][i % 3], task: i % 2 ? '<b>Task</b>' : '', format: ['', 'plan', 'any'][i % 3] }), AT);
    assert.doesNotMatch(reportText(r, i % 2 ? '2026-01-05' : ''), /NaN|Infinity|undefined|null|\[object|\.\./);
  }
});
