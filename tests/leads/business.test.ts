// Module 8: the full copy, hours, costs, the numbers page and the links. Every person, amount and record here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { GUESS, LINKED, PAGES, PLACES } from '../../src/content/business.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { about, businessStep, costOn, jobsOf, mondayOf, nextMonth, numbersOf, placeOf, recordsOf, renews, roomOf, unearned, type Cost, type Docs } from '../../src/lib/leads/business.ts';
import { BadCopy, LISTS, copyWriter, readCopy, textOf, type About } from '../../src/lib/leads/copy.ts';
import { copyPart } from '../../src/lib/leads/copy-server.ts';
import { readCalendly, readForm } from '../../src/lib/leads/forms.ts';
import { incomeOf } from '../../src/lib/leads/income.ts';
import { countTap, isRobot, leadsTo } from '../../src/lib/leads/links.ts';
import { practiceBusiness } from '../../src/lib/leads/practice-business.ts';
import { PRACTICE_BILLING, takeFrom } from '../../src/lib/leads/practice-invoices.ts';
import { answered, callBooked, toolStarted } from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { allLeads, changeLead, findByEmail, getLead, saveBilling, saveSettings, toValue } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { saveBrand } from '../../src/lib/brand/run.ts';
import { readBrand } from '../../src/lib/brand/read.ts';
import { carry } from '../../src/lib/found.ts';
import { putAllBack } from '../../tools/copy/put-back.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => { world.close(); });
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY);
beforeEach(async () => { world.clear(); world.state.hidden = 0; world.state.clash = 0; world.state.rate = { rate: 1400, date: today }; await saveSettings({ sales: true }); });
const docsNow = async () => (await act('numbers', {}) as { docs: Docs }).docs;
const blank = (name: string, business: string, days: number) => { const t = new Date(Date.now() - days * DAY).toISOString(); return { id: name.toLowerCase().replace(/\W+/g, '-'), name, email: 'x@example.com', business: { name: business }, pathway: 'dental', answers: {}, tools: {}, source: { first: 'Referral', latest: 'Referral' }, may: {}, stage: 'ready', stageAt: t, readiness: {}, checks: {}, sent: {}, followUps: 0, lastActivityAt: t, createdAt: t, updatedAt: t, stopKey: '', history: [] } as unknown as Lead; };

// ---------- the full copy ----------

type Page = { records: { in: string; id: string; fields: Record<string, unknown> }[]; next: string; size: number };
async function makeCopy(): Promise<string> {
  const start = await copyPart({ step: 'start' }) as { project: string; made: string; lists: { name: string; count: number }[] }, pieces: string[] = [];
  const w = copyWriter({ what: 'scale-with-olaiya-copy', version: 1, made: start.made, project: start.project } as About, (t) => { pieces.push(t); });
  for (const l of start.lists) { let page = '', size = 20; do { const p = await copyPart({ step: 'page', list: l.name, page, size }) as Page; await w.add(p.records); page = p.next; size = p.size; } while (page); }
  w.end();
  return pieces.join('');
}
async function* inBits(text: string, n = 997) { for (let i = 0; i < text.length; i += n) yield text.slice(i, i + n); }
const whole = () => new Map([...world.docs].map(([k, v]) => [k, JSON.stringify(v.fields)]));

