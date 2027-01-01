// Run with: npm run test:leads. Needs Node.js 22.18 or newer. Every person here is made up.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, describe, test } from 'node:test';
import { cleanAnswers, NOTICE_VERSIONS, POINTS_NOTICE, QUESTIONS } from '../../tools/free-tools/src/questions/data.v1.ts';
import * as emails from '../../src/content/lead-emails.ts';
import * as messages from '../../src/content/lead-messages.ts';
import { packages, startSmall } from '../../src/content/pricing.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { morningList, whenText } from '../../src/lib/leads/card.ts';
import { render } from '../../src/lib/leads/email.ts';
import { readCalendly, readForm } from '../../src/lib/leads/forms.ts';
import { calendlyKey, cleanPhone, fromCalendly } from '../../src/lib/leads/guard.ts';
import * as run from '../../src/lib/leads/run.ts';
import { samples } from '../../src/lib/leads/samples.ts';
import { DAY, score, service, workingDay } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { allLeads, blankLead, changeLead, findByEmail, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

const HOUR = 3_600_000;
let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(() => world.clear());

const amina = { what: 'Cleaning company', team: '11-50', problem: 'followup', often: 'weekly', timing: '30days', decides: 'together', help: 'build' };
const daniel = { what: 'Furniture online', team: '3-10', problem: 'followup', often: 'sometimes', timing: 'quarter', decides: 'me', help: 'teach' };
const given = (name: string, answers: object, contact: 'talk' | 'email' = 'talk') => ({ name, email: `${name.toLowerCase()}@example.com`, from: 'Business Check', answers: cleanAnswers(answers), contact, whatsapp: false });
const card = async (name: string) => (await findByEmail(`${name.toLowerCase()}@example.com`))!;
/** Moves everything on a card back in time, as if it had happened that long ago. */
const age = (name: string, days: number) => card(name).then((c) => changeLead(c.id, (lead) => {
  const back = (v: any): any => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? new Date(Date.parse(v) - days * DAY).toISOString() : v && typeof v === 'object' ? (Object.entries(v).forEach(([k, x]) => { v[k] = back(x); }), v) : v);
  const { next } = lead; back(lead); if (next) lead.next = next;
}));
const real = () => world.sent.filter((s) => !s.to.includes('info@scalewitholaiya.com'));
const booking = (name: string, hours: number, event = 'ev1') => ({ event: `https://api.calendly.com/scheduled_events/${event}`, name, email: `${name.toLowerCase()}@example.com`, start: new Date(Date.now() + hours * HOUR).toISOString(), end: new Date(Date.now() + (hours + 1 / 3) * HOUR).toISOString(), join: 'https://meet.google.com/abc', reschedule: 'https://calendly.com/reschedulings/x', cancel: 'https://calendly.com/cancellations/x', answers: {}, bookedAt: new Date().toISOString() });

