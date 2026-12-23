// Walks the short way in a real browser, on this computer only.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { button, h1, lowContrast, open, skip } from './browser.ts';

const NEW = 'I don’t have an offer yet', OWN = 'People already pay me';
const start = async (page: any, base: string, name: string) => { await page.goto(`${base}/offer`); await page.locator('.route', { hasText: name }).click(); };
const tap = (page: any, name: string, value: string) => page.locator(`input[name="${name}"][value="${value}"]`).check();
const carryOn = (page: any) => button(page, 'That’s me, carry on').click();
async function short(page: any, base: string, words = 'I braid hair at home for working women') {
  await start(page, base, NEW);
  await page.locator('#q01').fill(words); await carryOn(page);
  await page.locator('.pick').nth(1).click();
  await page.locator('[name=problems]').first().check(); await button(page, 'Continue').click();
  await page.locator('#price').fill('25,000'); await page.locator('#currency').fill('NGN'); await tap(page, 'q05', 'none'); await button(page, 'Build my offers').click();
  await page.locator('#ready button').first().click();
  await tap(page, 'pledgeOk', 'yes'); await tap(page, 'pay', 'after'); await tap(page, 'extraPay', 'no'); await button(page, 'Show my offer').click();
  assert.equal(await h1(page), 'Read it like a customer');
}
const agree = async (page: any) => { await page.locator('#agree').check(); await button(page, 'Yes, this is my offer').click(); assert.equal(await h1(page), 'Your offer is ready'); };

