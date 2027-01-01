// Small jobs, a client's written yes, who sent whom, the year in review, income and the daily look at a page. Every person and page here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { SMALL, type Block } from '../../src/content/papers.ts';
import { HONEST, PLACES, storyMessage } from '../../src/content/results.ts';
import { HOUR } from '../../src/content/sales.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { careLooks, caresOf, pageProblem } from '../../src/lib/leads/care-plan.ts';
import { messagesFor, saleName } from '../../src/lib/leads/deal.ts';
import { aimOf, incomeOf } from '../../src/lib/leads/income.ts';
import { plusMonths } from '../../src/lib/leads/invoice.ts';
import { blocksOf, draw } from '../../src/lib/leads/papers.ts';
import { clientPaper, viewPaper } from '../../src/lib/leads/paperwork.ts';
import { practiceCare } from '../../src/lib/leads/practice-care.ts';
import { PRACTICE_BILLING, takeFrom } from '../../src/lib/leads/practice-invoices.ts';
import { practiceResults } from '../../src/lib/leads/practice-results.ts';
import { DOWN_DAYS, askWords, boxesOf, proofMissing, proofState, resultLooks, sentOf, storyBlocks, underName, unknownSender, yearBlocks, yearMissing, yearState, yearWords, yearsOf } from '../../src/lib/leads/results-plan.ts';
import { dailyRun } from '../../src/lib/leads/run.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { changeLead, getLead, getPaper, saveBilling, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, Proof } from '../../src/lib/leads/types.ts';
import { eyes, lookAt } from '../../src/lib/leads/watch.ts';
import { CouldNotOpen } from '../../src/lib/website-check/open.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
const real = { ...eyes };
before(async () => { world = await fakes(); });
after(() => { Object.assign(eyes, real); world.close(); });
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY), at = (d: string) => Date.parse(`${d}T09:00:00Z`), FROM = { ip: '102.0.0.1', agent: 'Made-up browser' };
const toClients = () => world.sent.filter((m) => !m.to.includes('info@scalewitholaiya.com')), toHim = () => world.sent.filter((m) => m.to.includes('info@scalewitholaiya.com'));
const wordsOf = (blocks: Block[]) => JSON.stringify(blocks);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  eyes.wait = 0; eyes.open = async () => ({ html: '<form></form>' });
  await saveSettings({ sales: true, sending: 'on', papers: true });
  await act('bank', { currency: 'NGN', bank: 'Made-up Bank', name: 'Scale with Olaiya Limited', number: '0123456789', again: '0123456789' });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true }); await saveBilling({ since: new Date(Date.now() - 900 * DAY).toISOString() });
  world.sent.length = 0;
});
async function person(name = 'Amina Bello', source = 'Event') {
  const { id } = await act('add', { pathway: 'dental', name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, source, contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Bright Rooms Cleaning'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead; said?: string }; return got.lead ?? got; };
  return { id, name, press, now: async () => (await getLead(id))! };
}
const blank = (name: string, business: string, days: number) => { const t = new Date(Date.now() - days * DAY).toISOString(); return { id: name.toLowerCase().replace(/\W+/g, '-'), name, email: 'x@example.com', business: { name: business }, pathway: 'dental', answers: {}, tools: {}, source: { first: 'Referral', latest: 'Referral' }, may: {}, stage: 'ready', stageAt: t, readiness: {}, checks: {}, sent: {}, followUps: 0, lastActivityAt: t, createdAt: t, updatedAt: t, stopKey: '', history: [] } as unknown as Lead; };

describe('a small job', () => {
  const plan = { job: 'Instagram as a second way to enquire', work: 'Messages reach the same lead list.', ready: inDays(16), done: 'A test message is on your list.', not: 'Adverts.', hours: '8' };
  const start = async (currency = 'USD') => { const c = await person(); await c.press('deal', { service: 'small', currency }); return c; };
  test('has no price until he types one, and any price is his to choose', async () => {
    const c = await start(); assert.equal((await c.now()).deal!.price, undefined);
    await assert.rejects(c.press('proposalSent', { holdsUntil: inDays(9) }), /service and the price/);
    await c.press('deal', { price: 8 * HOUR }); assert.equal((await c.now()).deal!.price, 480);
    await c.press('deal', { price: 60 }); assert.equal((await c.now()).deal!.leftOut, undefined);
  });
  test('says what is missing, one thing at a time', async () => {
    const c = await start(); await c.press('deal', { price: 480 });
    assert.deepEqual(draw(await c.now()).missing, ['a short name for the job', 'the work, in a sentence or two', 'the day it’s ready', 'what isn’t included', 'how you’ll both know it’s finished']);
  });
  test('goes from the quotation to a yes to its own invoice, under the name he gave it', async () => {
    const c = await start(); await c.press('deal', { price: 480 }); await c.press('paperPlan', { plan }); await c.press('paperSend');
    const ref = (await c.now()).deal!.papers![0], view = (await viewPaper(c.id, ref.key)).view as any, all = wordsOf(blocksOf((await getPaper(ref.id))!));
    for (const w of ['Instagram as a second way to enquire', '$480.00', 'A test message is on your list.', 'Not included:** Adverts.', 'Cancel before the work starts and you get everything back', 'Nothing. If you ask for more, we send you a price first']) assert.ok(all.includes(w), w);
    assert.ok(!/hour/i.test(all), 'he never shows his hours'); assert.ok(!all.includes('agreement of'), 'there is no agreement to name');
    assert.match(view.note.join(' '), /You’ll owe \$480\.00/); assert.match(view.note.join(' '), /keep a fair part of the price/);
    assert.match(toClients()[0].text, /Instagram as a second way to enquire/);
    await clientPaper({ card: c.id, key: ref.key, do: 'yes', name: c.name, hash: view.hash }, FROM);
    const [p] = (await c.now()).deal!.payments; assert.deepEqual([p.what, p.amount, p.bill!.lines[0].what], ['Instagram as a second way to enquire', 480, 'Instagram as a second way to enquire']);
    await c.press('payByHand', { pay: p.id, amount: 480, on: today }); assert.equal((await c.now()).stage, 'won');
  });
  test('in naira it is one fixed price, and no dollar sign is on it', async () => {
    const c = await start('NGN'); await c.press('deal', { price: 480 }); await c.press('naira'); await c.press('paperPlan', { plan });
    const all = wordsOf(draw(await c.now()).made[0].blocks); assert.ok(all.includes('₦672,000')); assert.ok(!all.includes('$'));
  });
  test('names the agreement it comes after, and brings no website discount', async () => {
    const [grace] = practiceCare(blank, PRACTICE_BILLING(), takeFrom({})); grace.deal!.past.push({ ...grace.deal!, sale: 9 } as never);
    grace.deal = { ...grace.deal!, service: 'small', price: 480, papers: [], plan: { ...plan, hours: 8 }, payments: [] };
    assert.match(wordsOf(draw(grace).made[0].blocks), /our agreement of \d+ \w+ \d{4} speaks about, for work beyond its proposal/);
    assert.equal(saleName({ service: 'small' }), 'Small Job'); assert.match(messagesFor(grace).quotation.email, /The work: Instagram as a second way to enquire[\s\S]*Not included: Adverts/);
    assert.equal(SMALL.small.cancel.length, 4);
  });
});

describe('a written yes', () => {
  const full = { words: 'Nobody waits for a price now.', bought: 'AI Growth Starter', year: '2027', where: ['site', 'papers'] };
  const review = async (set: object = full) => { const c = await person(); const made = await c.press('proofNew', { kind: 'review' }), proof = made.proofs![0].id; if (set) await c.press('proofSet', { proof, set }); return { ...c, proof, p: async () => (await c.now()).proofs![0] as Proof }; };
  test('needs the words, the name, where, what and which year before he can ask', async () => {
    const c = await review({}); assert.deepEqual(proofMissing(await c.p()), ['their exact words', 'where it may be shown', 'what they bought']);
    await assert.rejects(c.press('proofAsked', { proof: c.proof }), /Still to write/); await assert.rejects(c.press('proofYes', { proof: c.proof, on: today, words: 'Yes', kept: 'Email' }), /Still to write/);
  });
  test('counts only with their words and where it is kept, and not on a day to come', async () => {
    const c = await review();
    await assert.rejects(c.press('proofYes', { proof: c.proof, on: today, words: '', kept: 'Email' }), /word for word/); await assert.rejects(c.press('proofYes', { proof: c.proof, on: today, words: 'Yes', kept: '' }), /where their yes is/); await assert.rejects(c.press('proofYes', { proof: c.proof, on: inDays(1), words: 'Yes', kept: 'Email' }), /not come yet/);
    await c.press('proofYes', { proof: c.proof, on: today, words: 'Yes, you may show this', kept: 'Email' }); assert.equal(proofState(await c.p()), 'yes');
  });
  test('a changed word needs a new yes', async () => {
    const c = await review(); await c.press('proofYes', { proof: c.proof, on: today, words: 'Yes', kept: 'Email' });
    await assert.rejects(c.press('proofSet', { proof: c.proof, set: { words: 'Nobody ever waits.' } }), /exactly what is here/);
    await c.press('proofSet', { proof: c.proof, set: { words: 'Nobody waits for a price now.' } }); assert.equal(proofState(await c.p()), 'yes', 'the same words change nothing');
    await c.press('proofSet', { proof: c.proof, sure: true, set: { where: ['site', 'social', 'papers'] } }); assert.equal(proofState(await c.p()), 'draft');
  });
  test('nothing goes on the website before a yes, or where they said no', async () => {
    const c = await review(); await c.press('proofYes', { proof: c.proof, on: today, words: 'Yes', kept: 'Email' });
    await c.press('proofShown', { proof: c.proof, review: 'x' }); assert.equal((await c.p()).shown, 'x');
    await assert.rejects(c.press('proofSet', { proof: c.proof, sure: true, set: { words: 'Other' } }), /on your website/);
    const d = await person('Bola'); const made = await d.press('proofNew', { kind: 'review' }), proof = made.proofs![0].id; await d.press('proofSet', { proof, set: { ...full, where: ['papers'] } });
    await assert.rejects(d.press('proofShown', { proof, review: 'y' }), /haven’t said yes/); await d.press('proofYes', { proof, on: today, words: 'Yes', kept: 'Email' }); await assert.rejects(d.press('proofShown', { proof, review: 'y' }), /haven’t said yes/);
  });
  test('they can change their mind: it comes off the website first, and he is told every morning', async () => {
    const c = await review(); await c.press('proofYes', { proof: c.proof, on: today, words: 'Yes', kept: 'Email' }); await c.press('proofShown', { proof: c.proof, review: 'x' }); await c.press('proofDown', { proof: c.proof, on: today });
    world.sent.length = 0; await dailyRun(); assert.match(toHim().map((m) => m.text).join(), /After the work[\s\S]*asked you to stop showing their words\. Take it down everywhere by/); assert.equal(toClients().length, 0);
    await assert.rejects(c.press('proofDown', { proof: c.proof, done: today }), /still on your website/); await c.press('proofShown', { proof: c.proof }); await c.press('proofDown', { proof: c.proof, done: today }); assert.equal(proofState(await c.p()), 'gone');
    await assert.rejects(c.press('proofSet', { proof: c.proof, sure: true, set: { words: 'Back' } }), /stays as it is/); await assert.rejects(c.press('proofDrop', { proof: c.proof }), /record stays/); await assert.rejects(c.press('remove'), /said yes in writing/);
  });
  test('the question shows exactly how it would look, and an extra they got is said beside it', async () => {
    const c = await review({ ...full, got: 'a free second session' }), text = askWords(await c.now(), await c.p()).email;
    assert.match(text, /“Nobody waits for a price now\.”\nAmina Bello, Bright Rooms Cleaning, AI Growth Starter, 2027/); assert.match(text, /my website and the proposals I send/); assert.match(text, /if you’d rather not, that’s fine/); assert.match(text, /take it down at any time, and I’ll do it within a week/); assert.match(storyMessage('Amina').email, /I’ll do it within a week/); assert.equal(DOWN_DAYS, 7);
    assert.equal(underName(await c.p()), 'Bright Rooms Cleaning. AI Growth Starter, 2027. Also got from us: a free second session'); assert.equal(Object.keys(PLACES).length, 3);
  });
  test('two cards joined keep every record', async () => {
    const c = await review(), d = await person('Bola'); await d.press('join', { other: c.id }); assert.equal((await d.now()).proofs!.length, 1);
  });
});

describe('who sent whom', () => {
  test('is written once, thanked once, and shown every way', async () => {
    const grace = await person('Grace Mensah'), tunde = await person('Tunde Alabi', 'Referral');
    assert.equal(unknownSender([await tunde.now(), await grace.now()]).length, 1);
    await assert.rejects(tunde.press('sentBy', { name: 'Grace Mensah', kind: 'boss' }), /how you know/); await assert.rejects(tunde.press('sentBy', { name: 'Me', card: tunde.id, kind: 'client' }), /Nobody sends themselves/);
    await tunde.press('sentBy', { name: 'Grace Mensah', card: grace.id, kind: 'client' });
    const all = [await tunde.now(), await grace.now()]; assert.equal(sentOf(all)[0].sender!.id, grace.id); assert.equal(unknownSender(all).length, 0);
    assert.equal(resultLooks(all).filter((l) => l.now).length, 0); assert.match(resultLooks(all, Date.now() + 3 * DAY)[0].text, /Grace Mensah sent them\. Say thank you/);
    await tunde.press('sentThanks'); assert.equal(resultLooks([await tunde.now()], Date.now() + 3 * DAY).length, 0);
  });
});

describe('the year in review', () => {
  const leads = () => practiceResults(blank, PRACTICE_BILLING(), takeFrom({})), of = (n: string) => leads().find((l) => l.name.startsWith(n))!;
  test('is due a year after handover, and opens two weeks before', () => {
    const [y] = yearsOf(of('Esi'), today), from = y.project.work.dates.handover!.done!; assert.equal(y.due, plusMonths(from, 12)); assert.equal(yearState(y, today), 'due');
    assert.equal(yearState(yearsOf(of('Laura'), today)[0], today), 'soon'); assert.equal(yearState({ ...y, due: inDays(15) }, today), 'later');
  });
  test('fills in what the record knows, and never guesses the rest', () => {
    const [y] = yearsOf(of('Esi'), today); assert.deepEqual([y.before, y.now, y.changed.length, y.care], [21, 4, 3, true]); assert.deepEqual(yearMissing(y), ['one thing for next year']);
    assert.match(wordsOf(yearBlocks(y)), /Still to write/); assert.match(wordsOf(yearBlocks(y)), /What didn’t work/); assert.match(yearWords(y).email, /It’s attached/);
  });
  test('without care it is one message, with the numbers in it and no offer', () => {
    const [y] = yearsOf(of('Ngozi'), today), text = yearWords(y).email; assert.equal(y.care, false); assert.match(text, /A year ago, your number was 12\. Today it’s 3\./); assert.ok(!/care|price|\$|₦/i.test(text)); assert.ok(!yearMissing(y).includes('one thing for next year'));
  });
  test('once sent, it stays quiet until the next year comes near', async () => {
    const lead = of('Esi'), { resultStep } = await import('../../src/lib/leads/results.ts'); resultStep(lead, 'year', { sale: 1, k: 1, sent: today });
    assert.equal(yearState(yearsOf(lead, today)[0], today), 'sent'); assert.ok(!resultLooks([lead]).some((l) => l.tab === 'year'));
    const next = yearsOf(lead, lagosDay(at(plusMonths(yearsOf(lead, today)[0].due, 12)) - 10 * DAY))[0]; assert.deepEqual([next.k, next.own.sent], [2, undefined]);
  });
  test('a client story shows all eight points and the honest line', () => {
    const laura = of('Laura'), p = laura.proofs!.find((x) => x.kind === 'story')!; assert.deepEqual(proofMissing(p), ['what didn’t change, or what surprised you both']); assert.ok(wordsOf(storyBlocks(p)).includes(HONEST)); assert.equal(boxesOf(laura), undefined);
  });
});

describe('income', () => {
  test('keeps dollars and naira apart, counts only money that arrived, and leaves out who is paused or ending', () => {
    const leads = practiceCare(blank, PRACTICE_BILLING(), takeFrom({})), usd = incomeOf(leads, 'USD'), ngn = incomeOf(leads, 'NGN');
    assert.equal(usd.monthly, 1000); assert.deepEqual([ngn.monthly, ngn.ending, ngn.paused.length], [0, 140_000, 1]); assert.equal(usd.months.length, 12); assert.equal(usd.months.at(-1)!.month, today.slice(0, 7));
    const paid = (cur: string) => leads.flatMap((l) => l.deal!.payments).filter((p) => p.currency === cur && p.status === 'paid').reduce((n, p) => n + p.paid!.amount, 0);
    for (const i of [usd, ngn]) assert.equal(Math.round(i.months.reduce((n, m) => n + m.care + m.other, 0)), Math.round(paid(i.cur)));
    assert.equal(ngn.waiting.count >= 1, true); assert.deepEqual(aimOf(leads), { sum: 1000, clients: 2 });
  });
  test('money sent back shows, and a test payment never does', () => {
    const leads = practiceCare(blank, PRACTICE_BILLING(), takeFrom({})), grace = leads[0], before = incomeOf(leads, 'USD').months.at(-1)!;
    grace.deal!.care!.back = [{ pay: 'x', amount: 900, on: today }]; assert.equal(incomeOf(leads, 'USD').months.at(-1)!.back, 900);
    grace.deal!.payments.push({ ...grace.deal!.payments.find((p) => p.status === 'paid')!, id: 't', paid: { at: new Date().toISOString(), ref: '', amount: 5000, how: 'paystack', test: true } }); assert.equal(incomeOf(leads, 'USD').months.at(-1)!.care, before.care);
  });
});

describe('the daily look at a client’s page', () => {
  const page = async () => {
    const c = await person('Ola'); await c.press('deal', { service: 'care', currency: 'USD', startOn: inDays(-3) }); await c.press('paperPlan', { plan: { care: 'light' } });
    await changeLead(c.id, (l) => { l.deal!.agreedAt = l.deal!.signedAt = l.deal!.paperAt = new Date(at(inDays(-4))).toISOString(); }); await dailyRun(at(inDays(-3))); const p = (await c.now()).deal!.payments[0]; await c.press('payByHand', { pay: p.id, amount: p.amount, on: inDays(-3) });
    world.sent.length = 0; return { ...c, care: async () => caresOf(await c.now())[0] };
  };
  test('what counts as trouble', () => {
    assert.equal(pageProblem('<h1>Hi</h1><form action="/x">', { form: true }), undefined); assert.match(pageProblem('<h1>Hi</h1>', { form: true })!, /form is gone/);
    assert.equal(pageProblem('<p>Book&nbsp;a <b>clean</b>, it&#x27;s easy</p>', { words: 'Book a clean' }), undefined); assert.match(pageProblem('<script>Book a clean</script>', { words: 'Book a clean' })!, /words “Book a clean” are gone/);
  });
  test('tries twice, so one slow moment raises no alarm', async () => {
    let n = 0; eyes.open = async () => { if (!n++) throw new CouldNotOpen('no-answer'); return { html: '<form>' }; }; assert.equal(await lookAt({ url: 'https://made-up.example/', form: true }), undefined); assert.equal(n, 2);
  });
  test('refuses an address that isn’t a public web address', async () => {
    const c = await page(); for (const url of ['', 'localhost', 'http://10.0.0.1:80/x y', 'ftp://a.com', 'https://a.com:8080']) await assert.rejects(c.press('carePage', { url }), /check the web address/, url);
    assert.match((await lookAt({ url: 'http://127.0.0.1/' }))!, /isn’t a web address/);
  });
  test('tells him once by its own email, keeps it on the list, and notes when it works again', async () => {
    const c = await page(); await c.press('carePage', { url: 'brightrooms.example', form: true }); await dailyRun(); assert.equal(toHim().filter((m) => /page has a problem/.test(m.subject)).length, 0); assert.equal((await c.care()).care.page!.last!.ok, true);
    eyes.open = async () => ({ html: '<h1>Oops</h1>' }); await dailyRun(Date.now() + DAY); const alarm = toHim().filter((m) => /page has a problem/.test(m.subject)); assert.equal(alarm.length, 1); assert.match(alarm[0].text, /enquiry form is gone/);
    await dailyRun(Date.now() + 2 * DAY); assert.equal(toHim().filter((m) => /page has a problem/.test(m.subject)).length, 1, 'the second morning is on the list only'); assert.match(toHim().at(-1)!.text, /Their page has had a problem since/); assert.ok(careLooks(await c.care()).some((l) => l.now && /Their page/.test(l.text)));
    eyes.open = async () => ({ html: '<form>' }); await c.press('carePageNow', { sale: 1 }); const now = (await c.care()).care.page!; assert.equal(now.down, undefined); assert.equal(now.falls!.length, 1); assert.equal(toClients().length, 0);
  });
  test('a page that breaks our check never stops the morning email', async () => {
    const c = await page(); await c.press('carePage', { url: 'brightrooms.example' }); eyes.open = async () => { throw new Error('anything'); }; const report = await dailyRun(); assert.equal(report.skipped, 0); assert.match((await c.care()).care.page!.down!.why, /didn’t open/);
  });
});