describe('the score', () => {
  const lead = (answers: object, more: Partial<Lead> = {}) => ({ ...blankLead({ name: 'X', email: 'x@example.com' }, 'test'), answers: cleanAnswers(answers), tools: { assessment: { startedAt: new Date().toISOString() } }, ...more });
  test('matches the three examples in the plan', () => {
    const booked = { event: 'e', start: new Date(Date.now() + DAY).toISOString(), end: new Date(Date.now() + DAY).toISOString(), status: 'booked' as const };
    assert.deepEqual([score(lead(amina, { contact: 'talk', call: booked })).points, score(lead(amina, { contact: 'talk', call: booked })).group], [82, 'hot']);
    assert.equal(score(lead(amina, { contact: 'talk', call: booked, readiness: { enquiries: true, owner: true } })).points, 92);
    const two = { calculator: { startedAt: new Date().toISOString() }, checklist: { startedAt: new Date().toISOString() } };
    assert.deepEqual([score(lead(daniel, { contact: 'email', tools: two })).points, score(lead(daniel, { contact: 'email', tools: two })).group], [50, 'warm']);
    assert.deepEqual([score(lead({ ...daniel, often: 'weekly', timing: '30days' }, { contact: 'talk', tools: two })).points, score(lead({ ...daniel, often: 'weekly', timing: '30days' }, { contact: 'talk', tools: two })).group], [75, 'hot']);
    assert.equal(score(lead({})).group, 'unknown', 'Grace');
  });
  test('a blank is never a no, and silence for 30 days takes the action points away', () => {
    assert.equal(score(lead({ ...amina, timing: undefined, decides: 'private' })).group, 'unknown');
    assert.equal(score(lead({ ...amina, timing: undefined })).group, 'warm');
    const old = lead(amina, { contact: 'talk', lastActivityAt: new Date(Date.now() - 31 * DAY).toISOString() });
    assert.equal(score(old).points, 62);
  });
  test('someone who wants to do it alone is never hot, and team size never changes the points', () => {
    assert.notEqual(score(lead({ ...amina, often: 'daily', help: 'self' }, { contact: 'talk' })).group, 'hot');
    assert.equal(new Set(['1', '2', '3-10', '11-50', '50+'].map((team) => score(lead({ ...amina, team })).points)).size, 1);
  });
  test('a lead moved by hand keeps its group', () => assert.equal(score(lead({}, { manual: { group: 'hot', reason: 'Met at an event', at: '' } })).group, 'hot'));
  test('the service follows the table in the plan', () => {
    const s = (a: object) => service(lead(a));
    assert.match(s({ help: 'self' }), /Free tools/); assert.match(s({ help: 'teach', team: '1' }), /One-Sitting Practice Plan/); assert.match(s({ help: 'teach', team: '3-10' }), /AI-Ready Practice Workshop/);
    assert.match(s({ help: 'unsure' }), /Audit/); assert.match(s({ help: 'build', problem: 'replies' }), /Never-Closed Front Desk, from \$3,214/); assert.match(s({ help: 'build', problem: 'enquiries' }), /Never-Forget Follow-Up System, from \$4,999/); assert.match(s({ help: 'build', team: '50+' }), /Self-Running Front Office, from \$10,000/);
  });
  test('prices in the form, the services and the Services page agree', () => {
    const help = QUESTIONS.find((q) => q.id === 'help')!.options.map((o) => o.label).join(' ');
    assert.ok(help.includes(packages[0].price) && help.includes(startSmall[1].prices[0].price));
    for (const [a, p] of [[{ help: 'build', problem: 'replies' }, packages[0].price], [{ help: 'build', problem: 'closing' }, packages[1].price], [{ help: 'build', team: '50+' }, packages[2].price], [{ help: 'teach', team: '1' }, startSmall[1].prices[0].price], [{ help: 'teach', team: '2' }, startSmall[2].prices[0].price]] as const) assert.ok(service(lead(a)).includes(p), p);
  });
  test('working days follow the hours on the Contact page', () => {
    const at = (s: string, d: number) => workingDay(Date.parse(s), d);
    assert.equal(at('2026-12-29T09:00:00Z', 0), '2026-12-29T17:00:00.000Z', 'Tuesday morning: today at 6 PM Lagos');
    assert.equal(at('2026-12-29T17:30:00Z', 0), '2026-12-30T17:00:00.000Z', 'Tuesday 6:30 PM: tomorrow');
    assert.equal(at('2027-01-01T11:00:00Z', 0), '2027-01-04T17:00:00.000Z', 'Friday noon: Monday');
    assert.equal(at('2026-12-31T09:00:00Z', 1), '2027-01-01T10:00:00.000Z', 'Friday closes at 11 AM');
    assert.equal(at('2027-01-02T09:00:00Z', 2), '2027-01-06T17:00:00.000Z', 'Saturday counts from Monday');
  });
});

