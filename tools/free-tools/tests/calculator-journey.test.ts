import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COPY } from '../src/calculator/data.v1.ts';
import { button, completeFast, h1, lowContrast, open, skip } from './browser.ts';

const DETAILED = { N: '200', E0: '60', R0: '15', V: '500', M: '40', E1: '90', C: '500', S: '3000' };

/** Answers step 1. mode is detailed or direct. */
async function setUp(page: any, base: string, { currency = 'usd', mode = 'detailed', evidence = 'records' } = {}) {
  await page.goto(`${base}/calculator`);
  await button(page, COPY.start).click();
  await page.locator('input[name=unit][value=enquiry]').check();
  await page.locator('#currency').fill(currency);
  await page.locator('#month').selectOption({ index: 1 });
  await page.locator(`input[name=mode][value=${mode}]`).check();
  await page.locator(`input[name=evidence][value=${evidence}]`).check();
  await page.locator('input[name=basis][value=target]').check();
  await button(page, 'Continue').click();
}
const fill = async (page: any, values: Record<string, string>, names: string[]) => { for (const n of names) if (values[n] !== undefined) await page.locator(`#${n}`).fill(values[n]); };

/** The brief's example, typed as percentages. */
async function finish(page: any, base: string, more: Record<string, string> = {}) {
  const v: Record<string, string> = { ...DETAILED, ...more };
  await setUp(page, base);
  await page.locator('#flip-how').click();
  await page.locator('#flip-margin').click();
  await fill(page, v, ['N', 'E0', 'R0', 'V', 'M']);
  await button(page, 'Continue').click();
  await fill(page, v, ['E1', 'C', 'S', 'K', 'L', 'P']);
  await button(page, 'Check my numbers').click();
  await button(page, 'Show my result').click();
  await page.locator('.big-numbers').waitFor();
}
const main = (page: any): Promise<string> => page.locator('main').innerText();

