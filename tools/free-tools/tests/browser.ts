// Shared browser set-up. Uses Playwright if it is available and the Chrome
// already on this computer. Downloads nothing. Each run uses a private profile.
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { server } from '../server.ts';

function findPlaywright(): any {
  const require = createRequire(import.meta.url);
  const store = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm');
  const bundled = existsSync(store)
    ? readdirSync(store).filter((n) => n.startsWith('playwright-core@')).map((n) => join(store, n, 'node_modules/playwright-core'))
    : [];
  for (const place of ['playwright-core', 'playwright', ...bundled]) {
    try { return require(place); } catch { /* try the next place */ }
  }
  return null;
}

export const playwright = findPlaywright();
export const skip = playwright ? false : 'Playwright is not available on this computer';

export async function open() {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  // Set OFFER_SITE, e.g. http://localhost:3000, to test the built page on the website instead of the source.
  const base = process.env.OFFER_SITE ?? `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  const close = async () => { await browser.close(); server.close(); server.closeAllConnections(); };

  /** A clean visitor. Collects page errors and every address requested. */
  const visitor = async (options: Record<string, unknown> = {}, isNew = false) => {
    const context = await browser.newContext({ locale: 'en-GB', ...options });
    // Most tests start after the name and email form. gate.test.ts covers the form itself.
    if (!isNew) await context.addInitScript(() => localStorage.setItem('swo-details', JSON.stringify({ name: 'Test', email: 'test@example.com', tips: false, sent: ['offer', 'assessment', 'calculator', 'checklist', 'prompts', 'diagnostic', 'website-check'] })));
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors: string[] = [];
    const requests: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(e.message));
    page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', (r: any) => requests.push(r.url()));
    return { context, page, errors, requests };
  };
  return { base, close, visitor };
}

export const button = (page: any, name: string) => page.getByRole('button', { name, exact: true });
export const h1 = (page: any): Promise<string> => page.locator('h1').innerText();

/** Same screens and same change events as complete(), without the mouse travel. */
export async function completeFast(page: any, base: string, answers: string) {
  await page.goto(`${base}/assessment`);
  await page.locator('h1').waitFor();
  await page.evaluate((flat: string) => {
    const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
    click('button.primary');
    for (const [n, v] of [['sells', 'services'], ['workers', 'team'], ['preference', 'Unsure']]) click(`input[name=${n}][value="${v}"]`);
    click('button.primary');
    [...'DMSCOA'].forEach((letter, a) => {
      for (let q = 0; q < 4; q++) click(`input[name=${letter}${q + 1}][value="${flat[a * 4 + q]}"]`);
      click('button.primary');
    });
    click('button.primary');
  }, answers.replace(/\s/g, ''));
  await page.locator('.score-value').waitFor();
}

/** Completes the assessment with real pointer clicks. */
export async function complete(page: any, base: string, answers: string, profile = ['services', 'team', 'Unsure']) {
  await page.goto(`${base}/assessment`);
  await button(page, 'Show me what to fix first').click();
  const [sells, workers, preference] = profile;
  await page.locator(`input[name=sells][value="${sells}"]`).check();
  await page.locator(`input[name=workers][value="${workers}"]`).check();
  await page.locator(`input[name=preference][value="${preference}"]`).check();
  await button(page, 'Continue').click();
  const flat = answers.replace(/\s/g, '');
  const letters = 'DMSCOA';
  for (let a = 0; a < 6; a++) {
    await page.locator(`input[name=${letters[a]}1]`).first().waitFor();
    for (let q = 0; q < 4; q++) await page.locator(`input[name=${letters[a]}${q + 1}][value="${flat[a * 4 + q]}"]`).check();
    await button(page, a === 5 ? 'Check my answers' : 'Continue').click();
  }
  await button(page, 'Show my result').click();
  await page.locator('.score-value').waitFor();
}

/** Lists visible text whose contrast with its background is below WCAG AA. */
export function lowContrast(): string[] {
  const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const lum = ([r, g, b]: number[]) => {
    const [x, y, z] = [r, g, b].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const bad: string[] = [];
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (!own || !el.offsetParent) continue;
    let bg = [255, 255, 255];
    for (let p: HTMLElement | null = el; p; p = p.parentElement) {
      const c = parse(getComputedStyle(p).backgroundColor);
      if (c.length === 3 || c[3] === 1) { bg = c; break; }
    }
    const [a, b] = [lum(parse(getComputedStyle(el).color)), lum(bg)].sort((x, y) => y - x);
    if ((a + 0.05) / (b + 0.05) < 4.5) bad.push(el.textContent!.slice(0, 40));
  }
  return bad;
}