describe('the full copy', () => {
  const fill = () => {
    const put = (path: string, fields: Record<string, unknown>) => world.docs.set(path, { fields: fields as never, updateTime: 'x' });
    for (let i = 0; i < 47; i++) put(`/crmLeads/lead-${i}`, { name: toValue(`Made-up person ${i} “ọ́” \n line two`), stopKey: toValue(`secret-${i}`), deal: toValue({ price: 3214, parts: [0.5, null, true] }) });
    put('/crmFiles/scan_1', { data: { bytesValue: Buffer.from('a made-up scan').toString('base64') } });
    put('/crmSettings/billing', { usd: toValue({ number: '000111222333' }) });
    put('/smeGrantBootcampRegistrations/old one', { createdAt: { timestampValue: '2025-08-01T10:00:00.123456Z' }, where: { geoPointValue: { latitude: 6.5, longitude: 3.4 } }, to: { referenceValue: 'projects/made-up/databases/(default)/documents/x/y' }, empty: { arrayValue: {} } });
    put('/aNewListNobodyNamed/1', { a: toValue('kept too') });
  };
  test('holds every list, even one with no name in the code, and every value as it was', async () => {
    fill();
    const was = whole(), text = await makeCopy(), seen = new Map<string, string>();
    const read = await readCopy(inBits(text), (r) => { seen.set(`/${r.in}/${r.id}`, JSON.stringify(r.fields)); });
    assert.deepEqual([...seen].sort(), [...was].sort()); assert.equal(read.records, was.size); assert.equal(read.end.counts.crmLeads, 47); assert.equal(read.end.counts.aNewListNobodyNamed, 1);
    assert.equal(JSON.parse(text).records.length, was.size); // Any program that reads JSON can open it.
  });
  test('puts everything back into an empty database, exactly as it was', async () => {
    fill(); const was = whole(), text = await makeCopy();
    world.docs.clear();
    const look = await putAllBack(() => inBits(text), false); assert.equal(world.docs.size, 0); assert.equal(look.counts.crmLeads, 47);
    const done = await putAllBack(() => inBits(text), true); assert.deepEqual([...whole()].sort(), [...was].sort()); assert.equal(done.kept.length, 0);
  });
  test('never replaces a record that is there', async () => {
    fill(); const text = await makeCopy(); world.docs.get('/crmLeads/lead-3')!.fields = { name: toValue('Newer') } as never; world.docs.delete('/crmLeads/lead-4');
    const done = await putAllBack(() => inBits(text), true); assert.deepEqual(done.back, { crmLeads: 1 }); assert.equal((world.docs.get('/crmLeads/lead-3')!.fields as any).name.stringValue, 'Newer'); assert.ok(world.docs.has('/crmLeads/lead-4'));
  });
  test('a file with one letter changed, a line taken out, or a missing end is refused, and nothing goes back', async () => {
    fill(); const text = await makeCopy(), lines = text.split('\n');
    for (const [bad, why] of [[text.replace('person 5 ', 'person 6 '), /changed after/], [lines.filter((_, i) => i !== 4).join('\n'), /changed after/], [lines.slice(0, 20).join('\n'), /not complete/], [text.slice(0, 900), /damaged/], ['{"hello":1}', /isn’t a full copy/], ['', /isn’t a full copy/]] as [string, RegExp][]) {
      await assert.rejects(readCopy(inBits(bad)), (e) => e instanceof BadCopy && why.test(e.message), String(why));
      world.docs.clear(); await assert.rejects(putAllBack(() => inBits(bad), true)); assert.equal(world.docs.size, 0);
    }
  });
  test('large scans come in small pieces, and small records in larger ones', async () => {
    const big = 'x'.repeat(900_000); for (let i = 0; i < 9; i++) world.docs.set(`/crmFiles/f${i}`, { fields: { data: { bytesValue: big } } as never, updateTime: 'x' });
    const first = await copyPart({ step: 'page', list: 'crmFiles', page: '', size: 20 }) as Page; assert.ok(JSON.stringify(first).length < 4_000_000); assert.ok(first.records.length < 9 && first.next);
    for (let i = 0; i < 60; i++) world.docs.set(`/events/e${i}`, { fields: { t: toValue('x') } as never, updateTime: 'x' });
    assert.equal((await copyPart({ step: 'page', list: 'events', page: '', size: 20 }) as Page).size, 40);
  });
  test('refuses anything else it is asked', async () => { for (const b of [{}, { step: 'page' }, { step: 'page', list: '', page: '' }, { step: 'drop', list: 'crmLeads', page: '' }]) await assert.rejects(copyPart(b), /isn’t part of a copy/); });
  test('reads a file that someone chose', async () => { fill(); const text = await makeCopy(); assert.equal((await readCopy(textOf(new Blob([text])))).records, world.docs.size); });
  test('every list the code writes has words on the page', () => { for (const l of ['crmLeads', 'crmPapers', 'crmFiles', 'crmSettings', 'crmBusiness', 'toolLeads', 'newsletterSubscriptions']) assert.ok(LISTS[l]); });
});

// ---------- hours and costs ----------