describe('what comes in', () => {
  test('the form keeps only real answers, and nothing at all without a yes', () => {
    const body = { kind: 'answers', name: 'Amina', email: ' Amina@Example.com ', tool: 'assessment', contact: 'talk', answers: { ...amina, team: 'a million', extra: 'x' }, phone: '0801 234 5678', whatsapp: true };
    const form = readForm(body);
    assert.ok(form?.kind === 'answers');
    assert.deepEqual([form.given.email, form.given.answers.team, (form.given.answers as any).extra, form.given.phone, form.given.whatsapp], ['amina@example.com', undefined, undefined, '+2348012345678', true]);
    for (const bad of [{ contact: 'no' }, { contact: undefined }, { email: 'x' }, { name: ' ' }]) assert.equal(readForm({ ...body, ...bad }), null);
    assert.equal(readForm({ kind: 'finished', email: 'a@b.co', tool: '__proto__' }), null);
    assert.equal(readForm(null), null);
    assert.equal((readForm({ ...body, phone: 'call me' }) as any).given.whatsapp, false, 'no number, no WhatsApp permission');
    assert.equal(cleanPhone('+44 7700 900123'), '+447700900123');
  });
  test('each set of answers keeps the version of the notice about points', async () => {
    const body = { kind: 'answers', name: 'Amina', email: 'amina@example.com', contact: 'talk', answers: amina };
    const read = (notice?: unknown) => (readForm({ ...body, notice }) as any).given.notice;
    assert.equal(read(NOTICE_VERSIONS[0]), NOTICE_VERSIONS[0]);
    for (const wrong of [undefined, 'v99', 7, ['v1']]) assert.equal(read(wrong), undefined);
    await run.answered({ ...given('Amina', amina), notice: NOTICE_VERSIONS[0] });
    let lead = await card('Amina');
    assert.equal(lead.pointsNotice?.version, NOTICE_VERSIONS[0]);
    assert.ok(lead.history.some((e) => e.kind === 'answers' && e.text.includes(`shown (${NOTICE_VERSIONS[0]})`)));
    // An older copy of the page has no notice. The card must not claim it was shown.
    await run.answered(given('Amina', amina));
    lead = await card('Amina');
    assert.equal(lead.pointsNotice, undefined);
    assert.ok(lead.history.some((e) => e.kind === 'answers' && e.text.endsWith('not shown')));
  });
  test('the notice about points says what the Privacy Policy says', async () => {
    const words = `${POINTS_NOTICE.title} ${POINTS_NOTICE.text}`;
    const policy = await readFile(new URL('../../src/app/privacy-policy/page.tsx', import.meta.url), 'utf8');
    for (const same of ['who to help first and which service may fit', 'points never change a price or whether you get a reply']) assert.ok(words.includes(same) && policy.includes(same), same);
    assert.match(words, /optional/);
  });
  test('only Calendly can report a booking', () => {
    const body = '{"a":1}', t = Math.floor(Date.now() / 1000);
    const sign = (time: number, key = calendlyKey()) => `t=${time},v1=${createHmac('sha256', key).update(`${time}.${body}`).digest('hex')}`;
    assert.equal(fromCalendly(sign(t), body), true);
    for (const wrong of [null, '', 'v1=x', sign(t, 'guess'), sign(t - 900)]) assert.equal(fromCalendly(wrong, body), false);
    assert.equal(fromCalendly(sign(t), `${body} `), false);
  });
  test('a booking is read into the same answers as the form', () => {
    const news = readCalendly({ event: 'invitee.created', created_at: '2026-12-29T08:00:00Z', payload: { email: 'Amina@example.com', name: 'Amina', timezone: 'Europe/London', reschedule_url: 'https://calendly.com/reschedulings/1', cancel_url: 'javascript:x', questions_and_answers: [{ question: 'What does your business do?', answer: 'Cleaning' }, { question: 'What would you most like help with? (choose one)', answer: 'Getting enquiries (leads)' }, { question: 'Your WhatsApp number, in case we need to reach you', answer: '08012345678' }], scheduled_event: { uri: 'https://api.calendly.com/scheduled_events/1', start_time: '2027-01-05T10:00:00Z', end_time: '2027-01-05T10:20:00Z', location: { join_url: 'https://meet.google.com/x' } } } });
    assert.ok(news?.kind === 'booked');
    assert.deepEqual([news.booking.answers, news.booking.phone, news.booking.cancel, news.booking.join], [{ what: 'Cleaning', problem: 'enquiries' }, '+2348012345678', undefined, 'https://meet.google.com/x']);
    for (const [answer, value] of [['Replying faster', 'replies'], ['Following up', 'followup'], ['Closing sales', 'closing'], ['Saving time', 'time']]) assert.equal((readCalendly({ event: 'invitee.created', payload: { email: 'a@b.co', questions_and_answers: [{ question: 'help with', answer }], scheduled_event: { uri: 'u', start_time: '2027-01-05T10:00:00Z', end_time: '2027-01-05T10:20:00Z' } } }) as any).booking.answers.problem, value);
    assert.equal(whenText('2027-01-05T10:00:00Z'), 'Tuesday 5 January at 11:00 AM (Lagos time)');
    assert.equal(whenText('2027-01-05T10:00:00Z', 'Europe/London'), 'Tuesday 5 January at 10:00 AM (London time)');
    assert.equal(whenText('2027-01-05T10:00:00Z', 'Not/Real'), 'Tuesday 5 January at 11:00 AM (Lagos time)');
  });
});

