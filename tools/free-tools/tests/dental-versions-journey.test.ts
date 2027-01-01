// The three tools that have a dental version, opened side by side in a real browser: each says whose it is, links to its own side, and saves it.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { button, h1, lowContrast, open, skip } from './browser.ts';

const ANY_DENTAL = /dent(al|ist)|patient|braces|aligner|implant|tooth|teeth|practice\b/i;
describe('two versions', { skip }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site.close());
  const links = (page: any): Promise<string[]> => page.locator('a[href^="/"]').evaluateAll((all: HTMLAnchorElement[]) => all.map((a) => a.getAttribute('href')!));
  const WRONG = { general: ['/lost-patient-check', '/pricing', '/websites', '/'], dental: ['/lost-customer-check', '/services', '/start'] };

  for (const tool of ['website-check', 'prompts', 'assessment']) for (const side of ['general', 'dental'] as const) {
    test(`${tool}, ${side}: its own words, its own links, and it says which side it is when it saves`, async () => {
      const { page, context, errors } = await site.visitor({}, true), saved: any[] = [], path = `/${tool}${side === 'dental' ? '/dental' : ''}`;
      await page.route('**/api/tool-lead', (r: any) => { saved.push(r.request().postDataJSON()); return r.fulfill({ json: { ok: true } }); });
      await page.route('**/api/website-check', (r: any) => r.fulfill({ json: { ok: true, host: 'x.example', readable: true, seen: { seconds: 1 }, checks: { says: 'no', next: 'no', whatsapp: 'no', proof: 'no', reach: 'yes', phone: 'yes', speed: 'yes', safe: 'yes', google: 'no', share: 'yes' } } }));
      const fits = async () => {
        const text = `${await page.title()} ${await page.locator('body').innerText()}`;
        if (side === 'general') assert.doesNotMatch(text, ANY_DENTAL); else assert.doesNotMatch(text, /customer|your business\b/i);
        for (const href of await links(page)) assert.ok(!WRONG[side].some((w) => href === w && !(w === '/' && side === 'dental') || (w !== '/' && href.startsWith(`${w}#`))), `${path} links to ${href}`);
        assert.deepEqual(await page.evaluate(lowContrast), []); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      };
      await page.goto(site.base + path); await page.locator('h1').waitFor(); await fits(); assert.equal(await page.locator('#brand').getAttribute('href'), side === 'dental' ? '/' : '/start');
      await button(page, 'See an example first').click(); await page.locator('.sample-banner').waitFor(); await fits(); assert.equal(saved.length, 0);
      await page.goto(site.base + path); await page.locator('h1').waitFor();
      if (tool === 'website-check') { await page.locator('#address').fill('x.example'); await button(page, 'Check my website').click(); } else if (tool === 'prompts') await button(page, 'Find my template').click(); else await button(page, 'Show me what to fix first').click();
      assert.equal(await h1(page), 'First, tell us who you are'); await page.locator('#your-name').fill('Layla Haddad'); await page.locator('#your-email').fill('layla@example.com'); await button(page, 'Start').click();
      await page.waitForFunction(() => document.querySelector('h1')?.textContent !== 'First, tell us who you are'); await page.waitForTimeout(300);
      assert.deepEqual(saved.map((s) => [s.tool, s.pathway]), [[tool, side]]); assert.ok(new URL(page.url()).pathname.startsWith(path)); await fits(); assert.deepEqual(errors, []); await context.close();
    });
  }
});