describe('hours', () => {
  test('are kept by month, for a client or for his own work', async () => {
    await act('hourAdd', { card: 'c1', sale: 2, min: 90, on: today, what: '  Set up   the list ' }); await act('hourAdd', { work: 'content', min: 30, on: today });
    const { hours } = recordsOf(await docsNow()); assert.deepEqual(hours.map((h) => [h.card, h.sale, h.work, h.min, h.what]), [['c1', 2, undefined, 90, 'Set up the list'], [undefined, undefined, 'content', 30, undefined]]);
    await act('hourDrop', { id: hours[0].id, on: today }); assert.equal(recordsOf(await docsNow()).hours.length, 1);
  });
  test('refuse a day that hasn’t come, nothing chosen, and strange lengths', async () => {
    for (const [b, why] of [[{ work: 'content', min: 30, on: inDays(2) }, /has not come/], [{ min: 30, on: today }, /what the time was for/], [{ work: 'toString', min: 30, on: today }, /what the time was for/], [{ work: 'content', min: 2, on: today }, /at least 5/], [{ work: 'content', min: 1000, on: today }, /16 hours/], [{ work: 'content', min: 'x', on: today }, /check how long/], [{ work: 'content', min: 30, on: '2026-02-31' }, /choose the day/]] as [object, RegExp][]) await assert.rejects(act('hourAdd', b as never), why);
  });
  test('two at the same moment are both kept', async () => {
    await Promise.all(Array.from({ length: 5 }, (_, i) => act('hourAdd', { work: 'winning', min: 15 + i, on: today }))); assert.equal(recordsOf(await docsNow()).hours.length, 5);
  });
});

describe('costs', () => {
  const c = (o: Partial<Cost>): Cost => ({ id: 'x', what: 'Tool', amount: 10, cur: 'USD', kind: 'tools', every: 'month', from: '2027-01-31', ...o });
  test('fall on the right day, and stop when he stops them', () => {
    assert.equal(costOn(c({}), '2027-02'), '2027-02-28'); assert.equal(costOn(c({}), '2026-12'), undefined); assert.equal(costOn(c({ every: 'year' }), '2028-01'), '2028-01-31'); assert.equal(costOn(c({ every: 'year' }), '2027-02'), undefined);
    assert.equal(costOn(c({ every: 'once' }), '2027-01'), '2027-01-31'); assert.equal(costOn(c({ every: 'once' }), '2027-02'), undefined); assert.equal(costOn(c({ until: '2027-03-15' }), '2027-03'), undefined); assert.equal(costOn(c({ until: '2027-03-31' }), '2027-03'), '2027-03-31');
    assert.equal(renews(c({}), '2027-02-10'), '2027-02-28'); assert.equal(renews(c({ every: 'year', from: '2026-03-01' }), '2027-02-10'), '2027-03-01'); assert.equal(renews(c({ from: '2027-05-04' }), '2027-02-10'), '2027-05-04'); assert.equal(renews(c({ until: '2027-02-11' }), '2027-02-10'), undefined); assert.equal(renews(c({ every: 'once' }), '2027-01-01'), undefined);
  });
  test('are checked before they are kept', async () => {
    const good = { what: 'Editing app', amount: '1,299.50', cur: 'NGN', kind: 'tools', every: 'month', from: today };
    await act('costAdd', good); const { costs } = recordsOf(await docsNow()); assert.equal(costs[0].amount, 1300);
    for (const [b, why] of [[{ what: '' }, /what it was for/], [{ amount: 0 }, /how much/], [{ amount: -4 }, /check the amount/], [{ kind: 'vat' }, /from the lists/], [{ cur: 'GBP' }, /from the lists/], [{ from: 'soon' }, /choose the day/], [{ every: 'once', from: inDays(3) }, /has not come/], [{ kind: 'back', every: 'month' }, /one time/]] as [object, RegExp][]) await assert.rejects(act('costAdd', { ...good, ...b }), why);
    await assert.rejects(act('costStop', { id: costs[0].id, until: inDays(-9) }), /before it began/); await act('costStop', { id: costs[0].id, until: today }); assert.equal(recordsOf(await docsNow()).costs[0].until, today);
    await act('costGo', { id: costs[0].id }); assert.equal(recordsOf(await docsNow()).costs[0].until, undefined); await act('costDrop', { id: costs[0].id }); assert.equal(recordsOf(await docsNow()).costs.length, 0);
  });
});