describe('Amina: hot, and booked in a day', () => {
  test('the whole path, from the tool to the handover', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Amina', email: 'Amina@example.com', tool: 'assessment', tips: false });
    await run.toolFinished('amina@example.com', 'assessment');
    await run.answered(given('Amina', amina));
    let lead = await card('Amina');
    assert.deepEqual([lead.score, lead.group, lead.stage, lead.next?.what], [77, 'hot', 'qualified', 'Send a personal message with the booking link']);
    assert.equal(world.sent.filter((s) => s.subject.startsWith('Hot lead: Amina, 77')).length, 1);
    assert.match(lead.may.contact!.wording, /May Ismail contact you/);

    await run.callBooked(booking('Amina', 48));
    lead = await card('Amina');
    assert.deepEqual([lead.score, lead.stage, Object.keys(lead.call!.waiting!)], [82, 'booked', ['day', 'hour']]);
    const held = real();
    assert.equal(held.length, 2);
    assert.equal(Math.round((Date.parse(lead.call!.start) - Date.parse(held[0].scheduled_at!)) / HOUR), 24);
    assert.equal(Math.round((Date.parse(lead.call!.start) - Date.parse(held[1].scheduled_at!)) / HOUR), 1);

    // Calendly says it twice, and the daily run looks again: still two reminders.
    await run.callBooked(booking('Amina', 48)); await run.dailyRun();
    assert.equal(real().length, 2);

    await act('held', { id: lead.id });
    await act('update', { id: lead.id, change: { readiness: { enquiries: true, owner: true }, checks: { problem: true, number: true, decider: true } } });
    assert.equal((await card('Amina')).stage, 'held', 'three checks are not enough');
    await act('update', { id: lead.id, change: { checks: { realistic: true } } });
    lead = await card('Amina');
    assert.deepEqual([lead.score, lead.stage], [92, 'ready']);
    assert.equal((await allLeads()).length, 1, 'one card for one person');
  });

  test('a moved call takes the old reminders back, whichever news arrives first', async () => {
    await saveSettings({ sending: 'on' });
    for (const order of ['cancel first', 'new first']) {
      world.docs.clear(); world.sent.length = 0; await saveSettings({ sending: 'on' });
      await run.callBooked(booking('Amina', 48, 'old'));
      const next = () => run.callBooked({ ...booking('Amina', 72, 'new'), bookedAt: new Date(Date.now() + 1000).toISOString() });
      const off = () => run.callCancelled('amina@example.com', booking('Amina', 48, 'old').event, true);
      if (order === 'cancel first') { await off(); await next(); } else { await next(); await off(); }
      const lead = await card('Amina');
      assert.deepEqual([lead.call!.status, lead.stage, real().filter((s) => !s.cancelled).length, real().filter((s) => s.cancelled).length], ['booked', 'booked', 2, 2], order);
    }
  });
  test('a cancelled call stops its reminders and goes back to Ismail', async () => {
    await saveSettings({ sending: 'on' });
    await run.callBooked(booking('Amina', 48));
    await run.callCancelled('amina@example.com', booking('Amina', 48).event, false);
    assert.equal(real().filter((s) => !s.cancelled).length, 0);
    assert.deepEqual([(await card('Amina')).stage, (await card('Amina')).call!.status], ['qualified', 'cancelled']);
  });
  test('a missed call gets one message', async () => {
    await saveSettings({ sending: 'on' });
    await run.callBooked(booking('Amina', 0.01));
    const id = (await card('Amina')).id;
    await act('missed', { id }); await act('missed', { id });
    assert.equal(real().filter((s) => s.subject === 'We missed each other today').length, 1);
  });
});

