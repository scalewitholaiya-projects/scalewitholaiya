import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inviteRequest } from '../src/offer/data.v1.ts';
import { button, h1, lowContrast, open, skip } from './browser.ts';

const pick = async (page: any, values: Record<string, string>) => { for (const [n, v] of Object.entries(values)) await page.locator(`input[name="${n}"][value="${v}"]`).check(); };
const type = async (page: any, values: Record<string, string>) => { for (const [id, v] of Object.entries(values)) await page.locator(`[id="${id}"]`).fill(v); };
const choose = async (page: any, values: Record<string, string>) => { for (const [id, v] of Object.entries(values)) await page.locator(`[id="${id}"]`).selectOption(v); };
const next = (page: any) => button(page, 'Continue').click();
const visit = (page: any, path: string) => page.evaluate((p: string) => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, `/offer${path}`);
const saved = async (page: any, name: string) => (await Promise.all([page.waitForEvent('download'), button(page, name).click()]))[0];

async function express(page: any, base: string, item = 'Desks and floors') {
  await page.goto(`${base}/offer`);
  await button(page, 'Use the long version').click();
  await type(page, { label: 'office cleaning' }); await pick(page, { kindOf: 'service', trade: 'clean', where: 'theirs', q02: 'hesitate' }); await next(page);
  await type(page, { q03: 'small teams' }); await pick(page, { q04: 'busy', q05: 'several' }); await next(page);
  await type(page, { q06: 'walk into a clean office every Monday' }); await pick(page, { q07: 'worry', personalUse: 'keep', q08: 'item' }); await next(page);
  await type(page, { item1: item }); await pick(page, { q16: 'fixed' }); await type(page, { currency: 'NGN', price: '80000' }); await choose(page, { unit: 'session' });
  await button(page, 'Show my first draft').click();
  assert.equal(await h1(page), 'Here’s your offer so far');
}
/** The eight screens after the first draft. */
async function stronger(page: any, name = 'Office Cleaning') {
  await button(page, 'Make it hard to refuse').click();
  await pick(page, { cr1: '3', cr2: '3', cr3: '3', cr4: '2', core: 'none' }); await next(page);
  await pick(page, { problems: 'clean-0' }); await next(page);
  await pick(page, { ideas: 'clean-0.0' }); await next(page);
  await pick(page, { q09: 'nothing', q10: 'trust', q21: 'sample' }); await type(page, { step1: 'look round your office', step2: 'agree a checklist' }); await next(page);
  await pick(page, { start: 'agreed', q19: 'nothing' });
  await type(page, { q11: 'a full clean of one room', q11N: '2' }); await choose(page, { q11U: 'working days' });
  await pick(page, { q12: 'agreed', q13: 'nothing' }); await next(page);
  await pick(page, { q15: 'materials', extraPay: 'no', pay: 'before', idea: 'later', q17: 'discuss' }); await next(page);
  await pick(page, { kind: 'none', sc: 'nothing', ur: 'nothing' }); await next(page);
  await type(page, { title: name });
  await button(page, 'Show my offer').click();
  assert.equal(await h1(page), 'Read it like a customer');
}
const agree = async (page: any) => { await page.locator('#agree').check(); await button(page, 'Yes, this is my offer').click(); assert.equal(await h1(page), 'Your offer is ready'); };