// ---------- the numbers ----------

describe('the numbers page', () => {
  // One fixed Friday, so the tests say the same on any day of the month.
  const NOW = Date.parse('2027-03-19T09:00:00Z'), today = '2027-03-19', made = () => practiceBusiness(blank, PRACTICE_BILLING(), takeFrom({}), NOW);
  test('money is the same as on the Income page, less costs, and the two currencies stay apart', () => {
    const { leads, docs } = made(), r = recordsOf(docs), n = numbersOf(leads, r, { now: NOW }), usd = incomeOf(leads, 'USD', NOW).months.at(-1)!, ngn = incomeOf(leads, 'NGN', NOW).months.at(-1)!;
    assert.equal(n.received.usd, Math.round((usd.care + usd.other) * 100) / 100); assert.equal(n.received.ngn, ngn.care + ngn.other); assert.equal(n.kept.usd, Math.round((n.received.usd - n.spent.usd) * 100) / 100); assert.equal(n.kept.ngn, n.received.ngn - n.spent.ngn);
    assert.equal(n.keptAbout, undefined); assert.equal(n.lifetime.each, undefined); // No rate, so nothing is added together.
    assert.equal(numbersOf(leads, r, { now: NOW, rate: 1400 }).keptAbout, Math.round((n.kept.usd + n.kept.ngn / 1400) * 100) / 100); assert.equal(about({ usd: 5, ngn: 0 }), 5);
  });
  test('money he gave back comes off what he received, and isn’t a cost', () => {
    const { leads, docs } = made(), n = numbersOf(leads, recordsOf(docs), { now: NOW }), { doc, change } = businessStep('costAdd', { what: 'Refund', amount: 100, cur: 'USD', kind: 'back', every: 'once', from: today }, NOW);
    change(docs[doc]); const m = numbersOf(leads, recordsOf(docs), { now: NOW }); assert.equal(m.received.usd, Math.round((n.received.usd - 100) * 100) / 100); assert.equal(m.spent.usd, n.spent.usd); assert.equal(m.received.back.usd, 100);
  });
  test('money for unfinished work is shown apart, by the refund rule', () => {
    const { leads, docs } = made(), r = recordsOf(docs), zara = leads.find((l) => l.id === 'zara-musa')!;
    // Stage 1 is a fifth of the price, and she has paid half.
    assert.equal(unearned([zara], r, 'NGN', NOW), 2_249_800 - 0.2 * 4_499_600); assert.equal(unearned([zara], r, 'USD', NOW), 0);
    zara.deal!.work!.dates.two = { done: today, told: today }; assert.equal(unearned([zara], r, 'NGN', NOW), 0);
    const grace = leads.find((l) => l.id === 'grace-obi')!; assert.equal(unearned([grace], r, 'USD', NOW), 1299.99); docs.jobs['grace-obi_1'] = { done: today }; assert.equal(unearned([grace], recordsOf(docs), 'USD', NOW), 0);
  });
  test('the first free start has room for what is promised', () => {
    const { leads, docs } = made(), room = roomOf(leads, recordsOf(docs), NOW); assert.equal(new Date(`${room.free}T12:00:00Z`).getUTCDay(), 1); assert.ok(room.free >= today);
    assert.equal(room.booked, room.jobs.reduce((n, j) => n + j.left, 0) + room.care * 4); const empty = roomOf([], recordsOf({}), NOW); assert.equal(empty.booked, 0); assert.ok(Date.parse(empty.free) - Date.parse(today) < 7 * DAY);
    const later = { ...recordsOf(docs), hours: [] }; assert.ok(roomOf(leads, later, NOW).free >= room.free);
  });
  test('his guess holds until three finished jobs have real hours', () => {
    const { leads, docs } = made(), of = (r = recordsOf(docs)) => jobsOf(leads, r, NOW).find((j) => j.key === 'ben-carter_1')!; assert.equal(of().guess, GUESS.audit);
    // A third finished audit, with 21 hours. The other two took 9 and 11.
    const third = structuredClone(leads.find((l) => l.id === 'sarah-cole')!); third.id = 'third'; leads.push(third); docs.jobs.third_1 = { done: today }; docs[`hours-${today.slice(0, 7)}`].list.push({ id: 'h', on: today, min: 21 * 60, card: 'third', sale: 1 });
    assert.equal(of().guess, Math.round((41 / 3) * 100) / 100); docs.jobs['ben-carter_1'] = { hours: 7 }; assert.equal(of().guess, 7);
  });
  test('says what needs him, with a way to do it', () => {
    const { leads, docs } = made(), needs = (d: Docs) => numbersOf(leads, recordsOf(d), { now: NOW, rate: 1400 }).needs.map((n) => n.text).join('\n');
    assert.match(needs(docs), /Dental practices: 1 invoice is late, \$499/); assert.match(needs(docs), /full copy is 9 days old/); assert.match(needs(docs), /Video editing app renews/); assert.doesNotMatch(needs(docs), /No hours are recorded/);
    assert.match(needs({}), /no full copy/); assert.match(needs({ ...docs, [`hours-${today.slice(0, 7)}`]: {}, [`hours-${nextMonth(today.slice(0, 7), -1)}`]: {} }), /No hours are recorded/);
    docs.copy = { at: new Date(NOW).toISOString(), records: 1 }; assert.doesNotMatch(needs(docs), /full copy/);
    docs.costs.list.push({ id: 'a', what: 'Website assistant', amount: 2, cur: 'USD', kind: 'ai', every: 'once', from: today }); assert.match(needs(docs), /Website assistant has cost \$8.40 this month, and its limit is \$10/);
  });
  test('an empty business gives an honest, empty page', () => {
    const n = numbersOf([], recordsOf({}), { now: NOW }); assert.deepEqual([n.received.usd, n.kept.ngn, n.leads.count, n.calls, n.won, n.lifetime.clients, n.places.length, n.offers.length], [0, 0, 0, 0, 0, 0, 0, 0]); assert.equal(n.needs.length, 1);
  });
  test('the page gets no stop key, and only one official rate', async () => {
    await act('add', { pathway: 'dental', name: 'Amina', email: 'amina@example.com', source: 'TikTok' }); const got = await act('numbers', {}) as any; assert.equal(got.leads[0].stopKey, undefined); assert.equal(got.rate.value, 1400);
    world.state.rate = null; await saveSettings({ rate: { value: 1300, date: inDays(-30) } }); assert.equal((await act('numbers', {}) as any).rate, undefined);
  });
});