/** Runs the daily job once for each day that passes. */
async function days(name: string, count: number) { const got: string[][] = []; for (let d = 1; d <= count; d++) { await age(name, 1); const n = real().length; await run.dailyRun(); got.push(real().slice(n).map((s) => `${d}: ${s.subject}`)); } return got.flat(); }

describe('Daniel: warm, then ready', () => {
  test('gets the 14-day series on the follow-up track, then stops when he writes back', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Daniel', email: 'daniel@example.com', tool: 'calculator', tips: true });
    await run.toolFinished('daniel@example.com', 'calculator');
    assert.deepEqual(await days('Daniel', 16), [
      '1: Turn your estimate into a real number', '3: What a simple list can change', '5: You don’t need a better memory',
      '7: Would you like me to look at this with you?', '10: Three follow-ups you can copy', '14: If you’d like to talk it through']);
  });
  test('a reply pauses everything', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Daniel', email: 'daniel@example.com', tool: 'calculator', tips: true });
    await run.toolFinished('daniel@example.com', 'calculator');
    assert.equal((await days('Daniel', 3)).length, 2);
    await act('replied', { id: (await card('Daniel')).id, text: 'I lost two orders this week' });
    assert.deepEqual(await days('Daniel', 12), []);
    assert.equal((await card('Daniel')).next!.what, 'Read their reply and answer it');
  });
  test('answers by email only: one personal invitation, then the series carries on', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Daniel', email: 'daniel@example.com', tool: 'calculator', tips: true });
    await run.toolFinished('daniel@example.com', 'calculator');
    await run.answered(given('Daniel', daniel, 'email'));
    const got = await days('Daniel', 9);
    assert.equal(got[0], '1: Thank you for your answers');
    assert.equal(got.filter((g) => g.includes('Thank you for your answers')).length, 1);
    assert.ok(got.some((g) => g.includes('Is it the first thing to fix?')), 'he is not asked the questions again');
    const at = got.map((g) => parseInt(g)); assert.ok(at.every((d, i) => !i || d - at[i - 1] >= 2), 'never two emails in two days');
  });
});

