import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { button, completeFast, h1, lowContrast, open, skip } from './browser.ts';

describe('access, layout and printing', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  for (const width of [360, 768, 1440]) {
    test(`no sideways scrolling and readable contrast at ${width}px`, async () => {
      const { page, context } = await site.visitor({ viewport: { width, height: 800 } });
      const check = async (where: string) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows at ${width}`);
        assert.deepEqual(await page.evaluate(lowContrast), [], where);
      };
      await page.goto(`${site.base}/assessment`);
      await check('landing');
      await button(page, 'Show me what to fix first').click();
      await button(page, 'Continue').click();
      await check('profile with errors');
      await completeFast(page, site.base, '0'.repeat(20) + 'UX01');
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await check('results');
      await button(page, 'Edit my answers').click();
      await check('summary');
      await button(page, 'Change Customer support').click();
      await check('questions');
      await context.close();
    });
  }

  test('whole journey by keyboard only, with focus on each new heading', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/assessment`);
    const focused = () => page.evaluate(() => { const e = document.activeElement as HTMLElement; return { tag: e.tagName, name: (e as HTMLInputElement).name ?? '', text: e.innerText ?? '' }; });
    const tabTo = async (test: (f: Awaited<ReturnType<typeof focused>>) => boolean) => {
      for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (test(await focused())) return; }
      assert.fail('could not reach the control with Tab');
    };
    const press = async (text: string) => { await tabTo((f) => f.tag === 'BUTTON' && f.text === text); await page.keyboard.press('Enter'); };
    const onHeading = async () => assert.equal((await focused()).tag, 'H1');

    await press('Show me what to fix first');
    await onHeading();
    for (const name of ['sells', 'workers', 'preference']) { await tabTo((f) => f.name === name); await page.keyboard.press('Space'); }
    await press('Continue');
    for (const letter of 'DMSCOA') {
      await onHeading();
      for (let q = 1; q <= 4; q++) {
        await tabTo((f) => f.name === `${letter}${q}`);
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowDown');
      }
      await press(letter === 'A' ? 'Check my answers' : 'Continue');
    }
    await onHeading();
    await press('Show my result');
    await onHeading();
    assert.equal(await page.locator('.score-value').innerText(), '33.3%');
    await context.close();
  });

  test('prints on A4 and Letter with controls hidden and closed sections included', async () => {
    const { page, context } = await site.visitor();
    await completeFast(page, site.base, '0'.repeat(24));
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    assert.equal(await page.locator('details:not([open])').count(), 0);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('button:visible, input:visible, footer:visible, .scene:visible, .invite:visible').count(), 0);
    assert.ok(await page.locator('summary', { hasText: 'Your answers' }).isVisible());
    assert.ok(await page.locator('.bars .value').first().isVisible(), 'bars keep their numbers');
    // Print content width: paper minus the 16mm margins, at 96 dots per inch.
    for (const [format, width] of [['A4', 672], ['Letter', 695]] as const) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), format);
      const pdf = await page.pdf({ format, preferCSSPageSize: false });
      assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
    }
    await page.evaluate(() => dispatchEvent(new Event('afterprint')));
    assert.equal(await page.locator('details[open]').count(), 0);
    await context.close();
  });

  test('pictures switch both ways, describe themselves, and stay still when motion is reduced', async () => {
    const { page, context } = await site.visitor({ reducedMotion: 'reduce' });
    await page.goto(`${site.base}/assessment`);
    for (const name of ['Direction', 'Marketing', 'Sales', 'Customer support', 'Daily work', 'AI and customer details']) {
      await button(page, name).click();
      const picture = page.locator('.scene-slot .scene');
      assert.match(await picture.locator('svg').getAttribute('aria-label'), new RegExp(`Illustration for ${name}`));
      const today = await picture.locator('figcaption').innerText();
      await button(picture, 'With a simple system').click();
      assert.notEqual(await picture.locator('figcaption').innerText(), today);
      // Every card and shape must stay inside the picture in both states.
      for (const state of ['With a simple system', 'Today']) {
        await button(picture, state).click();
        const outside = await picture.locator('svg').evaluate((svg: SVGElement) => {
          const box = svg.getBoundingClientRect();
          return [...svg.querySelectorAll('.move')].filter((g) => { const b = g.getBoundingClientRect(); return b.width && (b.left < box.left - 1 || b.right > box.right + 1 || b.top < box.top - 1 || b.bottom > box.bottom + 1); }).length;
        });
        assert.equal(outside, 0, `${name}: ${state}`);
      }
    }
    await page.waitForTimeout(3000);
    assert.equal(await page.locator('.scene.after, svg.after').count(), 0, 'nothing plays by itself');
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await context.close();
  });

  test('brand fonts load from this project', async () => {
    const { page, requests, context } = await site.visitor();
    await page.goto(`${site.base}/assessment`);
    const loaded = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].map((f) => `${f.family.replaceAll('"', '')} ${f.status}`).sort(); });
    assert.deepEqual(loaded, ['Bricolage Grotesque loaded', 'Fraunces loaded', 'Inter loaded']);
    assert.ok(requests.every((u) => u.startsWith(site.base)));
    await context.close();
  });

  test('plan dates can be edited and bad dates are explained', async () => {
    const { page, context } = await site.visitor();
    await completeFast(page, site.base, '3'.repeat(24));
    await page.locator('#plan-start').fill('2026-03-02');
    await page.locator('#plan-start').blur();
    assert.match(await page.locator('.plan').innerText(), /2 Mar 2026 to 8 Mar 2026/);
    await page.locator('#plan-start').fill('');
    await page.locator('#plan-start').blur();
    assert.match(await page.locator('#plan-error').innerText(), /enter a date/);
    assert.doesNotMatch(await page.locator('.plan').innerText(), /2026|Invalid/);
    await context.close();
  });

  test('slow connection still loads, and only public files are served', async () => {
    const { page, context } = await site.visitor();
    await page.route('**/*', async (route: any) => { await new Promise((r) => setTimeout(r, 400)); await route.continue(); });
    await page.goto(`${site.base}/assessment`);
    await page.locator('h1').waitFor();
    assert.equal(await h1(page), 'How many customers are you losing without knowing it?');
    await context.close();
    for (const path of ['/server.ts', '/package.json', '/src/%2e%2e/server.ts', '/src/nothing.ts']) {
      assert.equal((await fetch(site.base + path)).status, 404, path);
    }
  });
});
