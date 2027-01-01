// The three websites: one price for everyone, the client discounts, and what the papers and invoices say about them. Every person here is made up.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { STAGES_OF, TESTS, type Block } from '../../src/content/papers.ts';
import { startSmall } from '../../src/content/pricing.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { KIT_DAYS, bringsBranding } from '../../src/content/brand-kits.ts';
import { SITE_PRICES, clientPrices, discountRule, freeWebsiteAnswer, offers, sitePrice, websiteFaqs } from '../../src/content/websites.ts';
import { act } from '../../src/lib/leads/admin.ts';
import { boughtHere, clientNote, dateText, floorOf, messagesFor, offOf, proposalNotes, split } from '../../src/lib/leads/deal.ts';
import { lineUp } from '../../src/lib/leads/invoice.ts';
import { draw } from '../../src/lib/leads/papers.ts';
import { clientPaper, viewPaper } from '../../src/lib/leads/paperwork.ts';
import { DAY, lagosDay } from '../../src/lib/leads/score.ts';
import { changeLead, getBilling, getLead, saveSettings } from '../../src/lib/leads/store.ts';
import type { Lead, PaperRef } from '../../src/lib/leads/types.ts';
import { fakes } from './fakes.ts';

let world: Awaited<ReturnType<typeof fakes>>;
before(async () => { world = await fakes(); });
after(() => world.close());
const today = lagosDay(Date.now()), inDays = (n: number) => lagosDay(Date.now() + n * DAY);
beforeEach(async () => {
  world.clear(); world.state.rate = { rate: 1400, date: today }; world.state.refuseEmail = 0; world.state.clash = 0;
  await saveSettings({ sales: true, sending: 'on', papers: true });
  await act('bank', { currency: 'NGN', bank: 'Made-up Bank', name: 'Scale with Olaiya Limited', number: '0123456789', again: '0123456789' });
  await act('bank', { currency: 'USD', bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', again: '000111222333', routing: '000000000' });
  await act('billing', { on: true });
  world.sent.length = 0;
});
const FROM = { ip: '203.0.113.7', agent: 'Made-up browser' };
const SIGN = { name: 'Ismail Olaiya', agree: true, by: { email: 'info@scalewitholaiya.com' } };
const flat = (blocks: Block[]) => JSON.stringify(blocks);
const toClients = () => world.sent.filter((m) => !m.to.includes('info@scalewitholaiya.com'));

async function person(currency = 'USD', name = 'Amina Bello') {
  const { id } = await act('add', { pathway: 'dental', name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, source: 'Event', contact: 'talk' }) as Lead;
  await changeLead(id, (l) => { l.stage = 'held'; l.business.name = 'Bright Rooms Cleaning'; });
  const press = async (action: string, body: object = {}) => { const got = await act(action, { id, ...body }) as Lead & { lead?: Lead }; return got.lead ?? got; };
  const now = async () => (await getLead(id))!, deal = async () => (await now()).deal!;
  /** Chooses a website, with everything its paper needs. */
  const site = async (service: string, more: object = {}) => {
    await press('deal', { service, currency, startOn: inDays(5), ...more });
    if (currency === 'NGN') await press('naira');
    await press('sheet', { sheet: { software: 20 } });
    await press('paperPlan', { client: { legal: 'Bright Rooms Cleaning Ltd', address: 'Yaba, Lagos, Nigeria', role: 'Founder' }, plan: { told: 'You run a cleaning company.', keeper: 'Bisi, your office manager', ...(service !== 'site-crm' && { ready: inDays(30), hosting: '60' }) } });
  };
  /** An earlier sale that is won and paid, or one that never got that far. */
  const bought = async (service: string, how: 'paid' | 'lost' | 'unpaid' = 'paid') => {
    await changeLead(id, (l) => {
      l.deal ??= { sheet: {}, sale: 1, past: [], followUps: 0, doubts: [], payments: [] };
      const sale = l.deal.sale;
      l.deal.past.push({ sale, service, price: SERVICES[service].price, currency: 'USD', ...(how === 'lost' && { lost: { reason: 'price', at: new Date().toISOString() } }) });
      if (how === 'paid') l.deal.payments.push({ id: `p${sale}`, key: `k${sale}`, what: service, amount: 100, currency: 'USD', sale, part: 0, service, createdAt: new Date().toISOString(), status: 'paid', tries: [], paid: { at: new Date().toISOString(), ref: 'x', amount: 100, how: 'transfer' } });
      l.deal.sale++;
    });
  };
  const ref = async (kind: string) => (await deal()).papers!.filter((p) => p.kind === kind).at(-1)! as PaperRef;
  const page = async (kind: string) => (await viewPaper(id, (await ref(kind)).key)).view as any;
  const ask = async (kind: string, b: object) => clientPaper({ card: id, key: (await ref(kind)).key, ...b }, FROM);
  const yes = async (kind: string) => ask(kind, { do: 'yes', name, hash: (await page(kind)).hash });
  return { id, name, press, now, deal, site, bought, ref, page, ask, yes };
}

describe('the prices', () => {
  test('they are the ones that were set, and every page reads the same ones', () => {
    assert.deepEqual(SITE_PRICES, { 'site-page': 150, 'site-full': 1500, 'site-crm': 5750 });
    const number = (p: string) => Number(p.replace(/[$,]/g, ''));
    for (const offer of offers) { assert.equal(number(offer.price), SERVICES[offer.key].price); assert.equal(offer.name, SERVICES[offer.key].name); }
    assert.deepEqual(startSmall.at(-1)!.prices.map((p) => number(p.price)), offers.map((o) => number(o.price)));
    assert.deepEqual(clientPrices.map((r) => r.prices.map((p) => [p.price, p.off])), [[['$1,500', 0], ['$5,750', 0]], [['$750', 50], ['$5,750', 0]], [['$750', 50], ['$4,025', 30]], [['$750', 50], ['$2,012.50', 65]]]);
    assert.equal(sitePrice('site-page', 'transformation'), 150);
  });
  test('the rule and the free page are said plainly, and the old offer is gone', () => {
    const all = JSON.stringify([websiteFaqs, startSmall, offers]);
    assert.doesNotMatch(all, /\$200\b|[Ss]imple [Ww]ebsite/);
    assert.match(discountRule, /One-Sitting Practice Plan, an audit or Monthly Care on its own doesn’t bring one/);
    assert.match(freeWebsiteAnswer, /one-page website/); assert.match(freeWebsiteAnswer, /websites we sell don’t come with one/);
    assert.ok(all.includes('$2,012.50') && all.includes('$4,025') && all.includes('$750'));
  });
});

describe('who gets the client price', () => {
  test('a workshop or a package brings it, and nothing else does', async () => {
    const want: [string, number, number][] = [['workshop-online', 750, 5750], ['workshop-person', 750, 5750], ['starter', 750, 4025], ['accelerator', 750, 4025], ['transformation', 750, 2012.5], ['session-online', 1500, 5750], ['session-person', 1500, 5750], ['audit', 1500, 5750], ['site-page', 1500, 5750], ['site-full', 1500, 5750]];
    for (const [service, full, crm] of want) {
      const c = await person('USD', `${service} Person`); await c.bought(service);
      await c.press('deal', { service: 'site-full' }); assert.equal((await c.deal()).price, full, service);
      await c.press('deal', { service: 'site-crm' }); assert.equal((await c.deal()).price, crm, service);
      await c.press('deal', { service: 'site-page' }); const d = await c.deal(); assert.deepEqual([d.price, d.offer], [150, undefined], service);
    }
  });
  test('only the biggest one counts, and only once money has arrived', async () => {
    const c = await person();
    await c.bought('transformation', 'lost'); await c.bought('accelerator', 'unpaid');
    await c.press('deal', { service: 'site-crm' }); assert.deepEqual([(await c.deal()).price, boughtHere(await c.deal())], [5750, undefined]);
    const d = await person('USD', 'Bola Ade'); await d.bought('transformation'); await d.bought('starter'); await d.bought('workshop-online');
    await d.press('deal', { service: 'site-crm' }); assert.deepEqual([(await d.deal()).price, (await d.deal()).offer!.had], [2012.5, 'transformation']);
  });
  test('Ismail can say what they bought before this card, and take it back', async () => {
    const c = await person(); await c.press('deal', { service: 'site-crm' });
    await c.press('deal', { had: 'accelerator' }); assert.deepEqual((await c.deal()).offer, { share: 30, had: 'accelerator', saved: 1725 });
    await c.press('deal', { had: '' }); assert.deepEqual([(await c.deal()).price, (await c.deal()).offer], [5750, undefined]);
    await c.press('deal', { had: 'workshop' }); assert.equal((await c.deal()).price, 5750);
    await assert.rejects(c.press('deal', { had: 'friend' }), /choose one from the list/);
    const d = await person('USD', 'Bola Ade'); await d.bought('starter'); await d.press('deal', { service: 'site-full' });
    await d.press('deal', { had: 'none' }); assert.equal((await d.deal()).price, 1500);
  });
  test('below the client price he still has to take something out, and an audit never comes off a website', async () => {
    const c = await person(); await c.bought('starter'); await c.press('deal', { service: 'site-full', currency: 'USD' });
    assert.equal(floorOf(await c.deal()), 750);
    await assert.rejects(c.press('deal', { price: 700 }), /\$750 for this client/);
    await c.press('deal', { price: 700, why: 'The articles page' }); assert.deepEqual([offOf(await c.deal())!.list, offOf(await c.deal())!.saved], [1450, 750]);
    await c.press('deal', { price: 900 }); assert.equal((await c.deal()).leftOut, undefined); assert.equal(offOf(await c.deal())!.list, 1650);
    await assert.rejects(c.press('deal', { auditPaid: true }), /package only/);
  });
  test('another sale starts clean, and the old one keeps its own discount', async () => {
    const c = await person(); await c.bought('starter'); await c.press('deal', { service: 'site-full' });
    await changeLead(c.id, (l) => { l.stage = 'won'; }); await c.press('newSale');
    const d = await c.deal(); assert.deepEqual([d.offer, d.price, d.past.at(-1)!.offer!.share], [undefined, undefined, 50]);
  });
});

describe('the quotation', () => {
  test('every website paper fills in, in one currency, and its sums add up', async () => {
    for (const service of ['site-page', 'site-full', 'site-crm']) for (const currency of ['NGN', 'USD']) for (const had of ['', 'workshop', 'starter', 'transformation']) {
      const c = await person(currency, `${service}${currency}${had} Person`); await c.site(service, { had });
      const d = draw(await c.now()), what = `${service} ${currency} ${had}`; assert.deepEqual(d.missing, [], what);
      const all = flat(d.made.flatMap((m) => m.blocks)), sign = currency === 'NGN' ? '₦' : '$';
      assert.doesNotMatch(all, /…|undefined|NaN|\bVAT\b/, what); assert.ok(!all.includes(currency === 'NGN' ? '$' : '₦'), what); assert.match(all, /[Oo]ur whole price/);
      const deal = await c.deal(), off = offOf(deal), n = (v: string) => Math.round(Number(v.replace(/[^\d.]/g, '')) * 100);
      assert.equal(Boolean(off), service !== 'site-page' && Boolean(had) && !(service === 'site-crm' && had === 'workshop'), what);
      assert.equal(all.includes('% off, because you’ve bought'), Boolean(off), what);
      const prices = d.made[0].blocks.find((b) => b.t === 'table' && ['For', 'Your client price'].includes(b.rows[0][0])) as Extract<Block, { t: 'table' }> | undefined;
      if (prices) { const sums = prices.rows.slice(1); assert.equal(sums.slice(0, -1).reduce((t, [, v]) => t + (v.startsWith('−') ? -n(v) : n(v)), 0), n(sums.at(-1)![1]), what); }
      const parts = d.made[0].blocks.find((b) => b.t === 'table' && b.rows[0][0] === 'What you pay') as Extract<Block, { t: 'table' }> | undefined;
      assert.equal(Boolean(parts), service !== 'site-page');
      assert.equal(split(deal).reduce((t, p) => t + Math.round(p.amount * 100), 0), Math.round((currency === 'NGN' ? deal.naira!.total : deal.price!) * 100), what);
      assert.ok(all.includes(sign));
    }
  });
  test('the papers part of a card opens for every service before anything is filled in', async () => {
    for (const service of Object.keys(SERVICES)) for (const currency of ['', 'NGN', 'USD']) {
      const c = await person('USD', `${service}${currency} Person`); await c.press('deal', { service, currency });
      assert.ok(draw(await c.now()).missing.length, service);
    }
  });
  test('the full website is paid in two halves, and each invoice goes by itself at its moment', async () => {
    const c = await person(); await c.bought('workshop-online'); await c.site('site-full'); await c.press('paperSend');
    assert.match(toClients()[0].text, /The price: \$750/);
    const page = await c.page('quotation'); assert.match(page.note.join(' '), /You’ll owe \$750\.00, in two halves\. The first invoice, for \$375\.00/);
    await c.yes('quotation');
    let d = await c.deal(); const mine = () => d.payments.filter((p) => p.sale === d.sale);
    assert.deepEqual(mine().map((p) => [p.what, p.amount]), [['First half of the Website Patients Trust, with your 50% client discount', 375]]);
    const [next] = lineUp(await c.now(), await getBilling()); assert.deepEqual([next.amount, next.when, next.why, next.ready], [375, 'when they’ve checked their website', 'when you’ve checked your website, before we hand it over', undefined]);
    await assert.rejects(c.press('deal', { had: 'none' }), /gone out|agreed to a price/);
    await c.press('reached', { part: 1 }); d = await c.deal();
    assert.deepEqual(mine().map((p) => p.amount), [375, 375]);
    assert.ok((await c.now()).history.some((h) => h.text === 'They checked their website'));
  });
  test('the one-page website is one payment, and it asks for the day and the hosting', async () => {
    const c = await person('NGN'); await c.press('deal', { service: 'site-page', currency: 'NGN' }); await c.press('naira');
    assert.deepEqual(draw(await c.now()).missing, ['the day the page is ready', 'what a web address and hosting cost a year']);
    await c.site('site-page'); await c.press('paperSend'); await c.yes('quotation');
    assert.deepEqual((await c.deal()).payments.map((p) => [p.what, p.amount]), [['The One-Week Patient Page', 210_000]]);
  });
  test('the messages and notes say it too', async () => {
    const c = await person(); await c.bought('starter'); await c.site('site-full'); const lead = await c.now();
    assert.match(messagesFor(lead).quotation.email, /\$750, half before the work starts and half when you’ve checked it/);
    assert.match(proposalNotes(lead), /usual price is \$1,500\. 50% off, because you’ve bought the Never-Closed Front Desk/);
    assert.match(proposalNotes(lead), /Word file to use: none/); assert.match(clientNote(lead), /What they bought: The Website Patients Trust, \$750/);
  });
});

describe('the website with the CRM', () => {
  test('it has a proposal, an agreement and a project, and none of the words about a package', async () => {
    const c = await person(); await c.bought('accelerator'); await c.site('site-crm');
    const { made } = draw(await c.now()); assert.deepEqual(made.map((m) => m.kind), ['proposal', 'agreement']);
    const [first, agree] = made.map((m) => flat(m.blocks));
    for (const x of ['$5,750.00', '−$1,725.00', '$4,025.00', '$2,012.50', '$805.00', '$1,207.50']) assert.ok(first.includes(x), x);
    assert.doesNotMatch(first, /About the free website|For the free website|hosting for your free|voice assistant/);
    assert.match(first, /Not included\. The parts of our agreement about an assistant apply only if you add one later/);
    assert.ok(agree.includes('$5,750.00, less $1,725.00 (30% off, because you’ve bought the Never-Forget Follow-Up System), so $4,025.00. This is our whole price for the work'));
    assert.equal(made[1].blocks.filter((b) => b.t === 'h2' && /^\d+\. /.test(b.text)).length, 18);
    assert.equal(TESTS['site-crm'].length, 13); assert.deepEqual(STAGES_OF['site-crm'].map((s) => s[3]), [20, 30, 30, 20]);
  });
  test('it goes from the proposal to its project the same way as a package', async () => {
    const c = await person(); await c.site('site-crm', { had: 'transformation' }); await c.press('paperSend', SIGN); await c.yes('proposal');
    await c.ask('agreement', { do: 'code' }); const code = toClients().at(-1)!.subject.slice(0, 6);
    await c.ask('agreement', { do: 'sign', name: c.name, agree: true, ticks: {}, hash: (await c.page('agreement')).hash, code });
    let d = await c.deal(); assert.equal(d.payments[0].amount, 1006.25); assert.match(d.payments[0].bill!.lines[0].what, /^First half of the Website That Remembers Every Patient, with your 65% client discount, under our agreement of /);
    await c.press('payByHand', { pay: d.payments[0].id, on: today, amount: 1006.25 }); assert.equal((await c.now()).stage, 'won');
    await c.press('workStart'); d = await c.deal();
    assert.deepEqual([d.work!.tests.length, d.work!.answers.length, d.work!.access.some((a) => a.account.includes('assistant'))], [13, 0, false]);
    await assert.rejects(c.press('reached', { part: 1 }), /13 tests in their project haven’t passed yet/);
  });
});

describe('the free branding on a website', () => {
  test('the full price brings it, and the client price of $750 does not', async () => {
    for (const currency of ['USD', 'NGN']) {
      const c = await person(currency, `Full${currency} Person`); await c.site('site-full'); const q = flat(draw(await c.now()).made[0].blocks);
      assert.match(q, /Free branding/); assert.match(q, currency === 'USD' ? /\$600 difference/ : /difference between their prices/); assert.match(q, /The only logo we make is the one in the free branding/);
      const d = await person(currency, `Client${currency} Person`); await d.bought('workshop-online'); await d.site('site-full');
      assert.doesNotMatch(flat(draw(await d.now()).made[0].blocks), /[Ff]ree branding/);
      const e = await person(currency, `Crm${currency} Person`); await e.bought('transformation'); await e.site('site-crm');
      for (const m of draw(await e.now()).made) assert.match(flat(m.blocks), /Free branding/);
    }
  });
});

describe('selling a brand kit', () => {
  const KITS = [['brand-small', 'Small Brand Kit', 350, 'One week', 'One round'], ['brand-full', 'Full Brand Kit', 950, 'Three weeks', 'Two rounds']] as const;
  const kit = async (c: Awaited<ReturnType<typeof person>>, service: string, currency = 'USD', more: object = {}) => {
    await c.press('deal', { service, currency, startOn: inDays(5), ...more }); if (currency === 'NGN') await c.press('naira');
  };
  test('the quotation fills itself in from the start day, with the agreed price, time and rounds', async () => {
    for (const [service, name, price, time, rounds] of KITS) for (const currency of ['USD', 'NGN']) {
      const c = await person(currency, `${service}${currency} Person`); await c.press('deal', { service, currency });
      if (currency === 'NGN') await c.press('naira');
      assert.deepEqual(draw(await c.now()).missing, ['the day the kit is ready'], service);
      await kit(c, service, currency); const lead = await c.now(), d = draw(lead), all = flat(d.made[0].blocks);
      assert.deepEqual([d.missing, d.kind, d.made.length, lead.deal!.price], [[], 'quotation', 1, price], service);
      for (const w of [name, `${time}, once your first payment`, `${rounds}. A round is one list`, 'First half', 'Before the work starts', 'When you’ve checked your brand kit, before we hand it over', dateText(inDays(5 + KIT_DAYS[service]))]) assert.ok(all.includes(w), `${service}: ${w}`);
      assert.doesNotMatch(all, /…|undefined|NaN|your website|Web address/, service); assert.ok(!all.includes(currency === 'NGN' ? '$' : '₦'), service);
      assert.equal(split(lead.deal!).reduce((t, p) => t + p.amount, 0), currency === 'NGN' ? lead.deal!.naira!.total : price);
    }
  });
  test('a kit never brings the free kit, the free website or a website discount', async () => {
    for (const [service] of KITS) {
      assert.equal(bringsBranding(service, 5000), false);
      const c = await person('USD', `${service} Person`); await kit(c, service, 'USD', { price: 1500 });
      assert.doesNotMatch(flat(draw(await c.now()).made[0].blocks), /[Ff]ree (branding|website)|gift/);
      const d = await person('USD', `${service}before Person`); await d.bought(service); assert.equal(boughtHere((await d.now()).deal!), undefined);
      await d.press('deal', { service: 'site-full' }); assert.equal((await d.deal()).price, 1500);
    }
  });
  test('half goes on their yes, and the other half once they have checked the kit', async () => {
    for (const [service, name, price] of KITS) {
      const c = await person('USD', `${service}buyer Person`); await kit(c, service); await c.press('paperSend');
      const note = (await c.page('quotation')).note.join(' ');
      assert.match(note, /in two halves[\s\S]*comes when you’ve checked your brand kit\./); assert.match(note, /first logo ideas, there’s normally no refund of the first half/);
      await c.yes('quotation'); const mine = async () => { const d = await c.deal(); return d.payments.filter((p) => p.sale === d.sale).map((p) => [p.what, p.amount]); };
      assert.deepEqual(await mine(), [[`First half of ${name}`, price / 2]]);
      const [next] = lineUp(await c.now(), await getBilling()); assert.deepEqual([next.amount, next.when, next.why, next.ready], [price / 2, 'when they’ve checked their brand kit', 'when you’ve checked your brand kit, before we hand it over', undefined]);
      await c.press('reached', { part: 1 }); assert.equal((await mine()).length, 2);
      assert.ok((await c.now()).history.some((h) => h.text === 'They checked their brand kit'));
      assert.match(messagesFor(await c.now()).quotation.email, /half before the work starts and half when you’ve checked it/);
    }
  });
  test('someone with the free small kit pays the $600 difference for the full one', async () => {
    const c = await person(); await kit(c, 'brand-full'); await assert.rejects(c.press('deal', { price: 600 }), /\$950/);
    await c.press('deal', { price: 600, why: 'The Small Brand Kit, which is your gift' });
    const all = flat(draw(await c.now()).made[0].blocks); assert.match(all, /Left out, to bring the price down:\*\* The Small Brand Kit, which is your gift/); assert.match(all, /\$300\.00/);
  });
});
