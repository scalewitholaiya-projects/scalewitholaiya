import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COPY, SAFETY } from '../src/prompts/data.v1.ts';
import { button, completeFast, h1, lowContrast, open, skip } from './browser.ts';

const main = (page: any): Promise<string> => page.locator('main').innerText();
const clip = (page: any): Promise<string> => page.evaluate(() => navigator.clipboard.readText().then((t) => t.replaceAll('\r\n', '\n'))); // Windows changes line endings
const CLIPBOARD = { permissions: ['clipboard-read', 'clipboard-write'] };

async function addCards(page: any, base: string, ids: string[]) {
  if (!page.url().startsWith(`${base}/prompts`)) await page.goto(`${base}/prompts/library`);
  for (const id of ids) {
    // Moves inside the page, so nothing typed is lost.
    await page.evaluate((to: string) => { history.pushState(null, '', to); dispatchEvent(new PopStateEvent('popstate')); }, `/prompts/card/${id}`);
    await button(page, 'Add to my pack').click();
  }
}
async function makePack(page: any) {
  await button(page, 'Open my pack').click();
  await button(page, 'Make my pack').click();
  await page.locator('.pack-item').first().waitFor();
}

describe('prompts journey', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('guided: Sales and Message finds P03, P05, P19; fill, copy, pack, edit; nothing sent or stored; refresh clears it', async () => {
    const { page, errors, requests, context } = await site.visitor(CLIPBOARD);
    await page.goto(`${site.base}/prompts`);
    await button(page, COPY.start).click();
    assert.equal(await page.locator('input:checked').count(), 0);
    await page.locator('input[name=category][value=sales]').check();
    await page.locator('input[name=format][value=message]').check();
    await page.locator('input[name=often][value=weekly]').check();
    await page.locator('input[name=risky][value=no]').check();
    await button(page, 'Show me the best fit').click();
    assert.deepEqual(await page.locator('.priorities h2').allInnerTexts(), ['Reply to someone asking the price', 'Follow up on a price you sent', 'Answer a worry before they buy']);
    const loaded = requests.length;
    await page.getByRole('button', { name: 'Use this one: Reply to someone' }).click();
    assert.equal(await page.locator('.note').count(), 0, 'no caution after “No”');
    // Copying a part-filled draft asks first.
    await page.locator('#space-0').fill('Small cake: 45');
    await button(page, 'Copy the prompt').click();
    assert.match(await page.locator('dialog').innerText(), /1 space is still empty[\s\S]*Their question/);
    await button(page, 'Go back and fill them in').click();
    await page.locator('#space-1').fill('How much is a <b>small</b> cake?');
    await button(page, 'Copy the prompt').click();
    await page.locator('#status-prompt').getByText('Prompt copied.').waitFor();
    const copied = await clip(page);
    assert.ok(copied.startsWith(`${SAFETY}\n\nUsing only “Small cake: 45” and “How much is a <b>small</b> cake?”, write`), copied);
    assert.equal(await page.locator('main b').count(), 0);
    await button(page, 'Add to my pack').click();
    await makePack(page);
    assert.match(await main(page), /1\nprompt in your pack[\s\S]*4\nspaces left[\s\S]*\[What you sell\] costs/);
    // An edit clears the finished pack and changes the next one.
    await button(page, 'Edit my answers').click();
    await page.locator('#P03-template').fill('A small cake is 45.');
    await page.evaluate(() => { history.pushState(null, '', '/prompts/results'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.equal(await h1(page), 'Check your pack before you save it', 'the old pack is gone');
    await button(page, 'Make my pack').click();
    assert.match(await main(page), /0\nspaces left[\s\S]*A small cake is 45\./);
    assert.deepEqual(requests.slice(loaded).filter((u) => !u.endsWith('/mark.svg')), []);
    assert.ok(requests.every((u) => u.startsWith(site.base)));
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie, location.search, location.hash]), [0, 0, '', '', '']);
    page.on('dialog', (d: any) => d.accept());
    await page.reload();
    assert.equal(await h1(page), 'There’s nothing here yet');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('library: search, parts, saved ones, clear and the empty hint', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/prompts`);
    await button(page, COPY.browse).click();
    const shown = () => page.locator('.lib h3').allInnerTexts();
    assert.equal((await shown()).length, 24);
    await page.locator('#search').fill('Weekly FIGURES');
    assert.deepEqual(await shown(), ['Check your weekly figures for mistakes']);
    assert.match(await page.locator('#found').innerText(), /1 of 24.*“Weekly FIGURES”/);
    await page.locator('#search').fill('zebra');
    assert.match(await page.locator('#nothing').innerText(), /broader word such as reply, task or sales/);
    await button(page, 'Clear filters').click();
    assert.equal((await shown()).length, 24);
    assert.ok(await button(page, 'Clear filters').isHidden());
    await button(page, 'Planning').click();
    assert.equal((await shown()).length, 2);
    await button(page, 'Save Plan a seven-day test').click();
    await button(page, 'All').click();
    await page.locator('#only-saved').click();
    assert.deepEqual(await shown(), ['Plan a seven-day test']);
    // Filters and saved ones are still there after a visit to a prompt.
    await button(page, 'Use Plan a seven-day test').click();
    assert.match(await page.locator('.note').innerText(), /made-up details only/, 'caution shows until they answer');
    await page.goBack();
    assert.deepEqual(await shown(), ['Plan a seven-day test']);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('answers that match nothing show all 24 and a hint', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/prompts/find`);
    await page.locator('#words').fill('zebra');
    await button(page, 'Show me the best fit').click();
    assert.equal(await h1(page), 'Pick one to start');
    assert.match(await page.locator('.note').first().innerText(), /broader word/);
    assert.equal(await page.locator('.lib').count(), 24);
    await context.close();
  });

  test('pack holds five, explains the limit, and prints all five without buttons or boxes', async () => {
    const { page, errors, context } = await site.visitor();
    await addCards(page, site.base, ['p01', 'p04', 'p09', 'p16', 'p24']);
    await addCards(page, site.base, ['p02']);
    assert.match(await page.locator('dialog').innerText(), /Your pack is full[\s\S]*Take one out/);
    await button(page, 'Open my pack').last().click();
    assert.equal(await page.locator('form .priorities > li').count(), 5);
    await button(page, 'Take out Plan a week of posts').click();
    assert.equal(await page.locator('form .priorities > li').count(), 4);
    await addCards(page, site.base, ['p16']);
    await makePack(page);
    assert.equal(await page.locator('.pack-item').count(), 5);
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('button:visible, input:visible, textarea:visible, footer:visible, .invite:visible').count(), 0);
    assert.equal(await page.locator('.pack-item:visible').count(), 5);
    assert.match(await main(page), /\[a task they repeat\][\s\S]*Goal \[ \]/, 'empty spaces stay visible');
    for (const width of [672, 695]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('if copying is blocked, the words are selected to copy by hand', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/prompts/card/p18`);
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); });
    await button(page, 'Copy both').click();
    await button(page, 'Copy it anyway').click();
    const box = page.locator('#status-both-text');
    await box.waitFor();
    assert.deepEqual(await box.evaluate((t: HTMLTextAreaElement) => [document.activeElement === t, t.selectionEnd - t.selectionStart === t.value.length]), [true, true]);
    const text = await box.inputValue();
    assert.equal(text.split(SAFETY).length, 2);
    assert.match(text, /THE PROMPT[\s\S]*THE TEMPLATE\nIf you know someone/);
    await context.close();
  });

  test('typing in a space goes back to our wording after an edit, and says so first', async () => {
    const { page, context } = await site.visitor();
    await addCards(page, site.base, ['p19']);
    await button(page, 'Open my pack').click();
    await page.locator('#P19-prompt').fill('My own prompt');
    await button(page, 'Fill in the spaces: Answer a worry before they buy').click();
    assert.match(await main(page), /You changed these words in your pack[\s\S]*My own prompt/);
    await page.locator('#space-0').fill('the price');
    assert.match(await page.locator('.words').nth(0).innerText(), /worried about “the price”/);
    assert.match(await page.locator('.words').nth(1).innerText(), /worried about the price\./, 'a shared space fills both');
    await context.close();
  });

  test('example is labelled, cannot book, and never becomes the visitor’s own', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/prompts`);
    await button(page, COPY.sample).click();
    assert.equal(await h1(page), 'Your pack: Answer price questions');
    assert.match(await page.locator('.sample-banner').innerText(), /made-up example/);
    assert.match(await main(page), /Would you like the scope before you decide\?/);
    assert.equal(await page.locator('.invite button, #email-result').count(), 0);
    await button(page, 'Use my own details').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    await page.evaluate(() => { history.pushState(null, '', '/prompts/card/p03'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.equal(await page.locator('#space-0').inputValue(), '');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('five buttons, WhatsApp words without details, no email form, start again', async () => {
    const { page, errors, context } = await site.visitor(CLIPBOARD);
    await addCards(page, site.base, ['p21']);
    await makePack(page);
    await page.evaluate(() => { (window as any).printed = 0; window.print = () => { (window as any).printed++; }; });
    const [pdf] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(pdf.suggestedFilename(), /^my-prompts-\d{4}-\d\d-\d\d\.pdf$/);
    assert.equal(readFileSync(await pdf.path()).subarray(0, 5).toString(), '%PDF-');
    await button(page, 'Print').click();
    assert.equal(await page.evaluate(() => (window as any).printed), 1);
    await button(page, 'Copy as plain text').click();
    await page.getByText('Report copied.').first().waitFor();
    assert.match(await clip(page), /P21: TELL A CUSTOMER WHAT’S HAPPENING/);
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
    await button(page, COPY.browse).click();
    assert.match(await main(page), /Your pack is empty/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  for (const width of [360, 768, 1440]) {
    test(`no sideways scrolling and readable contrast at ${width}px, even with very long words`, async () => {
      const { page, context } = await site.visitor({ viewport: { width, height: 800 } });
      const check = async (where: string) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows at ${width}`);
        assert.deepEqual(await page.evaluate(lowContrast), [], where);
      };
      await page.goto(`${site.base}/prompts`);
      await check('landing');
      await button(page, COPY.start).click();
      await check('questions');
      await page.locator('#words').fill(`price reply ${'w'.repeat(60)}`);
      await page.locator('input[name=category][value=sales]').check();
      await button(page, 'Show me the best fit').click();
      await page.locator('#search').fill('e');
      await check('library');
      await page.getByRole('button', { name: /^Use this one/ }).first().click();
      for (const box of await page.locator('[id^=space-]:is(input, textarea)').all()) await box.fill('w'.repeat(300));
      await check('one prompt');
      await button(page, 'Add to my pack').click();
      await addCards(page, site.base, ['p04']);
      await button(page, 'Open my pack').click();
      await page.locator('#task').fill('w'.repeat(80));
      await page.locator('#next').fill('w'.repeat(300));
      await check('pack');
      await button(page, 'Make my pack').click();
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await check('results');
      await context.close();
    });
  }

  test('pictures stay still and in frame when motion is reduced', async () => {
    const { page, context } = await site.visitor({ reducedMotion: 'reduce' });
    for (const path of ['', '/find', '/card/p03']) {
      await page.goto(`${site.base}/prompts${path}`);
      await page.waitForTimeout(path ? 0 : 3000);
      assert.equal(await page.locator('svg.after').count(), 0, 'nothing plays by itself');
      for (const picture of await page.locator('.scene').all()) for (const b of await picture.getByRole('button').all()) {
        await b.click();
        const outside = await picture.locator('svg').evaluate((svg: SVGElement) => {
          const box = svg.getBoundingClientRect();
          return [...svg.querySelectorAll('.move')].filter((g) => { const r = g.getBoundingClientRect(); return r.width && (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1); }).length;
        });
        assert.equal(outside, 0, `${path}: ${await b.innerText()}`);
      }
    }
    await context.close();
  });

  test('whole journey by keyboard only', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/prompts`);
    const tabTo = async (selector: string) => {
      for (let i = 0; i < 90; i++) { await page.keyboard.press('Tab'); if (await page.evaluate((s: string) => document.activeElement!.matches(s), selector)) return; }
      assert.fail(`could not reach ${selector} with Tab`);
    };
    const press = async (selector: string) => { await tabTo(selector); await page.keyboard.press('Enter'); };
    const moved = async () => assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H1');
    await press('button.primary'); await moved();
    await tabTo('[name=category]'); await page.keyboard.press('Space');
    await press('button.primary'); await moved();
    await press('button.primary'); await moved();
    await tabTo('#space-0'); await page.keyboard.type('sending invoices');
    await press('#pack-toggle');
    assert.equal(await page.evaluate(() => document.activeElement!.textContent), 'Take out of my pack', 'focus stays on the button');
    await page.evaluate(() => { history.pushState(null, '', '/prompts/pack'); dispatchEvent(new PopStateEvent('popstate')); });
    await press('button.primary'); await moved();
    assert.equal(await h1(page), 'Your pack is ready');
    await context.close();
  });

  test('direct links are safe, and all three other tools lead here', async () => {
    const { page, context } = await site.visitor();
    for (const path of ['results', 'pack', 'card/p99', 'anything']) {
      await page.goto(`${site.base}/prompts/${path}`);
      assert.equal(await h1(page), 'There’s nothing here yet');
    }
    await page.goto(`${site.base}/prompts/card/p03`);
    assert.equal(await h1(page), 'Reply to someone asking the price');
    await completeFast(page, site.base, '3333 3333 3333 3333 0000 3333');
    const [tab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'Get ready-made words to use' }).click()]);
    await tab.locator('h1').waitFor();
    assert.equal(new URL(tab.url()).pathname, '/prompts');
    for (const [tool, name] of [['calculator', 'Get a ready-made follow-up'], ['checklist', 'Get ready-made prompts']]) {
      await page.goto(`${site.base}/${tool}`);
      await button(page, 'See an example first').click();
      assert.equal(await page.getByRole('link', { name }).getAttribute('href'), '/prompts');
    }
    await context.close();
  });
});
