// The Lost Customer Check, the page with two doors and the three win-back messages. Every business here is made up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { PRICES, TRADE_NAMES, general } from '../../tools/free-tools/src/lost-customer-check/data.v1.ts';
import { dental } from '../../tools/free-tools/src/lost-patient-check/data.v1.ts';
import { AUDIT, DECIDES, GENERAL_CURRENCIES, GENERAL_FIT, SELLS, SPEEDS, TRADES, check, pathwayOf, readAnswers, tidy, type Answers } from '../../tools/free-tools/src/lost-patient-check/model.ts';
import { FREE_TITLE, reportText } from '../../tools/free-tools/src/lost-patient-check/report.ts';
import { GENERAL, WIN_BACK as MAIL } from '../../src/content/lead-emails.ts';
import { checkFollowUps } from '../../src/content/lead-messages.ts';
import { BARS } from '../../src/content/growth-call.ts';
import { GENERAL_NAMES } from '../../src/content/names.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { generalAudit, auditGuaranteeGeneral } from '../../src/content/general-audit.ts';
import { DENTAL_PAGES, DENTAL_POSTS, isGeneralPage, lookOf } from '../../src/content/general-pages.ts';
import { pricingFaqs } from '../../src/content/pricing.ts';
import { WIN_BACK, videoId } from '../../src/content/win-back.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { headlinesIn, recordsOf } from '../../src/lib/leads/business.ts';
import { checkRows } from '../../src/lib/leads/check.ts';
import { carry } from '../../src/lib/found.ts';
import { readForm } from '../../src/lib/leads/forms.ts';
import { countStep, leadsTo } from '../../src/lib/leads/links.ts';
import * as run from '../../src/lib/leads/run.ts';
import { DAY, HOT, service } from '../../src/lib/leads/score.ts';
import { dueEmail } from '../../src/lib/leads/sequences.ts';
import { allLeads, businessDocs, changeLead, findByEmail, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead } from '../../src/lib/leads/types.ts';
import { buildEmail } from '../../src/lib/results-email.ts';
import { dentalArticles } from '../../src/content/dental-articles.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
beforeEach(() => world.clear());

const base: Answers = { sells: 'food', decides: 'me', asked: 40, booked: 10, worth: 400, currency: 'USD', speed: 'nextday', second: 18 };
const small: Answers = { ...base, sells: 'shop', asked: 30, booked: 10, worth: 20, second: 4 };
const patient: Answers = { sells: 'aligners', decides: 'me', asked: 9, booked: 3, worth: 900, currency: 'AED', speed: 'nextday', second: 2 };
const given = (name: string, answers: Answers, more: object = {}) => ({ name, email: `${name.toLowerCase()}@example.com`, phone: '+447700900000', answers, whatsapp: false, ...more });
const card = async (name: string) => (await findByEmail(`${name.toLowerCase()}@example.com`))!;
const read = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');

function* everyone(): Generator<Answers> {
  for (const sells of TRADES) for (const decides of DECIDES) for (const speed of SPEEDS) for (const currency of GENERAL_CURRENCIES)
    for (const [asked, booked] of [[0, 0], [1, 0], [1, 1], [9, 2], [10, 3], [40, 10], [60, 0], [400, 90]]) for (const worth of [10, 250, 6000]) {
      if (!asked) { yield { sells, decides, currency, asked, booked, worth }; continue; }
      const open = asked - booked; if (!open) { yield { sells, decides, speed, currency, asked, booked, worth }; continue; }
      for (const second of new Set<number | 'unknown'>([0, Math.floor(open / 2), open, 'unknown'])) yield { sells, decides, speed, currency, asked, booked, worth, second };
    }
}