describe('offer builder journey', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('four quick screens, a draft, a stronger offer, a yes and a PDF; works offline; nothing sent or stored', async (t) => {
    const { page, errors, requests, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    await page.evaluate(() => document.fonts.ready);
    const began = performance.now();
    await express(page, site.base);
    t.diagnostic(`first draft after ${Math.round(performance.now() - began)} ms of automatic clicks`);
    assert.match(await page.locator('.draft-mark').innerText(), /DRAFT/);
    assert.match(await page.locator('#strength').innerText(), /0 to 100 out of 100[\s\S]*Not a prediction of sales/);
    assert.equal(await page.locator('.dots').count() > 0, true, 'the next step is only a dotted preview');
    const loaded = requests.length;
    await context.setOffline(true);
    await stronger(page);
    assert.ok(await button(page, 'Yes, this is my offer').isVisible(), await page.locator('main').innerText().then((x: string) => x.slice(0, 1500)));
    assert.equal(await page.locator('#kit').count(), 0, 'no messages before the yes');
    await button(page, 'Yes, this is my offer').click();
    assert.match(await page.locator('#agree-error').innerText(), /tick the box/);
    await agree(page);
    const clicked = performance.now(), pdf = await saved(page, 'Save');
    const took = performance.now() - clicked;
    t.diagnostic(`PDF saved ${Math.round(took)} ms after the click, ${Math.round(performance.now() - began)} ms after the start`);
    assert.ok(took < 3000);
    assert.match(pdf.suggestedFilename(), /^offer-office-cleaning-\d{4}-\d\d-\d\d\.pdf$/);
    assert.match(readFileSync(await pdf.path(), 'latin1'), /^%PDF-1\.7/);
    assert.deepEqual(requests.slice(loaded).filter((u) => !/\.svg$/.test(u) && !u.endsWith('/api/lead')), []);
    assert.ok(requests.every((u) => u.startsWith(site.base)));
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage).filter((k) => k !== 'swo-details').length, sessionStorage.length, document.cookie, location.search, location.hash]), [0, 0, '', '', '']);
    await context.setOffline(false);
    page.on('dialog', (d: any) => d.accept());
    await page.reload();
    assert.equal(await h1(page), 'There’s nothing here yet');
    assert.deepEqual(errors.filter((x) => !/ERR_INTERNET_DISCONNECTED/.test(x)), []);
    await context.close();
  });

  test('pasted words: nothing is filled in until it’s tapped, and two different answers are the visitor’s choice', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    await button(page, 'Use the long version').click();
    await type(page, { q01: 'We offer custom CRM optimisation for $1,200. Call 0803 555 0199. <img src=x onerror=alert(1)>' });
    assert.equal(await page.locator('.chip[aria-pressed=true]').count(), 0);
    assert.equal(await page.locator('#label').inputValue(), '');
    assert.ok(await page.locator('#found mark').count() > 0, 'shows where each idea came from');
    assert.equal(await page.locator('main img').count(), 0, 'typed text never becomes page code');
    await button(page, 'Take it out').click();
    assert.doesNotMatch(await page.locator('#q01').inputValue(), /0803/);
    await type(page, { label: 'something else' });
    await page.locator('[data-found=label]').click();
    await page.getByRole('button', { name: /^Keep “something else”/ }).click();
    assert.equal(await page.locator('#label').inputValue(), 'something else');
    await page.locator('[data-found=price]').click();
    assert.equal(await page.locator('[data-found=price]').getAttribute('aria-pressed'), 'true');
    await context.close();
  });

  test('editing: a made-up number blocks sharing with a reason, and changing the price asks for a new yes', async () => {
    const { page, errors, context } = await site.visitor({ permissions: ['clipboard-read', 'clipboard-write'] });
    await express(page, site.base);
    await stronger(page);
    await agree(page);
    await button(page, 'Change what they can do').click();
    await type(page, { 'line-text': 'You save 40% of admin time.' });
    await button(page, 'Save these words').click();
    assert.match(await page.locator('.problem').first().innerText(), /can’t go out yet/);
    assert.equal(await page.locator('#kit, #agree').count(), 0);
    assert.equal((await saved(page, 'Save')).suggestedFilename().startsWith('draft-'), true);
    await button(page, 'Copy as plain text').click();
    assert.match(await page.locator('dialog').innerText(), /Say yes to your offer first/);
    await button(page, 'Close').click();
    await button(page, 'Go back to our words').first().click();
    await agree(page);
    await visit(page, '/build/4');
    await type(page, { price: '90000' });
    await button(page, 'Show my first draft').click();
    await visit(page, '/preview');
    assert.equal(await h1(page), 'Read it like a customer', 'the old yes has ended');
    assert.match(await page.locator('.offer').innerText(), /NGN 90,000/);
    await agree(page);
    await page.locator('.kit summary').first().click();
    await button(page, 'Copy WhatsApp message').click();
    await page.getByText('Copied. Nothing was sent.').first().waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /\*Office Cleaning\*[\s\S]*NGN 90,000/);
    assert.match((await saved(page, 'Save all the words as one file')).suggestedFilename(), /^offer-words-.*\.txt$/);
    await page.locator('#sources summary').click();
    assert.match(await page.locator('#sources').innerText(), /Your answer in “/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('checking an offer already in use: problems and strength come before any rewrite, and the old words are kept', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    await button(page, 'Check an offer I already use').click();
    await type(page, { 'review-text': 'Was ₦100,000, now ₦80,000. Only 3 spots left. Money-back guarantee.' });
    assert.equal(await page.locator('#review-out .priorities li').count() >= 3, true);
    await pick(page, { 'before-O1': 'no' });
    assert.match(await page.locator('#review-out').innerText(), /0 to 75 out of 100/);
    await button(page, 'Make it better').click();
    assert.match(await page.locator('#q01').inputValue(), /Money-back/);
    await type(page, { label: 'office cleaning' }); await pick(page, { kindOf: 'service', trade: 'clean', where: 'theirs', q02: 'unsure' }); await next(page);
    assert.match(page.url(), /\/build\/2$/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('every deeper topic opens, saves and explains itself; a full row of answers changes the offer', async () => {
    const { page, errors, context } = await site.visitor();
    await express(page, site.base);
    await visit(page, '/refine');
    const topics = await page.locator('.menu .link').evaluateAll((all: Element[]) => all.map((x) => x.getAttribute('aria-label')!));
    assert.equal(topics.length, 19);
    for (const name of topics) {
      await button(page, name).click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name);
      await button(page, 'Save my answers').click();
      assert.equal(await page.evaluate(() => document.activeElement!.id), 'outcome', name);
      assert.doesNotMatch(await page.locator('main').innerText(), /undefined|NaN|null|\[object/, name);
      await button(page, 'Improve something else').click();
    }
    assert.equal(await page.locator('.menu .status').count(), 19);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('a draft file: saved with a warning, opened by someone else’s page, and needs a fresh yes; two visitors never mix', async () => {
    const one = await site.visitor(), two = await site.visitor();
    await express(one.page, site.base, 'Only for visitor one');
    await button(one.page, 'Save my draft for later').click();
    assert.match(await one.page.locator('dialog').innerText(), /private notes/);
    const file = await saved(one.page, 'Save my draft');
    await two.page.goto(`${site.base}/offer/draft`);
    assert.equal(await h1(two.page), 'There’s nothing here yet');
    assert.doesNotMatch(await two.page.locator('body').innerText(), /visitor one/);
    await button(two.page, 'Open a saved draft').click();
    await two.page.locator('#draft-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    await two.page.getByText('This isn’t a draft saved from this page.').waitFor();
    await two.page.locator('#draft-file').setInputFiles(await file.path());
    await two.page.getByText('Only for visitor one').first().waitFor();
    assert.match(await two.page.locator('.notice').innerText(), /say yes again/);
    await one.context.close();
    await two.context.close();
  });

  test('example: labelled, five buttons, private report, no booking, and it never becomes the visitor’s answers', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    await button(page, 'See an example first').click();
    assert.match(await page.locator('.sample-banner').innerText(), /made-up example/);
    assert.equal(await page.locator('.invite button, #email-result').count(), 0);
    for (const b of ['Save', 'Print', 'Copy as plain text', 'Edit my answers', 'Start again']) assert.equal(await button(page, b).count(), 1, b);
    await button(page, 'See my private report').click();
    assert.match(await page.locator('main').innerText(), /PRIVATE[\s\S]*USD 784\.50/);
    assert.match((await saved(page, 'Save')).suggestedFilename(), /^private-strategy-report-/);
    await button(page, 'Use my own business').click();
    await button(page, 'Use the long version').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.equal(await page.locator('#label').inputValue(), '');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('print, WhatsApp words without the offer, no email form, and starting again', async () => {
    const { page, errors, context } = await site.visitor();
    await express(page, site.base);
    await stronger(page);
    await page.evaluate(() => { (window as any).printed = 0; window.print = () => { (window as any).printed++; }; });
    await button(page, 'Print').click();
    assert.equal(await page.evaluate(() => (window as any).printed), 1);
    // The link is read, never opened, so no one is contacted.
    await button(page, 'Message Ismail on WhatsApp').click();
    const link = new URL(await page.getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href'));
    assert.deepEqual([link.origin + link.pathname, [...link.searchParams]], ['https://wa.me/2348100985574', [['text', inviteRequest]]]);
    await page.keyboard.press('Escape');
    // Until email sending is connected, the site must not ask for an address.
    assert.equal(await page.locator('#email-result, input[type=email]').count(), 0);
    await button(page, 'Start again').click();
    await button(page, 'Clear and start again').click();
    await button(page, 'Use the long version').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  for (const width of [360, 768, 1440]) {
    test(`no sideways scrolling and readable contrast at ${width}px, even with very long words`, async () => {
      const { page, context } = await site.visitor({ viewport: { width, height: 800 } });
      const look = async (where: string) => {
        await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows at ${width}`);
        // A box can also spill out of its own card without moving the page.
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main :is(input, select, textarea, .chip)')].filter((x) => { const card = x.closest('fieldset, .card, .question'); return card && x.offsetParent && x.getBoundingClientRect().right > card.getBoundingClientRect().right + 1; }).map((x) => x.id || x.textContent)), [], where);
        assert.deepEqual(await page.evaluate(lowContrast), [], where);
      };
      await page.goto(`${site.base}/offer`);
      await look('landing');
      await button(page, 'Use the long version').click();
      await next(page);
      await look('first screen with errors');
      await type(page, { q01: `${'w'.repeat(90)} for small teams from $500/month + setup. Includes ${'z'.repeat(60)}. Done in 3 days.` });
      await look('found words');
      await express(page, site.base, 'w'.repeat(100)).catch(async () => { page.on('dialog', (d: any) => d.accept()); await page.goto('about:blank'); await express(page, site.base, 'w'.repeat(100)); });
      await look('draft');
      await stronger(page);
      await look('preview');
      await agree(page);
      await look('approved, with messages');
      await visit(page, '/refine'); await look('menu');
      await visit(page, '/report'); await look('report');
      for (let n = 4; n <= 12; n++) { await visit(page, `/build/${n}`); await look(`screen ${n}`); }
      await visit(page, '/review'); await look('review');
      await page.goto('about:blank').catch(() => {});
      await page.goto(`${site.base}/offer`); await button(page, 'See an example first').click();
      for (const m of ['buyers', 'costs', 'work', 'levels', 'fixes', 'proof', 'remedy', 'name']) { await visit(page, `/refine/${m}`); await look(m); }
      await context.close();
    });
  }

  test('prints a clean offer of two pages at most, without our logo, and pictures stay still and in frame when motion is reduced', async () => {
    const { page, context } = await site.visitor({ reducedMotion: 'reduce' });
    const inFrame = async (where: string) => {
      for (const b of await page.locator('.scene button').all()) {
        await b.click();
        const outside = await page.locator('.scene svg').first().evaluate((svg: SVGElement) => { const box = svg.getBoundingClientRect(); return [...svg.querySelectorAll('.move')].filter((g) => { const r = g.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1); }).length; });
        assert.equal(outside, 0, `${where}: ${await b.innerText()}`);
      }
    };
    await page.goto(`${site.base}/offer`);
    await page.waitForTimeout(3000);
    assert.equal(await page.locator('svg.after').count(), 0, 'nothing plays by itself');
    await inFrame('landing');
    await express(page, site.base);
    for (const p of ['build/1', 'build/2', 'build/3', 'build/4', 'build/5', 'build/6', 'build/7', 'build/8', 'build/9', 'build/10', 'build/11', 'build/12', 'refine']) { await visit(page, `/${p}`); await inFrame(p); }
    page.on('dialog', (d: any) => d.accept());
    await page.goto(`${site.base}/offer`);
    await button(page, 'See an example first').click();
    const printed = Buffer.from(await page.pdf({ format: 'A4' })).toString('latin1');
    assert.ok(printed.match(/\/Type \/Page\b(?!s)/g)!.length <= 2);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('button:visible, input:visible, .site:visible, footer:visible, .invite:visible, #strength:visible').count(), 0, 'the customer’s page has no notes and no logo of ours');
    await context.close();
  });

  test('keyboard only: from the first page to a draft, with errors that take you to the box', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    const tabTo = async (selector: string) => { for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await page.evaluate((s: string) => document.activeElement!.matches(s), selector)) return; } assert.fail(`could not reach ${selector} with Tab`); };
    const go = async () => { await tabTo('button.primary'); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H1'); };
    const write = async (id: string, text: string) => { await tabTo(`#${id}`); await page.keyboard.type(text); };
    const mark = async (n: string) => { await tabTo(`[name="${n}"]`); await page.keyboard.press('Space'); };
    await button(page, 'Use the long version').focus();
    await page.keyboard.press('Enter');
    await tabTo('button.primary');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement!.id), 'label', 'the first problem gets the focus');
    await page.keyboard.type('office cleaning'); await mark('kindOf'); await mark('trade'); await mark('where'); await mark('q02'); await go();
    await write('q03', 'small teams'); await mark('q04'); await mark('q05'); await go();
    await write('q06', 'walk into a clean office'); await mark('q07');
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).name), 'q07', 'the place is kept when new questions appear');
    await mark('personalUse'); await mark('q08'); await go();
    await write('item1', 'Desks'); await mark('q16'); await write('currency', 'NGN'); await write('price', '80000'); await tabTo('#unit'); await page.keyboard.press('ArrowDown'); await go();
    assert.equal(await h1(page), 'Here’s your offer so far');
    await context.close();
  });

  test('a product, not a service: its own questions, no start date, and a promise built from what buyers are tired of', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    await button(page, 'Use the long version').click();
    await type(page, { label: 'handmade shoes' }); await pick(page, { kindOf: 'product' });
    assert.equal(await page.locator('[name=where]').count(), 0, 'a product isn’t asked where the service happens');
    await pick(page, { trade: 'shop', made: 'order', gets: 'door' }); await type(page, { delivN: '5' }); await choose(page, { delivU: 'working days' }); await pick(page, { q02: 'hesitate' }); await next(page);
    // A wide answer gets one friendly question. It's never forced.
    await type(page, { q03: 'women' }); await pick(page, { q04: 'other', q05: 'several' }); await next(page);
    assert.match(await page.locator('#nudge-q03').innerText(), /big crowd/);
    await page.locator('#nudge-q03 .chip').first().click();
    assert.match(await page.locator('#q03').inputValue(), /^women who/);
    await next(page);
    await type(page, { q06: 'be happy' }); await pick(page, { q07: 'proud', personalUse: 'keep', q08: 'item' }); await next(page);
    assert.match(await page.locator('#nudge-q06').innerText(), /could be about anyone/);
    await next(page);
    assert.match(page.url(), /build\/4$/, 'pressing again keeps their own words');
    await visit(page, '/build/3'); await page.locator('.suggest .chip').first().click(); await next(page);
    await type(page, { item1: 'One pair of leather shoes' }); await pick(page, { q16: 'fixed' }); await type(page, { currency: 'GBP', price: '120' }); await choose(page, { unit: 'item' });
    await button(page, 'Show my first draft').click();
    await button(page, 'Make it hard to refuse').click();
    assert.ok(await page.locator('.facts a[target=_blank]').count() > 0, 'market facts link to their source');
    await next(page);
    assert.match(await page.locator('#crowd-error').innerText(), /answer all four/);
    await pick(page, { cr1: '3', cr2: '3', cr3: '1', cr4: '1', core: 'none' });
    assert.match(await page.locator('#field-crowd').innerText(), /weak spot/);
    await next(page);
    await pick(page, { problems: 'shop-0' }); await page.locator('#field-evenIf .chip').first().click(); await next(page);
    await pick(page, { ideas: 'shop-0.0' }); await page.locator('[name=ideas][value="shop-0.1"]').check();
    await type(page, { own1: 'A pen with our name on it' });
    await choose(page, { 'love-own1': 'bit' });
    assert.match(await page.locator('.bin.small').innerText(), /pen/, 'a cheap thing nobody loves is set aside');
    await next(page);
    await pick(page, { q09: 'sample', q10: 'risk' }); await next(page);
    assert.equal(await page.locator('[name=start], [name=q12]').count(), 0);
    await pick(page, { q13: 'nothing' }); await next(page);
    await pick(page, { q15: 'none', extraPay: 'no', pay: 'before', idea: 'later', q17: 'order' }); await next(page);
    await page.locator('[name=bonus]').first().check(); await pick(page, { kind: 'swap' });
    assert.equal(await page.locator('[name=safety][value=lock]').count(), 0, 'no monthly promise for a one-off price');
    await page.locator('[name=safety][value=life]').check();
    await page.locator('.suggest .chip').first().click();
    await type(page, { windowN: '14', replyN: '3' }); await choose(page, { windowU: 'calendar days', replyU: 'working days' }); await pick(page, { pledgeOk: 'yes', sc: 'stock', ur: 'nothing' });
    await type(page, { scTotal: '40', scBooked: '12', scPeriod: 'March 2027' }); await next(page);
    const names = await page.locator('#field-title .chip').allInnerTexts();
    assert.ok(names.length >= 4 && names[0] !== 'Handmade Shoes', names.join());
    await page.locator('#part-goal').selectOption({ index: 1 });
    assert.equal(await button(page, 'Use this name').isDisabled(), true, 'one part isn’t a name yet');
    await page.locator('#part-shape').selectOption({ index: 1 });
    await button(page, 'Use this name').click();
    assert.equal(await page.locator('#title').inputValue(), 'The Perfect Fit Box');
    await page.locator('#field-title .chip').first().click();
    assert.match(await page.locator('#field-title').innerText(), /Why it works/);
    await button(page, 'Show my offer').click();
    const offer = await page.locator('.offer').innerText();
    for (const want of [names[0], /5 working days/, /Bonus: /, /within 14 days/, /40/, /GBP 120/, /even if you’re between sizes/, /swap it for another one/, /ever breaks in normal use/]) assert.match(offer, want instanceof RegExp ? want : new RegExp(want));
    assert.doesNotMatch(offer, /\bpen\b|^For women/im);
    await agree(page);
    assert.match(await page.locator('#gains').innerText(), /You came with[\s\S]*handmade shoes[\s\S]*You’re leaving with/);
    assert.ok(offer.indexOf('GBP 120') < offer.indexOf('Bonus: '), 'the price comes first, then the gifts');
    assert.ok(await page.locator('#posts .kit').count() >= 10);
    assert.equal(await page.locator('#refresh li').count(), 6);
    assert.ok(await page.locator('#lines dt').count() >= 8, 'plenty of first lines');
    await page.locator('#moves summary').first().click();
    assert.match(await page.locator('#moves').innerText(), /Less money, smaller job/);
    await page.locator('#my-words').fill('We are passionate about quality service. Contact us today!');
    await button(page, 'Check my words').click();
    assert.match(await page.locator('#word-notes').innerText(), /praise yourself/);
    await button(page, 'Check my words').click();
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('direct links start fresh, and unfinished ones go to the first gap', async () => {
    const { page, context } = await site.visitor();
    for (const path of ['draft', 'preview', 'build/3', 'refine/costs', 'report', 'review', 'anything']) { await page.goto(`${site.base}/offer/${path}`); assert.equal(await h1(page), 'There’s nothing here yet', path); }
    await button(page, 'Use the long version').click();
    await visit(page, '/report');
    assert.match(page.url(), /\/build\/1$/);
    await context.close();
  });
});