// ---------- links ----------

describe('links for each place', () => {
  const O = 'https://www.scalewitholaiya.com';
  test('open only this website, or his own booking page', () => {
    assert.equal(leadsTo('tiktok', ['offer'], O).url, `${O}/offer?from=tiktok`); assert.equal(leadsTo('tiktok', [], O).url, `${O}/?from=tiktok`); assert.match(leadsTo('youtube', ['book'], O).url, /^https:\/\/calendly\.com\/scalewitholaiya\/growth-call\?utm_source=youtube$/);
    for (const to of [['..', 'x'], ['//evil.example'], ['https:', 'evil.example'], ['a b'], ['%2e%2e'], ['\\evil.example'], Array(9).fill('a')]) assert.equal(leadsTo('tiktok', to, O).url, `${O}/?from=tiktok`);
    assert.deepEqual(leadsTo('evil', ['offer'], O), { url: `${O}/offer` }); assert.equal(leadsTo('constructor', [], O).place, undefined);
    for (const [path] of PAGES) assert.ok(new URL(leadsTo('event', path ? [path] : [], O).url).pathname);
  });
  test('count people, by week, and not the robots that draw little pictures', async () => {
    const week = mondayOf(today); await Promise.all([countTap('tiktok'), countTap('tiktok'), countTap('print')]); assert.deepEqual(recordsOf(await docsNow()).taps, { [week]: { tiktok: 2, print: 1 } });
    for (const a of [null, 'WhatsApp/2.23', 'facebookexternalhit/1.1', 'TelegramBot (like TwitterBot)', 'Googlebot/2.1', 'curl/8']) assert.ok(isRobot(a), String(a));
    for (const a of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 musical_ly_38 BytedanceWebview', 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 Instagram 350.0', 'Mozilla/5.0 (iPhone) [LinkedInApp]/9']) assert.ok(!isRobot(a), a);
  });
  test('the place travels to the tools, the brand page and the booking page, and nowhere else', () => {
    const at = `${O}/?from=tiktok`; assert.equal(carry('/offer', at, 'tiktok'), `${O}/offer?from=tiktok`); assert.equal(carry('https://calendly.com/scalewitholaiya/growth-call', at, 'tiktok'), 'https://calendly.com/scalewitholaiya/growth-call?utm_source=tiktok');
    for (const no of ['/pricing', '/offers', '/offer?from=youtube', 'https://example.com/offer', 'https://calendly.com.evil.example/', 'mailto:info@scalewitholaiya.com', 'https://wa.me/2348100985574']) assert.equal(carry(no, at, 'tiktok'), undefined, no);
  });
  test('a new card keeps the place, and an older card isn’t changed by a later link', async () => {
    await toolStarted({ name: 'Ada', email: 'ada@example.com', tool: 'offer', tips: false, place: 'tiktok' }); await toolStarted({ name: 'Ada', email: 'ada@example.com', tool: 'prompts', tips: false, place: 'youtube' }); assert.equal((await findByEmail('ada@example.com'))!.source.place, 'tiktok');
    await toolStarted({ name: 'Old', email: 'old@example.com', tool: 'offer', tips: false }); await toolStarted({ name: 'Old', email: 'old@example.com', tool: 'prompts', tips: false, place: 'youtube' }); assert.equal(placeOf((await findByEmail('old@example.com'))!), undefined);
    const form = readForm({ kind: 'answers', name: 'Bo', email: 'bo@example.com', contact: 'talk', answers: {}, place: 'instagram' }); assert.ok(form?.kind === 'answers'); await answered(form.given); assert.equal((await findByEmail('bo@example.com'))!.source.place, 'instagram');
    const bad = readForm({ kind: 'answers', name: 'Bo', email: 'bo@example.com', contact: 'talk', answers: {}, place: '<script>' }); assert.ok(bad?.kind === 'answers' && !('place' in bad.given));
    await saveBrand(readBrand({ name: 'Cy', email: 'cy@example.com', answers: { brand: 'Cy Cakes', does: 'Cakes' }, place: 'print' })!); assert.equal((await findByEmail('cy@example.com'))!.source.place, 'print');
  });
  test('Calendly passes the place on', async () => {
    const news = readCalendly({ event: 'invitee.created', created_at: new Date().toISOString(), payload: { email: 'dee@example.com', name: 'Dee', scheduled_event: { uri: 'https://api.calendly.com/x/1', start_time: new Date(Date.now() + DAY).toISOString(), end_time: new Date(Date.now() + DAY + 1e6).toISOString() }, tracking: { utm_source: 'YouTube' } } });
    assert.ok(news?.kind === 'booked'); await callBooked(news.booking); assert.equal((await findByEmail('dee@example.com'))!.source.place, 'youtube');
  });
  test('he can set the place himself, and joining two cards keeps the earlier one', async () => {
    const a = await act('add', { pathway: 'dental', name: 'Eve', email: 'eve@example.com', source: 'Instagram' }) as Lead; assert.equal(placeOf(a), 'instagram'); await act('update', { id: a.id, change: { place: 'friend' } }); assert.equal(placeOf((await getLead(a.id))!), 'friend'); await act('update', { id: a.id, change: { place: 'nowhere' } }); assert.equal((await getLead(a.id))!.source.place, undefined);
    await toolStarted({ name: 'Eve', email: 'eve2@example.com', tool: 'offer', tips: false, place: 'print' }); const b = (await findByEmail('eve2@example.com'))!; await changeLead(b.id, (l) => { l.createdAt = inDays(-9) + 'T00:00:00.000Z'; }); await act('update', { id: a.id, change: { place: 'tiktok' } });
    assert.equal((await act('join', { id: a.id, other: b.id }) as Lead).source.place, 'print');
  });
  test('views are typed for a week that has begun', async () => {
    const week = mondayOf(today); await act('weekViews', { week, views: { tiktok: '12,400', youtube: 0, print: 5 } }); assert.deepEqual(recordsOf(await docsNow()).views, { [week]: { tiktok: 12400, youtube: 0 } });
    await assert.rejects(act('weekViews', { week: inDays(1), views: {} }), /choose a week/); await assert.rejects(act('weekViews', { week, views: { tiktok: 'many' } }), /number for TikTok/); assert.equal(LINKED.length, 11);
  });
});
