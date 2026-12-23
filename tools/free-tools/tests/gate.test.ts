import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { button, h1, open, skip } from './browser.ts';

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
});