describe('the Lost Customer Check', () => {
  test('the sum can be done by hand', () => {
    const r = check(base); assert.equal(r.lost, 12); assert.equal(r.amount, (12 * 10 * 400) / 40); assert.equal(r.kind, 'loss'); assert.equal(r.next, 'call');
    const v = general.reveal(base, r, 'December'); assert.match(v.title[0], /^About \$1,200 /); assert.match(v.sum[2], /12 × 10 ÷ 40 × 400/); assert.match(v.sum[1], /did buy.*3 customers on average/);
  });
  test('who fits: twenty people, they decide, and at least the price of the audit slipping away', () => {
    assert.equal(GENERAL_FIT.asked, BARS.general.asked); assert.equal(AUDIT, BARS.general.lost); assert.equal(BARS.general.worth, undefined);
    assert.equal(check({ ...base, asked: 20, booked: 5, worth: 400, second: 0 }).next, 'call'); assert.equal(check({ ...base, asked: 200, booked: 50, worth: 20, second: 50 }).next, 'call');
    assert.deepEqual([check({ ...base, asked: 19, booked: 2, second: 0 }).reason, check({ ...base, asked: 20, booked: 5, worth: 100, second: 0 }).reason, check({ ...base, decides: 'other' }).reason, check({ ...base, asked: 0, booked: 0 }).reason], ['few', 'worth', 'decides', 'nobody']);
    // Nobody bought, so there is no sum: together they have to be worth enough.
    assert.equal(check({ ...base, asked: 20, booked: 0, worth: 200, second: 5 }).next, 'call'); assert.equal(check({ ...base, asked: 20, booked: 0, worth: 199, second: 5 }).reason, 'worth'); assert.equal(check({ ...base, asked: 30, booked: 10, second: 20 }).next, 'keep');
  });
  test('the dental bar hasn’t moved', () => { assert.equal(check({ ...patient, asked: 20, booked: 5, worth: 3673, second: 0 }).next, 'call'); assert.equal(check({ ...patient, asked: 19, booked: 5, worth: 9000, second: 0 }).reason, 'few'); });
  test('pounds, euros and Canadian dollars change the money shown, and who fits goes by dollars', () => {
    const r = check({ ...base, currency: 'GBP' }); assert.ok(Math.abs(r.usd! - 1200 / 0.787) < 0.01); assert.match(general.reveal({ ...base, currency: 'GBP' }, r, 'December').title[0], /£1,200/); assert.match(general.reveal({ ...base, currency: 'EUR' }, check({ ...base, currency: 'EUR' }), 'December').title[0], /€1,200/);
  });
  test('nobody is sold an audit for less than it costs, and the free messages come first', () => {
    for (const a of everyone()) {
      const r = check(a), n = general.nextStep(a, r); if (r.next !== 'call') assert.ok(!n.small); else assert.ok(r.usd === undefined || r.usd >= AUDIT, JSON.stringify(a));
      if (r.next === 'plan') assert.equal(Boolean(n.free), r.open > 0); else assert.ok(!n.free); if (n.free) assert.equal(n.free.href, '/win-back'); if (r.amount !== undefined) assert.ok(tidy(r.amount) <= r.amount + 0.01);
    }
  });
  test('whole sentences, no broken number, and nothing about patients', () => {
    for (const a of everyone()) { const text = reportText(a, check(a), 'December', general); assert.doesNotMatch(text, /undefined|NaN|Infinity|null|\$0\b|[—–]/, JSON.stringify(a)); assert.doesNotMatch(text, /patient|dentist|practice|braces|naira|₦|Nigeria|lawyer|scholar|VAT\b|guaranteed/i); }
    const page = JSON.stringify(general); assert.doesNotMatch(page.replaceAll('"practice":', ''), /patient|dentist|practice|dental/i);
  });
  test('the same prices, and its own names', () => {
    assert.equal(general.AUDIT_NAME, GENERAL_NAMES.audit); assert.equal(general.PLAN_NAME, GENERAL_NAMES.session); assert.deepEqual(PRICES, { AUDIT: SERVICES.audit.price, PLAN: SERVICES['session-online'].price }); assert.doesNotMatch(general.PLAN_NAME, /practice/i);
    assert.equal(general.HEADLINE_WORDS.b.join(' '), 'See how much slow replies cost you last month.'); assert.equal(general.HEADLINE_WORDS.a.join(' '), 'Three follow-up mistakes quietly costing you customers every month.');
  });
  test('the answers always say which check they came from', () => {
    assert.deepEqual(SELLS.map((s) => pathwayOf({ sells: s })), SELLS.map(() => 'dental')); assert.deepEqual(TRADES.map((s) => pathwayOf({ sells: s })), TRADES.map(() => 'general'));
    assert.deepEqual(readAnswers({ ...base, currency: 'GBP' })!.currency, 'GBP'); assert.equal(readAnswers({ ...patient, currency: 'GBP' }), null); assert.equal(readAnswers({ ...base, currency: 'NGN' }), null); assert.equal(readAnswers({ ...base, sells: 'bank' }), null);
    assert.ok(readForm({ kind: 'check', name: 'Nadia', email: 'n@example.com', phone: '+447700900000', answers: base }));
  });
});

