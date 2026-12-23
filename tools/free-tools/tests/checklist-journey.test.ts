import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COPY } from '../src/checklist/data.v1.ts';
import { button, completeFast, h1, lowContrast, open, skip } from './browser.ts';

const GOOD: Record<string, string> = { F: '40', T: '6', R: '2', W: '20', p: '2', d: '2', u: '1', sensitive: 'no', approved: 'yes', timing: 'measured' };
const main = (page: any): Promise<string> => page.locator('main').innerText();

async function answer(page: any, values: Record<string, string>) {
  for (const [k, v] of Object.entries(values)) {
    if ('FTRW'.includes(k)) await page.locator(`#${k}`).fill(v);
    else await page.locator(`input[name=${k}][value="${v}"]`).check();
  }
}
/** Picks "Answer the same common questions" and lands on its questions. */
async function begin(page: any, base: string) {
  await page.goto(`${base}/checklist`);
  await button(page, COPY.start).click();
  await page.locator('input[name=goal][value=time]').check();
  await button(page, 'Customer support').click();
  await page.locator('input[value=c1]').check();
  await button(page, 'Continue').click();
}
async function checks(page: any, yes: number[], rest = 'no') {
  for (let n = 1; n <= 10; n++) await page.locator(`input[name=check-${n}][value=${yes.includes(n) ? 'yes' : rest}]`).check();
}
async function finish(page: any, base: string, more: Record<string, string> = {}, yes = [1, 2, 3, 4, 5, 7, 8, 9]) {
  await begin(page, base);
  await answer(page, { ...GOOD, ...more });
  await button(page, 'Compare my jobs').click();
  await button(page, 'Do the safety checks').click();
  await checks(page, yes);
  await button(page, 'Show my result').click();
  await page.locator('.priorities').waitFor();
}

