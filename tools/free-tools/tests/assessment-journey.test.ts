import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTACT } from '../src/contact.ts';
import { COPY } from '../src/assessment/data.v1.ts';
// Read as text: ui.ts needs a browser.
const BOOK_BUTTON = 'Book a Growth Call';
const WHATSAPP_BUTTON = 'Message Ismail on WhatsApp';
import { button, complete, completeFast, h1, open, skip } from './browser.ts';

describe('visitor journey', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('solo owner completes, edits, sees the change, and refresh clears it', async () => {
    const { page, errors, requests, context } = await site.visitor();
    await complete(page, site.base, '2222 1111 0101 2222 1111 3333', ['services', 'solo', 'Sales']);
    assert.equal(await page.locator('.score-value').innerText(), '52.8%');
    assert.match(await page.locator('.priorities').innerText(), /One list of everyone who asked[\s\S]*Fast replies[\s\S]*A day to follow up/);
    assert.match(await page.locator('.priorities').innerText(), /You/);
    assert.ok(await page.locator('.plan').isVisible(), 'the full result shows before any email is given');
    const loaded = requests.length;

    await button(page, 'Edit my answers').click();
    await button(page, 'Change Sales').click();
    assert.ok(await page.locator('input[name=S2][value="1"]').isChecked(), 'answers are kept');
    await page.locator('input[name=S1][value="3"]').check();
    await page.waitForFunction(() => document.getElementById('live')!.textContent!.includes('cleared'));
    await button(page, 'Check my answers').click();
    // The old result is gone, so Forward or a results address cannot show it.
    await page.evaluate(() => { history.pushState(null, '', '/assessment/results'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.equal(await h1(page), 'Does this look like your business?');
    await button(page, 'Show my result').click();
    assert.equal(await page.locator('.score-value').innerText(), '56.9%');
    assert.doesNotMatch(await page.locator('.priorities').innerText(), /One list of everyone/);

    // Chrome asks for the tab icon again after each screen change. Nothing else may be asked for.
    assert.deepEqual(requests.slice(loaded).filter((u) => !u.endsWith('/mark.svg')), [], 'no requests after the page loads');
    assert.ok(requests.every((u) => u.startsWith(site.base)), 'nothing leaves this computer');
    const stored = await page.evaluate(() => [Object.keys(localStorage).filter((k) => k !== 'swo-details').length, sessionStorage.length, document.cookie, location.search, location.hash]);
    assert.deepEqual(stored, [0, 0, '', '', '']);

    page.on('dialog', (d: any) => d.accept());
    await page.reload();
    assert.equal(await h1(page), 'There’s nothing here yet');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('every required fixture shows correctly on screen', async () => {
    const cases: [string, string, RegExp][] = [
      ['3'.repeat(24), '100.0%', /Test it on purpose/],
      ['0'.repeat(24), '0.0%', /What AI is allowed[\s\S]*When people say stop[\s\S]*A person checks first/],
      ['U'.repeat(24), 'Not enough answers yet', /look at your last three examples/],
      ['X'.repeat(24), 'Nothing to score yet', /Check what applies/],
      ['3'.repeat(20) + 'U333', '100.0%', /What AI is allowed/],
      ['XXXX' + '2'.repeat(20), '66.7%', /check this each week/],
    ];
    for (const [answers, score, priorities] of cases) {
      const { page, errors, context } = await site.visitor();
      await completeFast(page, site.base, answers);
      assert.equal(await page.locator('.score-value').innerText(), score);
      assert.match(await page.locator('.priorities').innerText(), priorities);
      const hold = /[013UX]/.test(answers.slice(20).replace(/[23]/g, ''));
      assert.equal(await page.locator('.safety').count(), hold ? 1 : 0);
      const text = await page.locator('main').innerText();
      assert.doesNotMatch(text, /NaN|Infinity|undefined|null/);
      if (hold) assert.doesNotMatch(text, /use what works in more places|one small automation/);
      assert.deepEqual(errors, []);
      await context.close();
    }
  });

  test('missing answers show an error beside the field and take focus', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/assessment`);
    await button(page, 'Show me what to fix first').click();
    await button(page, 'Continue').click();
    assert.equal(await page.locator('#sells-error').innerText(), 'Please choose one.');
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).name), 'sells');
    for (const [n, v] of [['sells', 'products'], ['workers', 'team'], ['preference', 'Unsure']]) await page.locator(`input[name=${n}][value="${v}"]`).check();
    await button(page, 'Continue').click();
    assert.match(await page.locator('main').innerText(), /part 1 of 6[\s\S]*orders and deliveries/i);
    assert.equal(await page.locator('input:checked').count(), 0, 'nothing is preselected');
    await page.locator('input[name=D1][value="2"]').check();
    await button(page, 'Continue').click();
    assert.equal(await page.locator('#D1-error').innerText(), '');
    assert.match(await page.locator('#D2-error').innerText(), /Please choose one/);
    await button(page, 'Back').click();
    assert.ok(await page.locator('input[name=sells][value=products]').isChecked());
    await button(page, 'Continue').click();
    assert.ok(await page.locator('input[name=D1][value="2"]').isChecked());
    await context.close();
  });

  test('worked example is labelled, blocks review requests and never becomes own answers', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/assessment`);
    await button(page, 'See an example first').click();
    assert.equal(await h1(page), 'Put every enquiry in one list');
    assert.match(await page.locator('.sample-banner').innerText(), /made-up example/);
    assert.equal(await page.getByRole('link', { name: BOOK_BUTTON }).count(), 0);
    assert.equal(await button(page, WHATSAPP_BUTTON).count(), 0);
    assert.equal(await page.locator('#email-result').count(), 0);
    await page.evaluate(() => { history.pushState(null, '', '/assessment/review'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.equal(await h1(page), 'Does this look like your business?');
    await button(page, 'Check my own business').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.equal(await page.locator('.sample-banner').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('booking opens Calendly, and WhatsApp has the right number and no answers in the link', async () => {
    const { page, errors, context } = await site.visitor();
    await completeFast(page, site.base, '0'.repeat(24));
    assert.equal(await page.getByRole('link', { name: BOOK_BUTTON }).getAttribute('href'), CONTACT.booking);
    await button(page, WHATSAPP_BUTTON).click();
    assert.equal(await page.locator('dialog').count(), 1);
    // The link is read, never opened, so no one is contacted.
    const link = new URL(await page.getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href'));
    assert.equal(link.origin + link.pathname, 'https://wa.me/2348100985574');
    assert.deepEqual([...link.searchParams], [['text', COPY.inviteRequest]]);
    await page.keyboard.press('Escape');
    // The browser tells the page a moment after it has closed the box.
    await page.locator('dialog').waitFor({ state: 'detached', timeout: 1000 });
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('no email form until sending is connected, and only tools on the website are linked', async () => {
    const { page, context } = await site.visitor();
    await completeFast(page, site.base, '0'.repeat(24));
    assert.equal(await page.locator('#email-result, input[type=email]').count(), 0);
    assert.deepEqual((await page.locator('main a[href^="/"]').evaluateAll((links: HTMLAnchorElement[]) => links.map((a) => a.getAttribute('href')))).filter((x: string) => !['/lost-customer-check', '/prompts', '/website-check', '/services#start-small'].includes(x)), []);
    await context.close();
  });

  test('direct links without state offer a fresh start', async () => {
    const { page, context } = await site.visitor();
    for (const path of ['results', 'summary', 'area/3', 'review', 'anything']) {
      await page.goto(`${site.base}/assessment/${path}`);
      assert.equal(await h1(page), 'There’s nothing here yet');
    }
    await context.close();
  });

  test('start again asks first; copying works and has a manual fallback', async () => {
    const { page, context } = await site.visitor({ permissions: ['clipboard-read', 'clipboard-write'] });
    await completeFast(page, site.base, '3'.repeat(24));
    // Save, Print, Copy, Edit and Start again are five separate buttons.
    await page.evaluate(() => { (window as any).printed = 0; window.print = () => { (window as any).printed++; }; });
    const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(download.suggestedFilename(), /^business-check-\d{4}-\d\d-\d\d\.pdf$/);
    assert.equal(readFileSync(await download.path()).subarray(0, 5).toString(), '%PDF-');
    assert.equal(await page.evaluate(() => (window as any).printed), 0, 'Save never opens the print window');
    await button(page, 'Print').click();
    assert.equal(await page.evaluate(() => (window as any).printed), 1);
    assert.equal(await button(page, 'Edit my answers').count(), 1);

    await button(page, 'Copy as plain text').click();
    await page.getByText('Report copied.').first().waitFor();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, /OVERALL SCORE\s+100\.0%/);

    await button(page, WHATSAPP_BUTTON).click();
    await button(page, 'Copy the message').click();
    await page.getByText('It has not been sent').first().waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), COPY.inviteRequest);
    await button(page, 'Close').click();

    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); });
    await button(page, 'Copy as plain text').click();
    const selected = await page.locator('#copy-status textarea').evaluate((t: HTMLTextAreaElement) => t.selectionEnd - t.selectionStart === t.value.length && t.value.length > 500 && document.activeElement === t);
    assert.ok(selected);

    await button(page, 'Start again').click();
    await button(page, 'Cancel').click();
    assert.equal(await page.locator('.score-value').innerText(), '100.0%');
    await button(page, 'Start again').click();
    await button(page, 'Clear and start again').click();
    assert.equal(await h1(page), 'How many customers are you losing without knowing it?');
    await button(page, 'Show me what to fix first').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    await context.close();
  });
});
