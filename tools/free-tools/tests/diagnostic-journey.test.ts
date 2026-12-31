import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COPY } from '../src/diagnostic/data.v1.ts';
import { button, h1, lowContrast, open, skip } from './browser.ts';

const EXAMPLE = '2222 1111 0101 2222 1111 3333';
const main = (page: any): Promise<string> => page.locator('main').innerText();
const pick = async (page: any, values: Record<string, string>) => { for (const [n, v] of Object.entries(values)) await page.locator(`input[name="${n}"][value="${v}"]`).check(); };
const next = (page: any) => button(page, 'Continue').click();

async function begin(page: any, base: string, more: Record<string, string> = {}) {
  await page.goto(`${base}/diagnostic`);
  await button(page, COPY.start).click();
  await pick(page, { aim: 'sales', sells: 'services', workers: 'solo', preference: 'Sales', period: 'days', ...more });
  await next(page);
}
async function check(page: any, answers = EXAMPLE) {
  await page.locator('input[name=D1]').first().waitFor();
  await page.evaluate((flat: string) => {
    const click = (q: string) => document.querySelector<HTMLElement>(q)!.click();
    [...'DMSCOA'].forEach((letter, a) => { for (let q = 0; q < 4; q++) click(`input[name=${letter}${q + 1}][value="${flat[a * 4 + q]}"]`); click('button.primary'); });
  }, answers.replace(/\s/g, ''));
  await page.locator('#field-money').waitFor();
}
async function money(page: any, more: Record<string, string> = {}) {
  await pick(page, { money: 'yes' });
  await next(page);
  await pick(page, { unit: 'enquiry', mode: 'detailed', evidence: 'records', basis: 'target' });
  await page.locator('#currency').fill('NGN');
  await page.locator('#month').selectOption({ index: 1 });
  await next(page);
  const values: Record<string, string> = { N: '200', engaged: '120', wins: '18', V: '500', cost: '300', E1: '90', C: '500', S: '3000', K: '', ...more };
  for (const k of ['N', 'engaged', 'wins', 'V', 'cost']) await page.locator(`#${k}`).fill(values[k]);
  await next(page);
  for (const k of ['E1', 'C', 'S', 'K']) await page.locator(`#${k}`).fill(values[k]);
  await next(page);
}
async function jobs(page: any) {
  await pick(page, { jobs: 'yes' });
  await next(page);
  await button(page, 'Customer support').click();
  await page.locator('input[value=c1]').check();
  await next(page);
  for (const [k, v] of Object.entries({ F: '40', T: '6', R: '2', W: '20' })) await page.locator(`#${k}`).fill(v);
  await pick(page, { p: '2', d: '2', u: '1', sensitive: 'no', approved: 'yes', timing: 'measured' });
  await button(page, 'Compare my jobs').click();
  await button(page, 'Do the safety checks').click();
  for (let n = 1; n <= 10; n++) await pick(page, { [`check-${n}`]: n <= 5 ? 'yes' : 'no' });
  await next(page);
}
async function finish(page: any, more: Record<string, string> = {}) {
  await pick(page, { owner: 'me', time: 'some', ...more });
  await button(page, 'Check my answers').click();
  await button(page, 'Show my plan').click();
  await page.locator('.priorities').waitFor();
}

