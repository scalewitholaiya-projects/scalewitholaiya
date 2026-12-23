import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { button, completeFast, h1, open, skip } from './browser.ts';

const TOOLS = [
  ['offer', (p: any) => p.getByRole('button', { name: /I don’t have an offer yet/ })],
  ['assessment', (p: any) => button(p, 'Show me what to fix first')],
  ['calculator', (p: any) => button(p, 'Work out my number')],
  ['checklist', (p: any) => button(p, 'Find my job')],
  ['prompts', (p: any) => button(p, 'Find my template')],
  ['diagnostic', (p: any) => button(p, 'Build my growth plan')],
] as const;
const ASK = 'First, tell us who you are';

describe('name and email come first', { skip }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site.close());

  /** Answers for the website, so no test ever saves a real contact. */
  const listen = async (page: any, status = 200) => {
    const sent: any[] = [];
    await page.route('**/api/tool-lead', (route: any) => { sent.push(route.request().postDataJSON()); return route.fulfill({ status, json: { ok: status === 200 } }); });
    return sent;
  };
  const fill = async (page: any, tips = false) => {
    await page.getByLabel('Your name').fill(' Amina Bello ');
    await page.getByLabel('Your email address').fill('amina@example.com');
    if (tips) await page.getByLabel(/Also email me/).check();
    await button(page, 'Start').click();
  };

  for (const [tool, start] of TOOLS) {
    test(`${tool}: asks first, then opens the first question`, async () => {
      const { page, errors, context } = await site.visitor({}, true);
      const sent = await listen(page);
      await page.goto(`${site.base}/${tool}`);
      await start(page).click();
      assert.equal(await h1(page), ASK);
      assert.equal(await page.getByLabel(/Also email me/).isChecked(), false, 'tips are never ticked for them');
      await button(page, 'Start').click();
      assert.match(await page.locator('#your-name-error').innerText(), /enter your name/);
      assert.match(await page.locator('#your-email-error').innerText(), /full email/);
      assert.deepEqual(sent, []);
      await fill(page);
      assert.notEqual(await h1(page), ASK);
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('swo-details')!).sent.length === 1);
      assert.deepEqual(sent, [{ name: 'Amina Bello', email: 'amina@example.com', tips: false, tool }]);
      assert.deepEqual(errors, []);
      await context.close();
    });
  }

  test('asks once for all six, records each tool, and adds tips once', async () => {
    const { page, context } = await site.visitor({}, true);
    const sent = await listen(page);
    await page.goto(`${site.base}/checklist`);
    await button(page, 'Find my job').click();
    await fill(page, true);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('swo-details')!).sent.length === 1);
    await page.goto(`${site.base}/prompts/library`);
    assert.notEqual(await h1(page), ASK);
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('swo-details')!).sent.length === 2);
    assert.deepEqual(sent.map((s) => [s.tool, s.tips]), [['checklist', true], ['prompts', false]]);
    await button(page, 'Not you?').click();
    assert.equal(await page.evaluate(() => localStorage.getItem('swo-details')), null);
    await context.close();
  });

  test('a direct link to the prompts still asks, and the example never does', async () => {
    const { page, context } = await site.visitor({}, true);
    const sent = await listen(page);
    await page.goto(`${site.base}/prompts/library`);
    assert.equal(await h1(page), ASK);
    await page.goto(`${site.base}/calculator`);
    await button(page, 'See an example first').click();
    assert.notEqual(await h1(page), ASK);
    assert.deepEqual(sent, []);
    await context.close();
  });

  test('if saving fails they can still carry on, and it tries again next time', async () => {
    const { page, context } = await site.visitor({}, true);
    const sent = await listen(page, 502);
    await page.goto(`${site.base}/assessment`);
    await button(page, 'Show me what to fix first').click();
    await fill(page);
    assert.notEqual(await h1(page), ASK);
    await page.goto(`${site.base}/assessment`);
    await button(page, 'Show me what to fix first').click();
    assert.notEqual(await h1(page), ASK);
    await page.waitForTimeout(200);
    assert.ok(sent.length >= 2);
    await context.close();
  });

  describe('emailed results', () => {
    const REPORT = 'swo-mailed';
    /** Pretends email is switched on. No real email is ever sent. */
    const emailOn = async (page: any, status = 200) => {
      const mailed: any[] = [];
      await page.route('**/api/tool-result', (route: any) => {
        if (route.request().method() === 'GET') return route.fulfill({ json: { on: true } });
        mailed.push(route.request().postDataJSON());
        return route.fulfill({ status, json: { sent: status === 200 } });
      });
      return mailed;
    };
    test('off: says answers stay here, and shows nothing about email', async () => {
      const { page, context } = await site.visitor({}, true);
      await page.goto(`${site.base}/assessment`);
      await button(page, 'Show me what to fix first').click();
      await page.getByText('Your answers stay on this page and are not sent to us.').waitFor();
      await context.close();
      const old = await site.visitor();
      await completeFast(old.page, site.base, '3333 3333 3333 3333 0000 3333');
      assert.equal(await old.page.locator('.mail-card:visible').count(), 0);
      await old.context.close();
    });

    test('on: tells them first, sends one copy by itself, then only when asked, up to three', async () => {
      const { page, context } = await site.visitor({}, true);
      await listen(page);
      const mailed = await emailOn(page);
      await page.addInitScript(() => { if (!localStorage.getItem('swo-details')) localStorage.setItem('swo-details', JSON.stringify({ name: 'Amina Bello', email: 'amina@example.com', tips: false, sent: ['assessment'], mail: true })); });
      await completeFast(page, site.base, '3333 3333 3333 3333 0000 3333');
      const card = page.locator('.mail-card');
      await card.getByText('We’ve emailed a copy to amina@example.com').waitFor();
      assert.equal(mailed.length, 1);
      assert.deepEqual([mailed[0].tool, mailed[0].email, mailed[0].copy], ['assessment', 'amina@example.com', 1]);
      assert.ok(mailed[0].result.length > 200);
      for (const n of [2, 3]) { await button(page, 'Email me the latest version').click(); await page.waitForFunction((want: number) => JSON.parse(localStorage.getItem('swo-mailed')!).counts.assessment === want, n); }
      assert.equal(await button(page, 'Email me the latest version').count(), 0);
      assert.deepEqual(mailed.map((m) => m.copy), [1, 2, 3]);
      assert.ok(!(await page.evaluate((k: string) => localStorage.getItem(k), REPORT)).includes('amina'));
      await context.close();
    });

    test('someone who signed up before email was on is asked, never sent it by surprise', async () => {
      const { page, context } = await site.visitor();
      const mailed = await emailOn(page);
      await completeFast(page, site.base, '3333 3333 3333 3333 0000 3333');
      await button(page, 'Email me my result').waitFor();
      assert.deepEqual(mailed, []);
      await button(page, 'Email me my result').click();
      await page.getByText('We’ve emailed a copy to test@example.com').waitFor();
      await context.close();
    });

    test('a failed email is never called sent, and the example is never emailed', async () => {
      const { page, context } = await site.visitor();
      const mailed = await emailOn(page, 502);
      await completeFast(page, site.base, '3333 3333 3333 3333 0000 3333');
      await button(page, 'Email me my result').click();
      await page.getByText('We couldn’t email it just now.').waitFor();
      assert.equal(await page.getByText('We’ve emailed').count(), 0);
      await page.goto(`${site.base}/calculator`);
      await button(page, 'See an example first').click();
      assert.equal(await page.locator('.mail-card:visible').count(), 0);
      assert.equal(mailed.length, 1);
      await context.close();
    });

    test('the form says a copy will be emailed', async () => {
      const { page, context } = await site.visitor({}, true);
      await listen(page); await emailOn(page);
      await page.goto(`${site.base}/assessment`);
      await button(page, 'Show me what to fix first').click();
      await page.getByText('When you finish, we’ll email you a copy of your result.').waitFor();
      await fill(page);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('swo-details')!).mail), true);
      await context.close();
    });
  });
});