describe('the lead card and the emails', () => {
  test('a general lead carries its pathway, its own tool, names and words', async () => {
    await saveSettings({ sending: 'on' }); await run.checkDone(given('Nadia', base, { headline: 'a' })); const lead = await card('Nadia');
    assert.equal(lead.pathway, 'general'); assert.equal(lead.check!.pathway, 'general'); assert.ok(lead.tools['lost-customer-check']!.finishedAt); assert.equal(lead.tools['lost-patient-check'], undefined); assert.equal(lead.group, 'hot'); assert.ok(lead.score! >= HOT); assert.match(service(lead), /^The Lost Customer Audit, \$499/);
    const rows = checkRows(base, check(base)).flat().join(' '); assert.match(rows, /Kind of business Food, catering or events/); assert.doesNotMatch(rows, /patient|booked/i); assert.match(world.sent[0].text, /\$1,200 last month/); assert.doesNotMatch(world.sent[0].text, /patient/i);
    await run.checkDone(given('Omar', patient)); assert.equal((await card('Omar')).pathway, 'dental');
  });
  test('someone who does both checks: the newest decides, and its own headline goes with it', async () => {
    await run.checkDone(given('Omar', patient, { headline: 'a' })); await run.checkDone(given('Omar', base, { headline: 'b' })); const lead = await card('Omar'); assert.equal((await allLeads()).length, 1); assert.equal(lead.pathway, 'general'); assert.equal(lead.check!.headline, 'b'); assert.ok(lead.tools['lost-patient-check'] && lead.tools['lost-customer-check']);
  });
  test('someone who doesn’t fit gets the three messages on day 1, then five general emails', async () => {
    await run.checkDone(given('Yusuf', small)); let lead = await card('Yusuf'); assert.equal(lead.group, 'learning'); assert.match(service(lead), /One-Sitting Growth Plan/); const start = Date.now(); lead = (await changeLead(lead.id, (l) => { l.may.tips = { at: new Date(start).toISOString(), wording: 'x' }; }))!;
    const seen: string[] = []; for (let d = 0; d < 40; d++) { const due = dueEmail(lead, start + d * DAY); if (due) { seen.push(`${d} ${due.mail.subject}`); assert.doesNotMatch(due.mail.body, /patient|practice/i); lead.sent[due.key] = new Date(start + d * DAY).toISOString(); } }
    assert.deepEqual(seen, ['1 Three messages to send tonight', ...([3, 5, 7, 10, 14] as const).map((d) => `${d} ${GENERAL[d].subject}`)]); assert.match(MAIL.general.mail.body, /\/win-back\)/); assert.match(MAIL.dental.mail.body, /\/win-back\/dental\)/);
  });
  test('without the tips tick, the one question on day 2 has the link, and only for them', async () => {
    await run.checkDone(given('Yusuf', small)); await run.checkDone(given('Omar', patient)); await run.checkDone(given('Huda', { ...patient, asked: 30, booked: 12, worth: 9000, speed: 'minutes', second: 18 })); const mail = async (name: string) => dueEmail(await card(name), Date.now() + 2.5 * DAY)!.mail.body;
    assert.match(await mail('Yusuf'), /\/win-back\)/); assert.match(await mail('Omar'), /\/win-back\/dental\)/); assert.doesNotMatch(await mail('Huda'), /win-back/);
  });
  test('every word Ismail sends by hand fits the business', () => {
    for (const mistake of ['late', 'one', 'list', 'none'] as const) { const all = checkFollowUps({ first: 'Nadia', came: 'about $1,200', lost: 12, mistake, pathway: 'general' }).map((m) => `${m.subject} ${m.email} ${m.whatsapp}`).join(' '); assert.doesNotMatch(all, /patient|practice|your team/i); assert.match(all, /Lost Customer Check/); assert.match(all, /lost-customer-check/); }
    for (const m of Object.values(GENERAL)) assert.doesNotMatch(`${m.subject} ${m.body}`, /[—–]|patient|practice|naira|Lagos|\$\d/i);
  });
  test('the emailed result has a button for the three messages, and only when they were offered', () => {
    const text = (a: Answers, w = general) => reportText(a, check(a), 'December', w);
    assert.match(buildEmail('lost-customer-check', 'Yusuf', text(small)).html, /href="https:\/\/www\.scalewitholaiya\.com\/win-back"/); assert.match(buildEmail('lost-patient-check', 'Omar', text(patient, dental)).html, /href="https:\/\/www\.scalewitholaiya\.com\/win-back\/dental"/);
    assert.doesNotMatch(buildEmail('lost-customer-check', 'Nadia', text(base)).html, /win-back/); assert.ok(text(small).includes(FREE_TITLE)); assert.doesNotMatch(buildEmail('prompts', 'x', FREE_TITLE).html, /win-back/);
  });
  test('the two checks count their headlines apart', async () => {
    const day = Date.parse('2027-01-13T10:00:00Z'), all = () => true; await countStep('a', 'seen', day); await countStep('a', 'seen', day, 'general'); await countStep('a', 'number', day, 'general'); const r = recordsOf(await businessDocs()); assert.deepEqual(r.checks, { '2027-01-11': { a_seen: 1, general_a_seen: 1, general_a_number: 1 } });
    const lead = { id: 'x', tools: {}, history: [], check: { at: new Date(day).toISOString(), pathway: 'general', headline: 'a', answers: base } } as unknown as Lead; assert.equal(headlinesIn([lead], r, all, all).lines[0].left, 0); const g = headlinesIn([lead], r, all, all, 'general').lines[0]; assert.deepEqual([g.seen, g.number, g.left, g.fits], [1, 1, 1, 1]);
  });
});

