import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { button, h1, lowContrast, open, skip } from './browser.ts';

const READING = { ok: true, host: 'brightshop.com', readable: true,
  checks: { says: 'yes', next: 'no', whatsapp: 'no', proof: 'no', reach: 'yes', phone: 'yes', speed: 'unsure', safe: 'yes', google: 'no', share: 'yes' },
  seen: { headline: 'Fresh bread by seven', title: 'Bright', seconds: 2 } };

describe('website check', { skip }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site.close());

  /** Stands in for the website's own check, so no test opens a real page. */
  const answer = async (page: any, reply: object = READING) => {
    const asked: any[] = [];
    await page.route('**/api/website-check', (route: any) => { asked.push(route.request().postDataJSON()); return route.fulfill({ json: reply }); });
    return asked;
  };
  const check = async (page: any, address: string) => { await page.goto(`${site.base}/website-check`); await page.getByLabel('Your website address').fill(address); await button(page, 'Check my website').click(); };

  test('asks who they are first, says what is kept, then checks once', async () => {
    const { page, context, errors } = await site.visitor({}, true);
    const asked = await answer(page);
    const saved: any[] = [];
    await page.route('**/api/tool-lead', (route: any) => { saved.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
    await check(page, 'brightshop.com');
    assert.equal(await h1(page), 'First, tell us who you are');
    assert.equal(asked.length, 0);
    await page.getByText('We also keep its address and what we found').waitFor();
    assert.equal(await page.getByText('Your answers stay on this page').count(), 0);
    await page.getByLabel('Your name').fill('Amina'); await page.getByLabel('Your email address').fill('amina@example.com');
    await button(page, 'Start').click();
    await page.getByText('Fix these three things first').waitFor();
    assert.deepEqual(asked, [{ address: 'brightshop.com' }]);
    assert.equal(saved[0].tool, 'website-check');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('puts the most useful fixes first, and lets them correct us', async () => {
    const { page, context } = await site.visitor();
    await answer(page);
    await check(page, 'https://brightshop.com/');
    await page.locator('.priorities').waitFor();
    const fixes = () => page.locator('.priorities h3').allInnerTexts();
    assert.deepEqual(await fixes(), ['Give people one clear next step', 'Add a WhatsApp button', 'Show what real customers say']);
    await page.getByText('Fresh bread by seven').waitFor();
    await page.locator('#check-whatsapp').getByRole('button', { name: 'I do have this' }).click();
    assert.deepEqual(await fixes(), ['Give people one clear next step', 'Show what real customers say', 'Write the words Google shows']);
    assert.match(await page.locator('.big-numbers').innerText(), /6 of 10/);
    await page.locator('#check-whatsapp').getByRole('button', { name: 'Undo' }).click();
    assert.match(await page.locator('.big-numbers').innerText(), /5 of 10/);
    assert.equal(await page.locator('#check-speed button').count(), 0, '"couldn’t tell" is never counted against them');
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(file.suggestedFilename(), /^website-check-.*\.pdf$/);
    await context.close();
  });

  test('tells Ismail’s desk the address and what is missing, once', async () => {
    const { page, context } = await site.visitor();
    await answer(page);
    const told: any[] = [];
    await page.route('**/api/lead', (route: any) => { if (route.request().method() === 'GET') return route.fulfill({ json: { on: true, cards: true } }); told.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
    await check(page, 'brightshop.com');
    await page.locator('#check-whatsapp').getByRole('button').click();
    await page.getByText('Answer the questions').waitFor();
    assert.deepEqual(told, [{ kind: 'finished', tool: 'website-check', email: 'test@example.com', website: 'brightshop.com', missing: ['next', 'whatsapp', 'proof', 'google'] }]);
    await context.close();
  });

  test('explains problems in plain words and lets them try again', async () => {
    const { page, context } = await site.visitor();
    const asked = await answer(page, { ok: false, why: 'not-found' });
    await page.goto(`${site.base}/website-check`);
    for (const bad of ['', 'hello', 'me@shop.com']) { await page.getByLabel('Your website address').fill(bad); await button(page, 'Check my website').click(); assert.match(await page.locator('#address-error').innerText(), /yourbusiness\.com/); }
    assert.equal(asked.length, 0);
    await check(page, 'nosuchshop.com');
    await page.getByText('We couldn’t find that website').waitFor();
    assert.equal(await page.getByLabel('Your website address').inputValue(), 'nosuchshop.com');
    await context.close();
  });

  test('no website: goes to the offer to build one, and a check that needs no website', async () => {
    const { page, context } = await site.visitor({}, true);
    await page.goto(`${site.base}/website-check`);
    await button(page, 'I don’t have a website').click();
    assert.equal(await h1(page), 'Let’s help you build one');
    assert.equal(await page.getByRole('link', { name: 'See our websites and prices' }).getAttribute('href'), '/services/websites');
    assert.match(await page.getByRole('link', { name: /WhatsApp/ }).getAttribute('href'), /wa\.me\/2348100985574\?text=/);
    assert.equal(await page.getByRole('link', { name: 'See what last month cost me' }).getAttribute('href'), '/lost-customer-check');
    await context.close();
  });

  for (const width of [320, 1280]) test(`fits a ${width} px screen and is easy to read`, async () => {
    const { page, context, errors } = await site.visitor({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    for (const path of ['', '/no-website', 'example']) {
      if (path === 'example') { await page.goto(`${site.base}/website-check`); await button(page, 'See an example first').click(); await page.locator('.checks').waitFor(); } else await page.goto(`${site.base}/website-check${path}`);
      await page.locator('h1').waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${path} is too wide`);
      assert.deepEqual(await page.evaluate(lowContrast), [], path);
    }
    assert.deepEqual(errors, []);
    await context.close();
  });
});