describe('Grace: not known yet, and treated well', () => {
  test('one check-in on day 2 and nothing more', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Grace', email: 'grace@example.com', tool: 'prompts', tips: false });
    await run.toolFinished('grace@example.com', 'prompts');
    assert.deepEqual(await days('Grace', 30), ['2: Did the Ready-Made Prompts help?']);
  });
  test('the Website Check notes the address and what is missing, a few times at most', async () => {
    const form = readForm({ kind: 'finished', tool: 'website-check', email: 'ruth@example.com', website: 'ruthbakes.com', missing: ['whatsapp', 'proof', '<b>made up</b>'] });
    assert.deepEqual(form, { kind: 'finished', email: 'ruth@example.com', tool: 'website-check', found: { website: 'ruthbakes.com', missing: ['whatsapp', 'proof'] } });
    assert.equal((readForm({ kind: 'finished', tool: 'website-check', email: 'a@b.co', website: 'http://127.0.0.1' }) as any).found, undefined);
    assert.equal((readForm({ kind: 'finished', tool: 'offer', email: 'a@b.co', website: 'x.com' }) as any).found, undefined);
    const found = (form as any).found;
    await run.toolFinished('nobody@example.com', 'website-check', found, 1);
    await run.toolStarted({ name: 'Ruth', email: 'ruth@example.com', tool: 'website-check', tips: false });
    await run.toolFinished('ruth@example.com', 'website-check', found, 1);
    await run.toolFinished('ruth@example.com', 'website-check', found, 1);
    for (let i = 0; i < 9; i++) await run.toolFinished('ruth@example.com', 'website-check', { website: `other${i}.com`, missing: [] }, 1);
    const card = (await findByEmail('ruth@example.com'))!;
    assert.equal(card.business.website, 'ruthbakes.com');
    const notes = card.history.filter((h) => h.text.startsWith('Checked '));
    assert.equal(notes[0].text, 'Checked ruthbakes.com. Not found: a WhatsApp link, reviews');
    assert.equal(notes.length, 5);
    assert.equal(await findByEmail('nobody@example.com'), null);
  });

  test('an unfinished tool gets one reminder', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Grace', email: 'grace@example.com', tool: 'calculator', tips: false });
    assert.deepEqual(await days('Grace', 30), ['1: Your Follow-Up Calculator is still open to you']);
  });
  test('a tool on hold gets no reminder, because it can’t be opened', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Grace', email: 'grace@example.com', tool: 'offer', tips: false });
    assert.deepEqual(await days('Grace', 30), []);
  });
  test('two blanks get one question', async () => {
    await saveSettings({ sending: 'on' });
    await run.answered(given('Grace', { problem: 'time', help: 'teach' }, 'email'));
    const got = await days('Grace', 20);
    assert.deepEqual(got, ['1: One question about your business']);
    assert.match(real()[0].text, /When would you like this fixed/);
  });
  test('quiet for 90 days: one last message, then the card closes and the tips end', async () => {
    await saveSettings({ sending: 'on' });
    await run.toolStarted({ name: 'Grace', email: 'grace@example.com', tool: 'prompts', tips: true });
    const id = (await card('Grace')).id;
    await changeLead(id, (l) => { for (const d of [1, 3, 5, 7, 10, 14]) l.sent[`series-${d}`] = new Date().toISOString(); });
    await age('Grace', 88);
    assert.deepEqual(await days('Grace', 12), ['2: Shall I stop these emails?']);
    const lead = await card('Grace');
    assert.equal(lead.stage, 'quiet'); assert.ok(lead.may.tips!.stoppedAt);
  });
});

describe('the switch, and people who said stop', () => {
  const tips = async () => { await run.toolStarted({ name: 'Daniel', email: 'daniel@example.com', tool: 'calculator', tips: true }); await run.toolFinished('daniel@example.com', 'calculator'); };
  test('off is the start, and off means nothing at all', async () => {
    await tips(); await run.answered(given('Amina', amina)); await run.callBooked(booking('Zed', 48));
    await days('Daniel', 5);
    assert.equal(world.sent.length, 0);
  });
  test('test mode sends to Ismail only, and does not count as sent', async () => {
    await saveSettings({ sending: 'test' }); await tips(); await run.callBooked(booking('Amina', 48));
    await days('Daniel', 3);
    assert.ok(world.sent.length >= 4); assert.equal(real().length, 0);
    assert.ok(world.sent.some((s) => s.subject === '[Test, for Daniel] Turn your estimate into a real number'));
    assert.deepEqual((await card('Daniel')).sent, {});
  });
  test('turning it off takes the waiting reminders back, and turning it on holds them again', async () => {
    await act('settings', { sending: 'on' }); await run.callBooked(booking('Amina', 48));
    await act('settings', { sending: 'off' });
    assert.equal(real().filter((s) => !s.cancelled).length, 0);
    await act('settings', { sending: 'on' });
    assert.equal(real().filter((s) => !s.cancelled).length, 2);
  });
  test('stop ends everything, the newsletter too, and a new tick does not undo it', async () => {
    await saveSettings({ sending: 'on' }); await tips(); await run.callBooked(booking('Daniel', 48));
    await run.stopAll((await card('Daniel')).id, 'link');
    assert.equal(real().filter((s) => !s.cancelled).length, 0);
    assert.deepEqual(world.contacts['daniel@example.com'], { unsubscribed: true });
    await run.toolStarted({ name: 'Daniel', email: 'daniel@example.com', tool: 'offer', tips: true });
    assert.deepEqual(await days('Daniel', 10), []);
    assert.equal((await card('Daniel')).stage, 'stop');
    // If they later ask for help, Ismail is told and the website stays silent.
    await run.answered(given('Daniel', amina));
    assert.ok(world.sent.some((s) => s.subject.startsWith('Daniel stopped your emails before')));
    assert.deepEqual([(await card('Daniel')).stage, await days('Daniel', 10)], ['stop', []]);
  });
  test('stopping between the choice and the send still wins', async () => {
    await saveSettings({ sending: 'on' }); await tips(); await age('Daniel', 1);
    const lead = await card('Daniel');
    assert.equal(dueEmail(lead)?.key, 'series-1');
    await run.stopAll(lead.id, 'just now');
    assert.equal(dueEmail(await card('Daniel')), null);
  });
  test('a failed send is noted and never sent twice; two changes at once are both kept', async () => {
    await saveSettings({ sending: 'on' }); await tips(); world.state.refuseEmail = 1;
    assert.deepEqual(await days('Daniel', 2), []);
    assert.ok((await card('Daniel')).history.some((h) => h.text.includes('may not have been delivered')));
    world.state.clash = 2;
    const id = (await card('Daniel')).id;
    await act('note', { id, text: 'kept' });
    await Promise.all([act('note', { id, text: 'one' }), act('note', { id, text: 'two' }), act('note', { id, text: 'three' })]);
    assert.deepEqual(['kept', 'one', 'two', 'three'].filter((t) => !(world.docs.get(`/crmLeads/${id}`)!.fields.history.arrayValue.values.some((v: any) => v.mapValue.fields.text.stringValue === t))), []);
  });
  test('ten sign-ups in the same second make one card', async () => {
    await Promise.all(['offer', 'assessment', 'calculator', 'checklist', 'prompts'].map((tool) => run.toolStarted({ name: 'Grace', email: 'grace@example.com', tool: tool as 'offer', tips: false })));
    assert.equal((await allLeads()).length, 1); assert.equal(Object.keys((await card('Grace')).tools).length, 5);
  });
});