describe('the win-back messages', () => {
  test('three for each pathway, kind and without pressure', () => {
    for (const [p, w] of Object.entries(WIN_BACK)) {
      assert.equal(w.messages.length, 3); const all = JSON.stringify(w); assert.doesNotMatch(all, /[—–]|guarantee|discount|last chance|today only|naira|Nigeria/i); for (const m of w.messages) assert.match(m.words, p === 'dental' ? /\[your name\] at \[practice\]/ : /\[your name\] at \[business\]/);
      assert.match(w.plan.text, /\$99\.99/); assert.match(w.rule, /agreed to hear from/); if (p === 'general') assert.doesNotMatch(all, /patient|practice|dental|dentist/i);
    }
  });
  test('only a YouTube video can open on the page', () => {
    for (const good of ['https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://m.youtube.com/shorts/dQw4w9WgXcQ', ' https://youtube.com/live/dQw4w9WgXcQ?si=x ']) assert.equal(videoId(good), 'dQw4w9WgXcQ', good);
    for (const bad of ['', undefined, 'youtube', 'http://youtu.be/dQw4w9WgXcQ', 'https://youtu.be/', 'https://evil.example/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'https://youtu.be/"><script>aaa', 'javascript:alert(1)']) assert.equal(videoId(bad), undefined, String(bad));
  });
  test('he adds the link in his admin, and can take it off again', async () => {
    const link = 'https://youtu.be/dQw4w9WgXcQ'; assert.equal((await act('settings', { videoDental: link })).settings.videoDental, link); assert.equal((await act('settings', { videoGeneral: '' })).settings.videoDental, link); assert.equal((await act('settings', { videoDental: '' })).settings.videoDental, ''); await assert.rejects(act('settings', { videoGeneral: 'https://vimeo.com/1' }), /YouTube link/);
  });
  test('without a link, the page has no place for a video', () => { assert.match(read('src/components/win-back/WinBackPage.tsx'), /\{id && <section/); });
});

describe('the way in', () => {
  test('two doors, and a quiet line on the home page and in the footer', () => {
    const start = read('src/app/start/page.tsx'); assert.match(start, /\/\$\{MAIN\}/); assert.match(start, /\/\$\{OTHER\}/); assert.doesNotMatch(start, /[—–]/);
    for (const f of ['src/components/Hero.tsx', 'src/components/Footer.tsx']) assert.match(read(f), /Not a dentist\? <a href=\{`\/\$\{OTHER\}`\}[\s\S]*?>Start here<\/a>/, f);
    assert.equal(Object.keys(TRADE_NAMES).length, 8); assert.match(read('public/free-tools/lost-customer-check.html'), /The 2-Minute Lost Customer Check/);
  });
  test('the place someone came from goes through the two doors with them', () => {
    const { url } = leadsTo('tiktok', ['start'], 'https://www.scalewitholaiya.com'); assert.equal(url, 'https://www.scalewitholaiya.com/start?from=tiktok'); assert.equal(carry('/lost-customer-check', url, 'tiktok'), 'https://www.scalewitholaiya.com/lost-customer-check?from=tiktok'); assert.equal(leadsTo('instagram', ['win-back', 'dental'], 'https://x.example').url, 'https://x.example/win-back/dental?from=instagram');
  });
  test('the pages only other businesses reach have their own menu, footer and audit page, in their own words', () => {
    for (const p of ['/start', '/win-back', '/lost-customer-audit', '/shop', '/diary', '/diary/ai-on-the-streets', '/keynote', '/events', '/build-my-brand', '/privacy-policy', '/blog/how-ai-is-helping-businesses-in-the-21st-century']) assert.ok(isGeneralPage(p), p);
    for (const p of ['/', '/about', '/pricing', '/websites', '/win-back/dental', '/shop/dental', '/papers/x/y', '/admin-olaiya/leads', `/blog/${DENTAL_POSTS[0]}`, null]) assert.equal(lookOf(p), 'dental', String(p));
    assert.deepEqual(DENTAL_POSTS, dentalArticles.map((a) => a.slug)); assert.ok(DENTAL_PAGES.every((p) => !isGeneralPage(p)));
    for (const f of ['src/components/Header.tsx', 'src/components/Footer.tsx']) assert.match(read(f), /isGeneralPage\(/);
    const all = JSON.stringify(generalAudit) + read('src/app/lost-customer-audit/page.tsx'); assert.doesNotMatch(all, /[—–]|patient|practice|dental|dentist|naira|Nigeria/i);
  });
  test('each check opens the guarantee in its own words, and it is the same guarantee', () => {
    const href = (w: typeof general, a: Answers) => w.nextStep(a, check(a)).small?.href;
    assert.equal(href(general, base), '/lost-customer-audit#guarantee'); assert.match(read('src/app/lost-customer-audit/page.tsx'), /id="guarantee"/);
    assert.equal(href(dental, { ...patient, asked: 40, booked: 10, worth: 9000 }), '/pricing#audit-guarantee');
    const answer = pricingFaqs.find((q) => q.id === 'audit-guarantee')!.answer, mine = generalAudit.guarantee.join(' '); assert.ok(answer.startsWith(auditGuaranteeGeneral));
    for (const part of ['normal month', 'went quiet and never heard from you again', `less than $${AUDIT} a month`, `the full $${AUDIT} within 7 days of your report`, 'you keep the report', 'about what we find']) { assert.ok(answer.includes(part), part); assert.ok(mine.includes(part), part); }
  });
  test('the normal look has nothing of a dentist in it', () => {
    const css = read('src/app/globals.css'), mine = css.slice(css.indexOf('The normal Scale with Olaiya look'), css.indexOf('/* Reviews as a stack of cards */')); assert.match(mine, /\.desk-3d-rings/); assert.match(mine, /\.tools-3d-floor/);
    for (const f of ['src/app/start/page.tsx', 'src/app/not-found.tsx', 'src/app/keynote/page.tsx', 'src/app/events/page.tsx', 'src/app/build-my-brand/page.tsx', 'src/app/lost-customer-audit/page.tsx']) assert.doesNotMatch(read(f), /components\/dental|Smile|Tooth|Arch\b/, f);
    assert.match(read('src/components/Cursor.tsx'), /look === 'dental' && <span/); assert.match(read('src/components/Header.tsx'), /general \? '\/start' : '\/'/);
  });
});