describe('the short way', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('no offer yet: one line typed, a few taps, a whole offer and a seven-page roadmap; nothing sent or stored', async (t) => {
    const { page, errors, requests, context } = await site.visitor();
    await page.goto(`${site.base}/offer`);
    await page.evaluate(() => { (window as any).acts = { typed: new Set(), taps: 0 }; addEventListener('input', (e) => { const x = e.target as HTMLInputElement; if (x.matches('textarea, input[type=text]')) (window as any).acts.typed.add(x.id); }, true); addEventListener('click', (e) => { if (e.isTrusted && (e.target as HTMLElement).closest('button, label, input')) (window as any).acts.taps++; }, true); });
    await page.locator('.route').first().click();
    await page.locator('#q01').fill('I braid hair at home for working women');
    assert.match(await page.locator('#kinds').innerText(), /We think this is you[\s\S]*braids, wigs/);
    await carryOn(page);
    assert.match(await page.locator('#who').innerText(), /edges were damaged/, 'people who really buy this');
    await page.locator('.pick').nth(1).click();
    assert.match(await page.locator('#field-problems').innerText(), /so tight, I couldn’t sleep/, 'worries about hair, not about something else');
    await page.locator('[name=problems]').nth(1).check(); await button(page, 'Continue').click();
    await page.locator('#price').fill('25,000'); await page.locator('#currency').fill('NGN'); await tap(page, 'q05', 'none'); await button(page, 'Build my offers').click();
    assert.equal(await page.locator('#ready li.card').count(), 3);
    const first = await page.locator('#ready h2').allInnerTexts();
    await button(page, 'Show me three more').click();
    assert.equal((await page.locator('#ready h2').allInnerTexts()).some((x: string) => first.includes(x)), false);
    await button(page, 'Show me three more').click();
    await page.locator('#ready button').first().click();
    await page.locator('.options input[type=checkbox]').first().uncheck();
    await tap(page, 'pledgeOk', 'yes'); await tap(page, 'pay', 'after'); await tap(page, 'extraPay', 'no'); await button(page, 'Show my offer').click();
    const acts = await page.evaluate(() => ({ typed: [...(window as any).acts.typed], taps: (window as any).acts.taps }));
    t.diagnostic(`typed in ${acts.typed.join(', ')}; ${acts.taps} taps in all`);
    assert.deepEqual(acts.typed, ['q01', 'price', 'currency']);
    assert.ok(acts.taps <= 22);
    const offer = await page.locator('.offer').innerText();
    assert.match(offer, /Wake Up, Hair Done[\s\S]*NGN 25,000/);
    assert.doesNotMatch(offer, /I braid hair at home/);
    assert.match(await page.locator('#level').innerText(), /level 1 of 5/i);
    await button(page, 'Show me what to do next').click();
    assert.match(await h1(page), /Level 1: The Idea/);
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save my roadmap').click()]);
    assert.match(file.suggestedFilename(), /^offer-roadmap-.*\.pdf$/);
    assert.equal(readFileSync(await file.path(), 'latin1').match(/\/Type \/Page\b(?!s)/g)!.length, 7);
    for (const b of ['Save', 'Print', 'Copy as plain text', 'Edit my answers', 'Start again']) assert.equal(await button(page, b).count(), 1, b);
    await button(page, 'Back to my offer').click();
    await agree(page);
    assert.ok(await page.locator('#kit .kit').count() >= 11);
    assert.ok(requests.every((u) => u.startsWith(site.base)));
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage).filter((k) => k !== 'swo-details').length, sessionStorage.length, document.cookie, location.search]), [0, 0, '', '']);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('already paid: reads the price and parts from what they paste, and places them on the map', async () => {
    const { page, errors, context } = await site.visitor();
    await start(page, site.base, OWN);
    assert.equal(await h1(page), 'Show us what you have');
    await page.locator('#q01').fill('We clean offices for small teams from £80 a week. Includes desks, bins and kitchen.'); await carryOn(page);
    assert.match(await page.locator('.pick').first().innerText(), /small teams/i);
    await page.locator('.pick').nth(1).click();
    await button(page, 'You choose for me').click();
    assert.deepEqual([await page.locator('#price').inputValue(), await page.locator('#currency').inputValue(), await page.locator('#unit').inputValue()], ['80', 'GBP', 'week']);
    await tap(page, 'q05', 'several');
    await button(page, 'Build my offers').click();
    assert.match(await page.locator('#yesRate-error').innerText(), /guess is fine/);
    await tap(page, 'yesRate', '8'); await tap(page, 'headache', 'full'); await button(page, 'Build my offers').click();
    await page.locator('#ready button').nth(1).click();
    await tap(page, 'pledgeOk', 'no'); await tap(page, 'pay', 'period'); await tap(page, 'extraPay', 'no'); await button(page, 'Show my offer').click();
    const offer = await page.locator('.offer').innerText();
    assert.match(offer, /Desks[\s\S]*GBP 80 a week/);
    assert.doesNotMatch(offer, /Our promise to you/, 'a promise they can’t keep stays off');
    assert.match(await page.locator('#level').innerText(), /level 5 of 5/i);
    // Changing the price goes straight back to the offer.
    await page.locator('#sources summary').click();
    await page.getByRole('button', { name: /^Change the answer behind: GBP 80/ }).click();
    await page.locator('#price').fill('90'); await button(page, 'Save and go back').click();
    assert.match(await page.locator('.offer').innerText(), /GBP 90/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('a line is changed with a tap, another offer can be tried, and the old yes ends', async () => {
    const { page, errors, context } = await site.visitor();
    await short(page, site.base);
    await agree(page);
    await button(page, 'Change the first line').click();
    const idea = await page.locator('.editing .chip').first().innerText();
    await page.locator('.editing .chip').first().click(); await button(page, 'Save these words').click();
    assert.ok((await page.locator('.offer .headline').innerText()).includes(idea));
    assert.equal(await h1(page), 'Read it like a customer');
    await button(page, 'Try a different one').click();
    await page.locator('#ready button').nth(2).click();
    assert.equal(await h1(page), 'Is this true for you?');
    await tap(page, 'pledgeOk', 'yes'); await button(page, 'Show my offer').click();
    assert.match(await page.locator('.offer').innerText(), /The Look-Twice Style/);
    // The longer questions are still there, already filled in with ideas that fit.
    await page.evaluate(() => { history.pushState(null, '', '/offer/build/6'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.match(await page.locator('main').innerText(), /salon chair|sat there all day/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('work we don’t know, a product, and skipping ahead: it asks, and never gets stuck', async () => {
    const { page, errors, context } = await site.visitor();
    await start(page, site.base, NEW);
    await page.evaluate(() => { history.pushState(null, '', '/offer/preview'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.match(page.url(), /quick\/1$/);
    await carryOn(page);
    assert.match(await page.locator('#q01-error').innerText(), /One line is enough/);
    await page.locator('#q01').fill('I sharpen ice skates'); await carryOn(page);
    assert.match(await page.locator('#q01-error').innerText(), /closest/);
    await page.locator('#kind-list').selectOption('other'); await page.locator('#label').fill('Skate sharpening'); await carryOn(page);
    await page.locator('details summary', { hasText: 'Somebody else' }).click();
    await page.locator('#q03').fill('ice hockey parents'); await button(page, 'Use this').click();
    await button(page, 'Continue').click();
    assert.match(await page.locator('#problems-error').innerText(), /at least one/);
    await button(page, 'You choose for me').click();
    await page.locator('#no-price').check(); await tap(page, 'q05', 'once'); await button(page, 'Build my offers').click();
    await page.locator('#ready button').first().click();
    await button(page, 'Show my offer').click();
    assert.match(await page.locator('#pledgeOk-error').innerText(), /choose one/);
    // Now a product.
    page.on('dialog', (d: any) => d.accept());
    await start(page, site.base, NEW);
    await page.locator('#q01').fill('I sell handmade shoes'); await carryOn(page);
    await page.locator('.pick').first().click(); await button(page, 'You choose for me').click();
    await page.locator('#price').fill('60'); await tap(page, 'q05', 'none'); await button(page, 'Build my offers').click();
    assert.match(await page.locator('#gets-error').innerText(), /how they get it/);
    await tap(page, 'gets', 'door'); await page.locator('#delivN').fill('4'); await button(page, 'Build my offers').click();
    await page.locator('#ready button').first().click();
    await tap(page, 'pledgeOk', 'yes'); await tap(page, 'pay', 'before'); await tap(page, 'extraPay', 'no'); await button(page, 'Show my offer').click();
    assert.match(await page.locator('.offer').innerText(), /in your hands within 4 days[\s\S]*swap it/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  for (const width of [360, 1440]) test(`fits and reads well at ${width}px, by keyboard too`, async () => {
    const { page, context } = await site.visitor({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    const look = async (where: string) => {
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows`);
      assert.deepEqual(await page.evaluate(lowContrast), [], where);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main :is(button, input:not([type=checkbox], [type=radio]), select)')].filter((x) => x.offsetParent && !x.classList.contains('link') && x.getBoundingClientRect().height < 40).map((x) => x.id || x.textContent)), [], `${where}: easy to tap`);
    };
    await page.goto(`${site.base}/offer`); await look('landing');
    await page.locator('.route').first().focus(); await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H1');
    await page.locator('#q01').focus(); await page.keyboard.type('I bake cakes'); await look('step 1');
    await carryOn(page); await look('step 2');
    await page.locator('.pick').first().focus(); await page.keyboard.press('Enter'); await look('step 3');
    await button(page, 'You choose for me').click();
    await page.locator('#price').fill('60'); await tap(page, 'gets', 'collect'); await tap(page, 'q05', 'several'); await tap(page, 'yesRate', '3'); await tap(page, 'headache', 'quiet'); await look('step 4');
    await button(page, 'Build my offers').click(); await look('three offers');
    await page.locator('#ready button').first().click(); await look('is it true');
    await tap(page, 'pledgeOk', 'yes'); await tap(page, 'pay', 'before'); await tap(page, 'extraPay', 'no'); await button(page, 'Show my offer').click(); await look('offer');
    await button(page, 'Show me what to do next').click(); await look('roadmap');
    assert.match(await h1(page), /Level 3/);
    await context.close();
  });

  test('the offer is only emailed once they have said yes, and without anything private', async () => {
    const { page, context } = await site.visitor();
    const mailed: any[] = [];
    await page.route('**/api/tool-result', (route: any) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: { on: true } });
      mailed.push(route.request().postDataJSON());
      return route.fulfill({ json: { sent: true } });
    });
    await short(page, site.base);
    assert.equal(await page.locator('.mail-card:visible').count(), 0);
    await agree(page);
    await button(page, 'Email me my result').click();
    await page.getByText('We’ve emailed a copy to test@example.com').waitFor();
    assert.equal(mailed.length, 1);
    assert.equal(mailed[0].tool, 'offer');
    assert.match(mailed[0].result, /25,000/);
    assert.doesNotMatch(mailed[0].result, /PRIVATE|My costs/);
    await context.close();
  });
});