describe('checklist journey', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('brief example: held on check 6, then 9 of 10; nothing sent or stored; refresh clears it', async () => {
    const { page, errors, requests, context } = await site.visitor();
    await finish(page, site.base);
    assert.equal(await h1(page), 'Start with this: Answer the same common questions');
    assert.match(await page.locator('.big-numbers').innerText(), /2 hours 20 minutes[\s\S]*8 of 10/);
    assert.match(await page.locator('.card.safety').innerText(), /Hold on[\s\S]*A way to stop it/);
    const loaded = requests.length;
    await button(page, 'Update my safety checks').click();
    await page.locator('input[name=check-6][value=yes]').check();
    await page.waitForFunction(() => document.getElementById('live')!.textContent!.includes('cleared'));
    await page.evaluate(() => { history.pushState(null, '', '/checklist/results'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.equal(await h1(page), 'Here’s what to try first', 'the old result is gone');
    await button(page, 'Do the safety checks').click();
    assert.ok(await page.locator('input[name=check-6][value=yes]').isChecked());
    await button(page, 'Show my result').click();
    assert.match(await main(page), /9 of 10 done[\s\S]*A look back after seven days/);
    assert.equal(await page.locator('.card.safety').count(), 0);
    assert.deepEqual(requests.slice(loaded).filter((u) => !u.endsWith('/mark.svg')), []);
    assert.ok(requests.every((u) => u.startsWith(site.base)));
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie, location.search, location.hash]), [0, 0, '', '', '']);
    page.on('dialog', (d: any) => d.accept());
    await page.reload();
    assert.equal(await h1(page), 'There’s nothing here yet');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('picking jobs: errors, a limit of three, tabs keep choices, and your own job as plain text', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/checklist`);
    await button(page, COPY.start).click();
    assert.equal(await page.locator('input:checked').count(), 0);
    await button(page, 'Continue').click();
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).name), 'goal');
    assert.match(await page.locator('#jobs-error').innerText(), /at least one/);
    await page.locator('input[name=goal][value=faster]').check();
    await page.locator('input[value=m1]').check();
    await page.locator('input[value=m2]').check();
    await button(page, 'Something else').click();
    await page.locator('input[value=own]').check();
    await button(page, 'Sales').click();
    assert.equal(await page.locator('input[name=job]:disabled').count(), 4, 'three is the most');
    assert.match(await page.locator('.picked').innerText(), /3 of 3[\s\S]*untick/);
    await button(page, 'Continue').click();
    // The missing words are on another tab, so it opens that tab.
    assert.equal(await page.evaluate(() => document.activeElement!.id), 'own-title');
    for (const [k, v] of [['title', '<img src=x onerror=alert(1)>'], ['trigger', 'Low stock'], ['output', 'A draft order'], ['pause', 'Price went up']]) await page.locator(`#own-${k}`).fill(v);
    await button(page, 'Getting noticed (2)').click();
    for (const id of ['m1', 'm2']) await page.locator(`input[value=${id}]`).uncheck();
    await button(page, 'Continue').click();
    assert.equal(await h1(page), '<img src=x onerror=alert(1)>');
    assert.equal(await page.locator('main img').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('number mistakes are explained; an empty box means time it first', async () => {
    const { page, context } = await site.visitor();
    await begin(page, site.base);
    await answer(page, { ...GOOD, F: '2.5', T: '-1' });
    await button(page, 'Compare my jobs').click();
    assert.equal(await page.evaluate(() => document.activeElement!.id), 'F');
    assert.match(await page.locator('#F-error').innerText(), /whole number/);
    assert.match(await page.locator('#T-error').innerText(), /below zero/);
    await answer(page, { F: '40', T: '' });
    await button(page, 'Compare my jobs').click();
    assert.equal(await h1(page), 'None of these is ready yet');
    assert.equal(await page.locator('input[name=chosen]:checked').count(), 0, 'no winner is implied');
    await button(page, 'Show me what to fix first').click();
    assert.equal(await h1(page), 'This job isn’t ready to hand over yet');
    assert.match(await page.locator('.priorities').innerText(), /Time the next five/);
    assert.equal(await page.locator('.big-numbers, .bars, .told').count(), 0);
    await context.close();
  });

  test('each job keeps its own checks, and changing a job clears only its tests', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/checklist`);
    await button(page, COPY.start).click();
    await page.locator('input[name=goal][value=time]').check();
    for (const id of ['m1', 'm2']) await page.locator(`input[value=${id}]`).check();
    await button(page, 'Continue').click();
    await answer(page, GOOD);
    await button(page, 'Next job').click();
    assert.equal(await page.locator('input:checked').count(), 0, 'the second job starts empty');
    await answer(page, { ...GOOD, W: '30' });
    await button(page, 'Compare my jobs').click();
    assert.ok(await page.locator('input[name=chosen][value=m1]').isChecked());
    await button(page, 'Do the safety checks').click();
    await checks(page, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    await button(page, 'Back').click();
    await page.locator('input[name=chosen][value=m2]').check();
    await button(page, 'Do the safety checks').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    await button(page, 'Back').click();
    await page.locator('input[name=chosen][value=m1]').check();
    await button(page, 'Change answers for Group the questions customers keep asking').click();
    await page.locator('input[name=u][value="2"]').check();
    await button(page, 'Save and go back').click();
    await button(page, 'Do the safety checks').click();
    assert.equal(await page.locator('input:checked').count(), 6);
    assert.match(await page.locator('.note').innerText(), /7 to 10 again/);
    await context.close();
  });

  test('risky job is held, and its plan stays on made-up details', async () => {
    const { page, context } = await site.visitor();
    await begin(page, site.base);
    await answer(page, { ...GOOD, u: '2', approved: 'unsure' });
    await button(page, 'Compare my jobs').click();
    await page.locator('input[name=chosen][value=c1]').check();
    await button(page, 'Do the safety checks').click();
    await checks(page, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await button(page, 'Show my result').click();
    assert.equal(await h1(page), 'The job you picked isn’t ready yet');
    assert.match(await main(page), /10 of 10 done[\s\S]*isn’t ready yet[\s\S]*Made-up examples only/);
    await button(page, 'Change this plan').click();
    assert.ok(await page.locator('#plan-inputs').isDisabled());
    await context.close();
  });

  test('plan can be edited; changing how the job works asks for the tests again', async () => {
    const { page, context } = await site.visitor();
    await finish(page, site.base, {}, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    await button(page, 'Change this plan').click();
    await page.locator('#plan-owner').fill('Amina');
    await button(page, 'Save my plan').click();
    assert.match(await main(page), /9 of 10 done[\s\S]*Who is in charge\s+Amina/);
    await button(page, 'Change this plan').click();
    await page.locator('#plan-output').fill('A full reply');
    await button(page, 'Save my plan').click();
    const text = await main(page);
    assert.match(text, /do checks 7 to 10 again/);
    assert.match(text, /6 of 10 done/);
    assert.match(text, /A full reply/);
    await context.close();
  });

  test('example is labelled, cannot book, and never becomes the visitor’s answers', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/checklist`);
    await button(page, COPY.sample).click();
    assert.equal(await h1(page), 'Start with this: Answer the same common questions');
    assert.match(await page.locator('.sample-banner').innerText(), /made-up example/);
    assert.equal(await page.locator('.invite button, #email-result').count(), 0);
    await button(page, 'Use my own jobs').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('five buttons, blank sheet, WhatsApp words without answers, no email form, start again', async () => {
    const { page, errors, context } = await site.visitor({ permissions: ['clipboard-read', 'clipboard-write'] });
    await finish(page, site.base);
    await page.evaluate(() => { (window as any).printed = 0; window.print = () => { (window as any).printed++; }; });
    const [pdf] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(pdf.suggestedFilename(), /^time-back-plan-\d{4}-\d\d-\d\d\.pdf$/);
    assert.equal(readFileSync(await pdf.path()).subarray(0, 5).toString(), '%PDF-');
    const [sheet] = await Promise.all([page.waitForEvent('download'), button(page, 'Get a blank sheet').click()]);
    assert.match(readFileSync(await sheet.path(), 'utf8'), /"Date","Example number"/);
    assert.equal(await page.evaluate(() => (window as any).printed), 0);
    await button(page, 'Print').click();
    assert.equal(await page.evaluate(() => (window as any).printed), 1);
    await button(page, 'Copy as plain text').click();
    await page.getByText('Report copied.').first().waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /SAFETY CHECKS: 8 OF 10 DONE/);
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
    test(`no sideways scrolling and readable contrast at ${width}px, even with huge numbers and long names`, async () => {
      const { page, context } = await site.visitor({ viewport: { width, height: 800 } });
      const check = async (where: string) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows at ${width}`);
        assert.deepEqual(await page.evaluate(lowContrast), [], where);
      };
      await page.goto(`${site.base}/checklist`);
      await check('landing');
      await button(page, COPY.start).click();
      await button(page, 'Continue').click();
      await check('jobs with errors');
      await page.locator('input[name=goal][value=time]').check();
      await button(page, 'Something else').click();
      await page.locator('input[value=own]').check();
      for (const k of ['title', 'trigger', 'output', 'pause']) await page.locator(`#own-${k}`).fill('w'.repeat(100));
      await button(page, 'Customer support').click();
      for (const id of ['c1', 'c2']) await page.locator(`input[value=${id}]`).check();
      await check('jobs, three picked');
      await button(page, 'Continue').click();
      await button(page, 'Next job').click();
      await check('job with errors');
      await answer(page, { ...GOOD, F: '100000', T: '10080', R: '0' });
      await button(page, 'Next job').click();
      await answer(page, { ...GOOD, sensitive: 'yes', approved: 'no', u: '0', p: '0', d: '0', T: '' });
      await button(page, 'Next job').click();
      await answer(page, GOOD);
      await button(page, 'Compare my jobs').click();
      await check('compare');
      await button(page, 'Do the safety checks').click();
      await check('safety');
      await button(page, 'Show my result').click();
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await check('results');
      await button(page, 'Change this plan').click();
      await check('plan');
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
    await page.goto(`${site.base}/checklist`);
    await page.waitForTimeout(3000);
    assert.equal(await page.locator('svg.after').count(), 0, 'nothing plays by itself');
    await inFrame('landing');
    await begin(page, site.base);
    await inFrame('job');
    await answer(page, GOOD);
    await button(page, 'Compare my jobs').click();
    await button(page, 'Do the safety checks').click();
    await inFrame('safety');
    await button(page, 'Show my result').click();
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    assert.equal(await page.locator('details:not([open])').count(), 0);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('button:visible, input:visible, footer:visible, .invite:visible').count(), 0);
    for (const width of [672, 695]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await context.close();
  });

  test('whole journey by keyboard only', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/checklist`);
    const tabTo = async (selector: string) => {
      for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await page.evaluate((s: string) => document.activeElement!.matches(s), selector)) return; }
      assert.fail(`could not reach ${selector} with Tab`);
    };
    const next = async () => { await tabTo('button.primary'); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H1'); };
    await next();
    await tabTo('[name=goal]'); await page.keyboard.press('Space');
    await tabTo('[value=m1]'); await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).value), 'm1', 'focus stays on the job just picked');
    await next();
    for (const k of ['F', 'T', 'R', 'W']) { await tabTo(`#${k}`); await page.keyboard.type(GOOD[k]); }
    // The first choice in each group is the good one.
    for (const k of ['timing', 'p', 'd', 'u', 'sensitive', 'approved']) { await tabTo(`[name=${k}]`); await page.keyboard.press('Space'); }
    await next();
    await next();
    for (let n = 1; n <= 10; n++) { await tabTo(`[name=check-${n}]`); await page.keyboard.press('Space'); }
    await next();
    assert.match(await h1(page), /^Start with this: Group the questions/);
    await context.close();
  });

  test('direct links start fresh, and the business check leads here in a new tab', async () => {
    const { page, context } = await site.visitor();
    for (const path of ['results', 'compare', 'job/2', 'plan', 'anything']) {
      await page.goto(`${site.base}/checklist/${path}`);
      assert.equal(await h1(page), 'There’s nothing here yet');
    }
    await completeFast(page, site.base, '3333 3333 3333 3333 0000 3333');
    const [tab] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'Find a job to hand over' }).click()]);
    await tab.locator('h1').waitFor();
    assert.equal(new URL(tab.url()).pathname, '/checklist');
    assert.ok(await page.locator('.score-value').isVisible(), 'the first result stays open');
    await context.close();
  });
});