describe('the lead desk', () => {
  test('people on the older list get a card and never an automatic email', async () => {
    await saveSettings({ sending: 'on' });
    const row = (email: string, tool: string, tips: boolean) => ({ fields: { name: { stringValue: 'Old Friend' }, email: { stringValue: email }, tool: { stringValue: tool }, tips: { booleanValue: tips }, createdAt: { timestampValue: new Date(Date.now() - DAY).toISOString() } }, updateTime: 'x' });
    world.docs.set('/toolLeads/1', row('old@example.com', 'offer', true)); world.docs.set('/toolLeads/2', row('OLD@example.com', 'prompts', false));
    assert.deepEqual(await act('bringOver', {}), { added: 1, already: 0 });
    assert.deepEqual(await act('bringOver', {}), { added: 0, already: 1 });
    await run.dailyRun(); await run.dailyRun(Date.now() + 5 * DAY);
    assert.equal(real().length, 0);
    assert.equal((await findByEmail('old@example.com'))!.group, 'unknown');
  });
  test('a WhatsApp lead can be added, joined and deleted', async () => {
    const a = await act('add', { pathway: 'dental', name: 'Bola', phone: '08012345678', source: 'WhatsApp', answers: daniel }) as Lead;
    await assert.rejects(act('add', { pathway: 'dental', name: 'Bola', phone: '+2348012345678' }), /already has a card/);
    await run.toolStarted({ name: 'Bola', email: 'bola@example.com', tool: 'offer', tips: true });
    const b = await card('Bola');
    await run.stopAll(b.id, 'x');
    await act('join', { id: a.id, other: b.id });
    const joined = await card('Bola');
    assert.deepEqual([joined.phone, joined.email, joined.stage, Boolean(joined.tools.offer)], ['+2348012345678', 'bola@example.com', 'stop', true], 'a stop on either card wins');
    await act('remove', { id: joined.id });
    assert.equal((await allLeads()).length, 0);
  });
  test('refuses what it should', async () => {
    const { id } = await act('add', { pathway: 'dental', name: 'Bola', email: 'bola@example.com' }) as Lead;
    for (const [action, body] of [['update', { id, change: { manual: { group: 'hot' } } }], ['update', { id, change: { stage: 'closed' } }], ['note', { id, text: ' ' }], ['held', { id }], ['permission', { id, kind: 'whatsapp' }], ['add', { name: 'x' }], ['constructor', {}], ['settings', { alertTo: 'x' }], ['sample', { key: 'quiet' }], ['update', { id: 'none', change: {} }]] as const) await assert.rejects(act(action, body as any), `${action} ${JSON.stringify(body)}`);
  });
  test('Ismail’s own next step stays put', async () => {
    const { id } = await act('add', { pathway: 'dental', name: 'Bola', email: 'bola@example.com' }) as Lead;
    await act('update', { id, change: { next: { what: 'Send the price list', due: '2027-01-08' } } });
    await run.dailyRun();
    assert.equal((await card('Bola')).next!.what, 'Send the price list');
  });
  test('the morning list shows hot leads, today’s calls and late steps, each once', async () => {
    await run.answered(given('Amina', amina)); await run.answered(given('Daniel', daniel, 'email'));
    await act('update', { id: (await card('Daniel')).id, change: { next: { what: 'Call back', due: new Date(Date.now() - 2 * DAY).toISOString() } } });
    await run.callBooked(booking('Zed', 0.02));
    const list = morningList(await allLeads());
    assert.deepEqual(list.map((s) => [s.title, s.items.map((i) => i.name)]), [['Hot leads waiting for you', ['Amina']], ['Calls today', ['Zed']], ['Due today or late', ['Daniel']]]);
    await act('wrote', { id: (await card('Amina')).id, by: 'whatsapp' });
    assert.equal((await card('Amina')).next!.what, 'Personal follow-up 2 of 6');
    assert.ok(!morningList(await allLeads()).some((s) => s.title.startsWith('Hot')));
  });
  test('Calendly is connected once, however often it is pressed', async () => {
    await act('calendly', {}); await act('calendly', {});
    assert.equal(world.hooks.length, 1); assert.deepEqual(world.hooks[0].events, ['invitee.created', 'invitee.canceled']);
  });
});