describe('calculator journey', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('counts journey: result, edit clears it, nothing sent or stored, refresh clears it', async () => {
    const { page, errors, requests, context } = await site.visitor();
    await setUp(page, site.base, { currency: 'nigerian naira' });
    await fill(page, { N: '200', engaged: '120', wins: '18', V: '500', cost: '300' }, ['N', 'engaged', 'wins', 'V', 'cost']);
    await button(page, 'Continue').click();
    assert.match(await page.locator('#field-E1').innerText(), /Today it’s about 60 out of 100/);
    await fill(page, { E1: '90', C: '500', S: '3,000' }, ['E1', 'C', 'S']);
    await button(page, 'Check my numbers').click();
    await button(page, 'Show my result').click();
    assert.equal(await h1(page), 'This could be worth ₦1,300 a month');
    assert.match(await page.locator('.big-numbers').innerText(), /\+9[\s\S]*\+₦1,300/);
    const loaded = requests.length;

    await button(page, 'Edit my numbers').click();
    await button(page, 'Change With the change').click();
    assert.equal(await page.locator('#S').inputValue(), '3,000');
    await page.locator('#E1').fill('50');
    await page.waitForFunction(() => document.getElementById('live')!.textContent!.includes('cleared'));
    await page.evaluate(() => { history.pushState(null, '', '/calculator/results'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.equal(await h1(page), 'Do these numbers look right?', 'the old result is gone');
    await button(page, 'Show my result').click();
    assert.equal(await h1(page), 'This change could mean fewer sales');
    assert.match(await main(page), /3 fewer sales/);

    assert.deepEqual(requests.slice(loaded).filter((u) => !u.endsWith('/mark.svg')), []);
    assert.ok(requests.every((u) => u.startsWith(site.base)), 'nothing leaves this computer');
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie, location.search, location.hash]), [0, 0, '', '', '']);
    page.on('dialog', (d: any) => d.accept());
    await page.reload();
    assert.equal(await h1(page), 'There’s nothing here yet');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('capacity limits, blank and zero are kept apart on screen', async () => {
    for (const [K, headline, note] of [
      ['3', 'It helps, but 12 months may be too short', /handle 3 extra sales[\s\S]*6 would have to wait/],
      ['0', 'You have no room for more sales yet', /handle 0 extra sales/],
      ['', 'This could be worth $1,300 a month', /weren’t sure how many extra sales/],
    ] as const) {
      const { page, errors, context } = await site.visitor();
      await finish(page, site.base, { K });
      assert.equal(await h1(page), headline);
      const text = await main(page);
      assert.match(text, note);
      assert.doesNotMatch(text, /NaN|Infinity|undefined|null/);
      assert.deepEqual(errors, []);
      await context.close();
    }
  });

  test('switching mode ignores old answers; no costs asks for time', async () => {
    const { page, context } = await site.visitor();
    await finish(page, site.base);
    await button(page, 'Edit my numbers').click();
    await button(page, 'Change What we’re counting').click();
    await page.locator('input[name=mode][value=direct]').check();
    await button(page, 'Check my numbers').click();
    // The new mode needs answers the old one never had.
    assert.equal(await h1(page), 'How does it look right now?');
    assert.equal(await page.locator('#E0').count(), 0);
    await fill(page, { N: '500', B0: '10' }, ['N', 'B0']);
    await button(page, 'Continue').click();
    assert.equal(await page.locator('#sameClose').count(), 0);
    await fill(page, { B1: '15', C: '0', S: '0' }, ['B1', 'C', 'S']);
    await button(page, 'Check my numbers').click();
    await button(page, 'Show my result').click();
    assert.equal(await h1(page), 'This could be worth $5,000 a month');
    const text = await main(page);
    assert.match(text, /You typed no costs, so there is nothing to compare with/);
    assert.match(text, /Add your own time/);
    assert.match(text, /\$150,000/);
    await context.close();
  });

  test('mistakes are explained beside the field, take focus and are never turned into zero', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/calculator`);
    await button(page, COPY.start).click();
    assert.equal(await page.locator('input:checked').count(), 0, 'nothing is preselected');
    await button(page, 'Continue').click();
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).name), 'unit');
    assert.match(await page.locator('#currency-error').innerText(), /three-letter/);
    await page.locator('input[name=unit][value=other]').check();
    await button(page, 'Continue').click();
    assert.match(await page.locator('#unitName-error').innerText(), /what you count/);
    await setUp(page, site.base);
    await fill(page, { N: '10', engaged: '11', wins: '-1', V: '500', cost: '600' }, ['N', 'engaged', 'wins', 'V', 'cost']);
    await button(page, 'Continue').click();
    assert.equal(await page.evaluate(() => document.activeElement!.id), 'engaged');
    assert.match(await page.locator('#engaged-error').innerText(), /more than the 10/);
    assert.match(await page.locator('#wins-error').innerText(), /below zero/);
    assert.match(await page.locator('#cost-error').innerText(), /loses money/);
    assert.equal(await page.locator('#wins').inputValue(), '-1');
    await context.close();
  });

  test('unknown numbers and an empty month give steps, not a forecast', async () => {
    const { page, context } = await site.visitor();
    await setUp(page, site.base, { evidence: 'estimate' });
    await fill(page, { N: '200', engaged: '120', wins: '18' }, ['N', 'engaged', 'wins']);
    for (const f of ['V', 'cost']) await page.locator(`input[name=${f}-unknown]`).check();
    assert.ok(await page.locator('#V').isDisabled());
    await button(page, 'Continue').click();
    await fill(page, { E1: '90', C: '0', S: '0' }, ['E1', 'C', 'S']);
    await button(page, 'Check my numbers').click();
    await button(page, 'Show my result').click();
    assert.equal(await h1(page), 'Let’s get your real numbers first');
    assert.match(await main(page), /What a new customer usually pays[\s\S]*last ten first-time sales/);
    assert.equal(await page.locator('.big-numbers, .chart, .cases').count(), 0);
    await button(page, 'Edit my numbers').click();
    await button(page, 'Change Today').click();
    for (const f of ['V', 'cost']) await page.locator(`input[name=${f}-unknown]`).uncheck();
    await fill(page, { N: '0', engaged: '0', wins: '0', V: '5', cost: '1' }, ['N', 'engaged', 'wins', 'V', 'cost']);
    await button(page, 'Check my numbers').click();
    await button(page, 'Show my result').click();
    assert.match(await main(page), /You counted no enquiries/);
    await context.close();
  });

  test('example is labelled, cannot book, and never becomes the visitor’s numbers', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/calculator`);
    await button(page, COPY.sample).click();
    assert.equal(await h1(page), 'This could be worth $1,300 a month');
    assert.match(await page.locator('.sample-banner').innerText(), /made-up example/);
    assert.equal(await page.locator('.invite button, #email-result').count(), 0);
    await button(page, 'Use my own numbers').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.equal(await page.locator('#currency').inputValue(), '');
    assert.equal(await page.locator('.sample-banner').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('five buttons, WhatsApp words without numbers, no email form, start again', async () => {
    const { page, errors, context } = await site.visitor({ permissions: ['clipboard-read', 'clipboard-write'] });
    await finish(page, site.base);
    await page.evaluate(() => { (window as any).printed = 0; window.print = () => { (window as any).printed++; }; });
    const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(download.suggestedFilename(), /^follow-up-numbers-\d{4}-\d\d-\d\d\.pdf$/);
    assert.equal(readFileSync(await download.path()).subarray(0, 5).toString(), '%PDF-');
    assert.equal(await page.evaluate(() => (window as any).printed), 0);
    await button(page, 'Print').click();
    assert.equal(await page.evaluate(() => (window as any).printed), 1);
    await button(page, 'Copy as plain text').click();
    await page.getByText('Report copied.').first().waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /THIS COULD BE WORTH \$1,300 A MONTH|THIS COULD BE WORTH US\$1,300|THIS COULD BE WORTH USD\s1,300/);
    // The link is read, never opened, so no one is contacted.
    await button(page, 'Message Ismail on WhatsApp').click();
    const link = new URL(await page.getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href'));
    assert.equal(link.origin + link.pathname, 'https://wa.me/2348100985574');
    assert.deepEqual([...link.searchParams], [['text', COPY.inviteRequest]]);
    await page.keyboard.press('Escape');
    // Until email sending is connected, the site must not ask for an address.
    assert.equal(await page.locator('#email-result, input[type=email]').count(), 0);
    assert.equal(await page.locator('a[href="/diagnostic"]').count(), 0, 'the growth plan is not on the website yet');
    await button(page, 'Start again').click();
    await button(page, 'Clear and start again').click();
    await button(page, COPY.start).click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  for (const width of [360, 768, 1440]) {
    test(`no sideways scrolling and readable contrast at ${width}px, even with huge numbers`, async () => {
      const { page, context } = await site.visitor({ viewport: { width, height: 800 } });
      const check = async (where: string) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows at ${width}`);
        assert.deepEqual(await page.evaluate(lowContrast), [], where);
      };
      await page.goto(`${site.base}/calculator`);
      await check('landing');
      await button(page, COPY.start).click();
      await button(page, 'Continue').click();
      await check('count with errors');
      await setUp(page, site.base);
      await button(page, 'Continue').click();
      await check('today with errors');
      await finish(page, site.base, { N: '1000000000', V: '1000000000000', C: '1000000000000', K: '3' });
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await check('results');
      await button(page, 'Edit my numbers').click();
      await check('summary');
      await button(page, 'Change With the change').click();
      await check('change');
      await context.close();
    });
  }

  test('prints cleanly, and pictures stay still and in frame when motion is reduced', async () => {
    const { page, context } = await site.visitor({ reducedMotion: 'reduce' });
    const inFrame = async (where: string) => {
      for (const picture of await page.locator('.scene').all()) for (const b of await picture.getByRole('button').all()) {
        await b.click();
        const outside = await picture.locator('svg').evaluate((svg: SVGElement) => {
          const box = svg.getBoundingClientRect();
          return [...svg.querySelectorAll('.move')].filter((g) => { const r = g.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1); }).length;
        });
        assert.equal(outside, 0, `${where}: ${await b.innerText()}`);
      }
    };
    await page.goto(`${site.base}/calculator`);
    await page.waitForTimeout(3000);
    assert.equal(await page.locator('svg.after').count(), 0, 'nothing plays by itself');
    await inFrame('landing');
    await button(page, COPY.start).click();
    await inFrame('count');
    await setUp(page, site.base);
    await inFrame('today');
    await finish(page, site.base);
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    assert.equal(await page.locator('details:not([open])').count(), 0);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('button:visible, input:visible, footer:visible, .invite:visible').count(), 0);
    assert.ok(await page.locator('.chart').isVisible());
    for (const width of [672, 695]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await context.close();
  });

  test('whole journey by keyboard only', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/calculator`);
    const tabTo = async (selector: string) => {
      for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await page.evaluate((s: string) => document.activeElement!.matches(s), selector)) return; }
      assert.fail(`could not reach ${selector} with Tab`);
    };
    const type = async (selector: string, text: string) => { await tabTo(selector); await page.keyboard.type(text); };
    const next = async () => { await tabTo('button.primary'); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H1'); };
    await next();
    await tabTo('[name=unit]'); await page.keyboard.press('Space');
    await type('#currency', 'GBP');
    await tabTo('#month'); await page.keyboard.press('ArrowDown');
    for (const n of ['mode', 'evidence', 'basis']) { await tabTo(`[name=${n}]`); await page.keyboard.press('Space'); }
    await next();
    for (const [f, v] of [['N', '200'], ['engaged', '120'], ['wins', '18'], ['V', '500'], ['cost', '300']]) await type(`#${f}`, v);
    await next();
    for (const [f, v] of [['E1', '90'], ['C', '500'], ['S', '3000']]) await type(`#${f}`, v);
    await next();
    await next();
    assert.equal(await h1(page), 'This could be worth £1,300 a month');
    await context.close();
  });

  test('chart shows a value for any month, and the table agrees', async () => {
    const { page, context } = await site.visitor();
    await finish(page, site.base);
    const box = await page.locator('.chart').boundingBox();
    await page.locator('.chart').hover({ position: { x: box.width - 4, y: box.height / 2 } });
    assert.equal(await page.locator('.chart-tip').innerText(), 'Month 12: $12,600 ahead');
    await page.locator('summary', { hasText: 'See every month' }).click();
    assert.match(await page.locator('details[open] tbody tr').last().innerText(), /12\s+\$12,600 ahead/);
    await context.close();
  });

  test('direct links start fresh, and the business check leads here in a new tab', async () => {
    const { page, context } = await site.visitor();
    for (const path of ['results', 'summary', 'today', 'anything']) {
      await page.goto(`${site.base}/calculator/${path}`);
      assert.equal(await h1(page), 'There’s nothing here yet');
    }
    await completeFast(page, site.base, '2222 1111 0101 2222 1111 3333');
    const [calculator] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'See what fixing this could be worth' }).first().click()]);
    await calculator.locator('h1').waitFor();
    assert.equal(new URL(calculator.url()).pathname, '/calculator');
    assert.ok(await page.locator('.score-value').isVisible(), 'the first result stays open');
    await context.close();
  });
});