describe('growth plan journey', { skip, concurrency: 2 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(() => site?.close());

  test('the full journey: three figures, one plan, an edit that changes it and changes back; nothing sent or stored', async () => {
    const { page, errors, requests, context } = await site.visitor();
    await begin(page, site.base);
    const loaded = requests.length;
    await check(page);
    await money(page);
    await jobs(page);
    await finish(page);
    assert.equal(await h1(page), 'Start here: A way to stop it');
    assert.match(await page.locator('.big-numbers').innerText(), /52\.8%[\s\S]*1,300[\s\S]*2 hours 20 minutes/);
    assert.equal(await page.locator('.invite').count(), 1);

    await button(page, 'Edit my answers').click();
    await page.getByText('Look at them or change one').click();
    await button(page, 'Change AI and customer details').click();
    await pick(page, { A1: '0' });
    await page.waitForFunction(() => document.getElementById('live')!.textContent!.includes('cleared'));
    await button(page, 'Check my answers').click();
    await button(page, 'Show my plan').click();
    assert.equal(await h1(page), 'Start here: What AI is allowed to see');
    assert.match(await page.locator('.card.safety').first().innerText(), /made-up examples only/);
    assert.match(await main(page), /Treat this as an example only/);
    await button(page, 'Edit my answers').click();
    await page.getByText('Look at them or change one').click();
    await button(page, 'Change AI and customer details').click();
    await pick(page, { A1: '3' });
    await button(page, 'Check my answers').click();
    await button(page, 'Show my plan').click();
    assert.equal(await h1(page), 'Start here: A way to stop it');

    assert.deepEqual(requests.slice(loaded).filter((u) => !u.endsWith('/mark.svg') && !u.endsWith('/api/lead')), []);
    assert.ok(requests.every((u) => u.startsWith(site.base)));
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage).filter((k) => k !== 'swo-details').length, sessionStorage.length, document.cookie, location.search, location.hash]), [0, 0, '', '', '']);
    page.on('dialog', (d: any) => d.accept());
    await page.reload();
    assert.equal(await h1(page), 'There’s nothing here yet');
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('skipping to the plan: two questions, no money or time, and parts can be added later', async () => {
    const { page, errors, context } = await site.visitor();
    await begin(page, site.base, { aim: 'unsure' });
    await check(page, '3'.repeat(24));
    await button(page, 'Skip to my plan').click();
    await finish(page);
    assert.equal(await h1(page), 'Start here: Test it on purpose');
    assert.equal(await page.locator('.big-numbers li').count(), 1);
    assert.match(await main(page), /Your sales numbers cover\s+Left out for now[\s\S]*Not known yet/);
    await button(page, 'Choose a job').click();
    await jobs(page);
    assert.equal(await h1(page), 'Does this look right?', 'back to the summary, not through the journey again');
    await button(page, 'Show my plan').click();
    assert.match(await page.locator('.big-numbers').innerText(), /100\.0%[\s\S]*2 hours 20 minutes/);
    assert.equal(await page.locator('.big-numbers li').count(), 2);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('no job is picked for the visitor, and earlier numbers are only reused when they say so', async () => {
    const { page, context } = await site.visitor();
    await begin(page, site.base);
    await check(page);
    await money(page);
    assert.match(await page.locator('p.note').innerText(), /An idea from your answers: “Spot prices/);
    await pick(page, { jobs: 'yes' });
    await next(page);
    assert.equal(await page.locator('input[name=job]:checked').count(), 0);
    await button(page, 'Back').click();
    await button(page, 'Back').click();
    await page.evaluate(() => { history.pushState(null, '', '/diagnostic/money'); dispatchEvent(new PopStateEvent('popstate')); });
    assert.ok(!(await button(page, 'Continue').isVisible()), 'the visitor must choose');
    await button(page, 'Use my earlier answers').click();
    assert.equal(await page.locator('#currency').inputValue(), 'NGN – Nigerian Naira');
    await button(page, 'Back').click();
    await button(page, 'Start fresh').click();
    assert.equal(await page.locator('#currency').inputValue(), '');
    assert.equal(await page.locator('input:checked').count(), 0);
    await context.close();
  });

  test('“Some of them” lets the visitor mark guesses, and the plan lists them', async () => {
    const { page, context } = await site.visitor();
    await begin(page, site.base);
    await check(page);
    await money(page);
    await page.evaluate(() => { history.pushState(null, '', '/diagnostic/money'); dispatchEvent(new PopStateEvent('popstate')); });
    await pick(page, { money: 'some' });
    await button(page, 'Use my earlier answers').click();
    await next(page);
    await page.locator('input[name=wins-guess]').check();
    await next(page);
    await next(page);
    await pick(page, { jobs: 'no' });
    await next(page);
    await finish(page);
    assert.equal(await h1(page), 'Start here: Count one full month first');
    assert.match(await main(page), /The numbers you guessed\s+How many bought: 18/);
    await context.close();
  });

  test('nobody in charge, and less than an hour: one step only', async () => {
    const { page, context } = await site.visitor();
    await begin(page, site.base, { period: 'other' }).catch(() => {});
    assert.equal(await page.evaluate(() => document.activeElement!.id), 'periodName');
    await page.locator('#periodName').fill('<b>March</b>');
    await next(page);
    assert.match(await page.locator('.note').first().innerText(), /<b>March<\/b>/);
    await check(page);
    await button(page, 'Skip to my plan').click();
    await button(page, 'Check my answers').click();
    assert.equal(await page.evaluate(() => (document.activeElement as HTMLInputElement).name), 'owner');
    await finish(page, { owner: 'undecided', time: 'under' });
    assert.equal(await h1(page), 'Start here: Put one person in charge');
    assert.equal(await page.locator('.priorities li').count(), 1);
    assert.equal(await page.locator('main b').count(), 0, 'typed text never becomes page code');
    await context.close();
  });

  test('changing the review day or the start day updates the plan and the PDF, without starting over', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/diagnostic`);
    await button(page, COPY.sample).click();
    await page.locator('#plan-start').fill('2026-03-02');
    assert.equal(await page.locator('#review').inputValue(), '2026-03-31');
    assert.equal(await page.locator('dd', { hasText: /^31 Mar 2026$/ }).count(), 3, 'at a glance, the card and the one-page plan agree');
    await page.locator('#review').fill('2026-04-10');
    assert.equal(await page.locator('dd', { hasText: /^10 Apr 2026$/ }).count(), 3);
    const [pdf] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(readFileSync(await pdf.path(), 'latin1'), /10 Apr 2026/);
    await context.close();
  });

  test('example is labelled, cannot book, and never becomes the visitor’s answers', async () => {
    const { page, errors, context } = await site.visitor();
    await page.goto(`${site.base}/diagnostic`);
    await button(page, COPY.sample).click();
    assert.match(await page.locator('.sample-banner').innerText(), /made-up example/);
    assert.equal(await page.locator('.invite button, #email-result').count(), 0);
    await button(page, 'Use my own business').click();
    assert.equal(await page.locator('input:checked').count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  });

  test('five buttons, WhatsApp words without answers, no email form, going back to the first page, start again', async () => {
    const { page, errors, context } = await site.visitor({ permissions: ['clipboard-read', 'clipboard-write'] });
    await begin(page, site.base);
    await check(page);
    await button(page, 'Skip to my plan').click();
    await finish(page);
    await page.evaluate(() => { (window as any).printed = 0; window.print = () => { (window as any).printed++; }; });
    const [pdf] = await Promise.all([page.waitForEvent('download'), button(page, 'Save').click()]);
    assert.match(pdf.suggestedFilename(), /^growth-plan-\d{4}-\d\d-\d\d\.pdf$/);
    assert.equal(await page.evaluate(() => (window as any).printed), 0);
    await button(page, 'Print').click();
    assert.equal(await page.evaluate(() => (window as any).printed), 1);
    await button(page, 'Copy as plain text').click();
    await page.getByText('Report copied.').first().waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /YOUR PLAN AT A GLANCE/);
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); });
    await button(page, 'Copy as plain text').click();
    await page.getByText('Copying was blocked.').first().waitFor();
    // The link is read, never opened, so no one is contacted.
    await button(page, 'Message Ismail on WhatsApp').click();
    const link = new URL(await page.getByRole('link', { name: 'Open WhatsApp' }).getAttribute('href'));
    assert.deepEqual([link.origin + link.pathname, [...link.searchParams]], ['https://wa.me/2348100985574', [['text', COPY.inviteRequest]]]);
    await page.keyboard.press('Escape');
    // Until email sending is connected, the site must not ask for an address.
    assert.equal(await page.locator('#email-result, input[type=email]').count(), 0);
    await page.evaluate(() => { history.pushState(null, '', '/diagnostic'); dispatchEvent(new PopStateEvent('popstate')); });
    await button(page, 'Carry on with my answers').click();
    assert.equal(await h1(page), 'Does this look right?');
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
      const look = async (where: string) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} overflows at ${width}`);
        assert.deepEqual(await page.evaluate(lowContrast), [], where);
      };
      await page.goto(`${site.base}/diagnostic`);
      await look('landing');
      await button(page, COPY.start).click();
      await next(page);
      await look('start with errors');
      await pick(page, { period: 'other' });
      await page.locator('#periodName').fill('w'.repeat(60));
      await pick(page, { aim: 'sales', sells: 'services', workers: 'team', preference: 'Unsure' });
      await next(page);
      await look('first part');
      await check(page, 'UX01'.repeat(6));
      await look('money offer');
      await money(page, { V: '900000000000', cost: '1', C: '900000000000', S: '900000000000', K: '3' });
      await look('jobs offer');
      await jobs(page);
      await look('owner');
      await pick(page, { owner: 'named' });
      await page.locator('#ownerName').fill('W'.repeat(60));
      await pick(page, { time: 'some' });
      await button(page, 'Check my answers').click();
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await look('summary');
      await button(page, 'Show my plan').click();
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      await look('results');
      await button(page, 'Change this plan').click();
      assert.equal(await page.locator('#plan-owner, #plan-review').count(), 0, 'one owner and one review day, set in one place');
      await look('one-page plan');
      await button(page, 'Save my plan').click();
      assert.match(await h1(page), /^Start here/);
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
    await page.goto(`${site.base}/diagnostic`);
    await page.waitForTimeout(3000);
    assert.equal(await page.locator('svg.after').count(), 0, 'nothing plays by itself');
    await inFrame('landing');
    await begin(page, site.base);
    await check(page);
    await button(page, 'Skip to my plan').click();
    await inFrame('owner');
    await page.goto(`${site.base}/diagnostic`, { waitUntil: 'load' }).catch(() => {});
    await button(page, COPY.sample).click();
    await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    assert.equal(await page.locator('details:not([open])').count(), 0);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('button:visible, input:visible, footer:visible, nav:visible, .invite:visible').count(), 0);
    for (const width of [672, 695]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await context.close();
  });

  test('shortest journey by keyboard only', async () => {
    const { page, context } = await site.visitor();
    await page.goto(`${site.base}/diagnostic`);
    const tabTo = async (selector: string) => {
      for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await page.evaluate((s: string) => document.activeElement!.matches(s), selector)) return; }
      assert.fail(`could not reach ${selector} with Tab`);
    };
    const go = async (selector = 'button.primary') => { await tabTo(selector); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H1'); };
    const choose = async (names: string[]) => { for (const n of names) { await tabTo(`[name="${n}"]`); await page.keyboard.press('Space'); } };
    await go();
    await choose(['aim', 'sells', 'workers', 'preference', 'period']);
    await go();
    for (const letter of 'DMSCOA') { await choose([1, 2, 3, 4].map((n) => `${letter}${n}`)); await go(); }
    await go('button.link');
    await choose(['owner', 'time']);
    await go();
    await go();
    assert.match(await h1(page), /^Start here/);
    await tabTo('.jump button');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement!.tagName), 'H2', 'jumping moves the keyboard too');
    await context.close();
  });

  test('direct links start fresh, and a tool on hold is linked only from another one on hold', async () => {
    const { page, context } = await site.visitor();
    for (const path of ['results', 'summary', 'money', 'job/2', 'area/3', 'anything']) {
      await page.goto(`${site.base}/diagnostic/${path}`);
      assert.equal(await h1(page), 'There’s nothing here yet');
    }
    for (const tool of ['assessment', 'calculator', 'prompts']) { await page.goto(`${site.base}/${tool}`); await button(page, 'See an example first').click(); assert.equal(await page.locator('a[href="/diagnostic"], a[href="/offer"], a[href="/checklist"]').count(), 0, tool); }
    for (const tool of ['checklist']) {
      await page.goto(`${site.base}/${tool}`);
      const link = page.locator('a[href="/diagnostic"]');
      await button(page, 'See an example first').click();
      assert.equal(await link.count(), 1, tool);
      assert.equal(await link.getAttribute('target'), '_blank');
    }
    await context.close();
  });
});