describe('the words', () => {
  const all = samples();
  test('every email reads cleanly, links only to known places, and can be stopped', () => {
    assert.equal(new Set(all.map((s) => s.key)).size, all.length);
    const lead = { id: 'a'.repeat(32), stopKey: 'k', name: 'Amina Bello' };
    for (const s of all) {
      const made = render(s.mail, lead, true);
      const words = `${s.mail.subject}\n${s.mail.body}`;
      assert.ok(s.mail.subject.length <= 60, s.key); assert.ok(!/[—–]|undefined|null|!/.test(words), s.key);
      assert.ok(made.text.startsWith('Hi Amina,') && made.text.includes('\nIsmail\n') && made.text.includes('/api/leads/stop?c='), s.key);
      assert.ok(!/\]\(|\*\*/.test(made.html), `${s.key}: every link and bold mark was turned into HTML`);
      for (const [, url] of made.html.matchAll(/href="([^"]+)"/g)) assert.match(url, /^https:\/\/(www\.scalewitholaiya\.com|calendly\.com|meet\.google\.com)/, s.key);
      if (/made-up|Here’s a made/.test(words) === false && s.key.startsWith('series-3')) assert.fail(`${s.key} must say its example is made up`);
    }
  });
  test('a name that looks like a link or code never reaches a greeting', () => {
    for (const name of ['http://x.co', '<b>x</b>', 'x.com']) assert.ok(render(emails.quiet, { id: 'a', stopKey: 'b', name }, true).text.startsWith('Hi,'));
  });
  test('six follow-ups for every track, for email and WhatsApp', () => {
    for (const track of Object.keys(emails.PROBLEM) as (keyof typeof emails.PROBLEM)[]) {
      const list = messages.followUps({ first: 'Amina', track, often: 'weekly' });
      assert.equal(list.length, 6);
      for (const m of [...list, ...messages.personal({ first: 'Amina', track })]) assert.ok(!/[—–]|undefined/.test(m.email + m.whatsapp + m.subject), m.name);
    }
  });
});
