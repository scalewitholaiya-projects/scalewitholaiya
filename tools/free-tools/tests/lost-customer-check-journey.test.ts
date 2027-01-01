import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { general } from '../src/lost-customer-check/data.v1.ts';
import { button, h1, lowContrast, open, skip } from './browser.ts';

const { COPY, FORM, HEADLINE_WORDS } = general;
const main = (page: any): Promise<string> => page.locator('main').innerText();
type Typed = { sells?: string; decides?: string; asked?: string; booked?: string; worth?: string; currency?: string; speed?: string; second?: string | null };
/** All seven questions, up to the number. "second: null" ticks that nobody can tell. */
async function answer(page: any, base: string, typed: Typed = {}, search = '?headline=a') {
  const v = { sells: 'food', decides: 'me', asked: '40', booked: '7', worth: '1500', currency: 'USD', speed: 'nextday', second: '21', ...typed };
  await page.goto(`${base}/lost-customer-check${search}`);
  await button(page, COPY.start).first().click();
  await page.locator(`input[name=sells][value=${v.sells}]`).check(); await page.locator(`input[name=decides][value=${v.decides}]`).check(); await button(page, COPY.next).click();
  await page.locator('#asked').fill(v.asked);
  if (v.asked === '0') { await button(page, COPY.next).click(); return; }
  await page.locator('#booked').fill(v.booked); await page.locator('#worth').fill(v.worth); await page.locator('#currency').selectOption(v.currency); await button(page, COPY.next).click();
  await page.locator(`input[name=speed][value=${v.speed}]`).check();
  if (v.second === null) await page.locator('#cant-tell').check(); else if (v.asked !== v.booked) await page.locator('#second').fill(v.second!);
  await button(page, COPY.reveal).click();
}
const details = async (page: any) => { await page.locator('#your-name').fill('Layla Haddad'); await page.locator('#your-email').fill('layla@example.com'); await page.locator('#your-phone').fill('+971 50 000 0000'); await button(page, FORM.button).click(); await page.getByText('Your five messages').waitFor(); };
/** What the page sent to one of our own addresses. */
const watch = (page: any, path: string) => { const sent: any[] = []; page.on('request', (r: any) => { if (r.method() === 'POST' && r.url().endsWith(path)) sent.push(r.postDataJSON()); }); return sent; };

describe('lost customer check journey', { skip, concurrency: 3 }, () => {
  let site: Awaited<ReturnType<typeof open>>;
  before(async () => { site = await open(); });
  after(async () => { await site?.close(); });

  test('the number comes before any detail, and nothing leaves the page until they ask for the messages', async () => {
    const { page, errors, context } = await site.visitor({}, true), leads = watch(page, '/api/lead'), tools = watch(page, '/api/tool-lead');
    await answer(page, site.base); assert.match(await h1(page), /About \$3,150 slipped away/); assert.match(await main(page), /12 × 7 ÷ 40 × 1,500/); assert.equal(leads.length + tools.length, 0);
    await button(page, 'Show me the mistake behind it').click(); assert.match(await h1(page), /replying late/); await details(page);
    assert.equal(leads.length, 1); assert.deepEqual(leads[0].answers, { sells: 'food', decides: 'me', currency: 'USD', asked: 40, booked: 7, worth: 1500, speed: 'nextday', second: 21 }); assert.equal(leads[0].whatsapp, false); assert.equal(leads[0].tips, false); assert.equal('headline' in leads[0], false); assert.equal(tools.length, 1);
    const text = await main(page); assert.match(text, /Book a Growth Call/); assert.match(text, /The Lost Customer Audit/); assert.equal(await page.locator('.ready-messages details').count(), 5); assert.deepEqual(errors, []); await context.close();
  });
  test('a smaller business gets the three messages first, and one that loses nothing is told to keep its money', async () => {
    const { page, context } = await site.visitor({}, true); await answer(page, site.base, { asked: '9', booked: '3', worth: '200', second: '2' }); await button(page, 'Show me the mistake behind it').click(); await button(page, FORM.skip).click();
    const text = await main(page); assert.match(text, /The One-Sitting Growth Plan/); assert.doesNotMatch(text, /Lost Customer Audit|patient|practice/i); assert.equal(await page.getByRole('link', { name: 'Open the three messages' }).getAttribute('href'), '/win-back'); assert.match(await page.getByRole('link', { name: 'Ask for my plan' }).getAttribute('href'), /^https:\/\/wa\.me\/2348100985574/);
    await answer(page, site.base, { asked: '30', booked: '12', speed: 'minutes', second: '18' }); assert.match(await h1(page), /Nobody was forgotten/); await button(page, 'Show me how to keep it that way').click(); await button(page, FORM.skip).click(); assert.match(await main(page), /we won’t offer it to you today/); await context.close();
  });
  test('nobody asked, nobody booked, and nobody keeps a list', async () => {
    const { page, context } = await site.visitor({}, true); await answer(page, site.base, { asked: '0' }); assert.match(await h1(page), /Nobody asked/); await button(page, 'What should I do first?').click(); assert.match(await main(page), /First, get people to ask/);
    await answer(page, site.base, { booked: '0', second: '4' }); assert.match(await h1(page), /Nobody bought/); assert.match(await main(page), /we won’t guess a total/);
    await answer(page, site.base, { asked: '60', booked: '10', second: null }); assert.match(await h1(page), /^Up to \$/); await button(page, 'Show me the mistake behind it').click(); assert.match(await h1(page), /keeping no list/); await context.close();
  });
  test('missing and impossible answers are explained, and Back keeps what they typed', async () => {
    const { page, context } = await site.visitor({}, true); await page.goto(`${site.base}/lost-customer-check`); await button(page, COPY.start).first().click(); await button(page, COPY.next).click(); assert.equal(await page.getByText('Please choose one.').count(), 2);
    await page.locator('input[name=sells][value=school]').check(); await page.locator('input[name=decides][value=me]').check(); await button(page, COPY.next).click();
    await page.locator('#asked').fill('10'); await page.locator('#booked').fill('12'); await page.locator('#worth').fill('2.5'); await button(page, COPY.next).click(); assert.match(await main(page), /can’t be more than the 10 who asked/); assert.match(await main(page), /whole number/);
    await page.locator('#booked').fill('2'); await page.locator('#worth').fill('2,000'); await button(page, COPY.next).click(); assert.match(await main(page), /8 people asked and didn’t buy/); await page.goBack(); assert.equal(await page.locator('#worth').inputValue(), '2,000'); assert.match(page.url(), /lost-customer-check$/); await context.close();
  });
  test('each visitor keeps one headline, and is counted once for each step', async () => {
    const { page, context } = await site.visitor({}, true), steps = watch(page, '/api/check'); await page.goto(`${site.base}/lost-customer-check`); const first = await h1(page), letter = first === HEADLINE_WORDS.a.join(' ') ? 'a' : 'b'; assert.equal(first, HEADLINE_WORDS[letter].join(' '));
    await page.reload(); assert.equal(await h1(page), first); await answer(page, site.base, {}, ''); await answer(page, site.base, {}, ''); assert.deepEqual(steps, ['seen', 'started', 'number'].map((step) => ({ headline: letter, step, check: 'general' }))); assert.equal(await page.evaluate(() => localStorage.getItem('swo-headline-customers')), `${letter}3`);
    const leads = watch(page, '/api/lead'); await button(page, 'Show me the mistake behind it').click(); await details(page); assert.equal(leads[0].headline, letter); await context.close();
  });
  test('the messages still come when the details can’t be saved', async () => {
    const { page, context } = await site.visitor({}, true); await page.route('**/api/lead', (r: any) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await answer(page, site.base); await button(page, 'Show me the mistake behind it').click(); await details(page); assert.ok((await main(page)).includes(FORM.failed)); assert.equal(await page.locator('.ready-messages details').count(), 5); await context.close();
  });
  for (const width of [320, 390, 820, 1440]) test(`fits ${width} pixels, with clear colours and big enough buttons`, async () => {
    const { page, errors, context } = await site.visitor({ viewport: { width, height: 800 }, reducedMotion: 'reduce' }, true);
    const look = async (name: string) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${name} is too wide`); assert.deepEqual(await page.evaluate(lowContrast), [], name); const tiny = await page.evaluate(() => [...document.querySelectorAll('main button, main summary, main label.option, main select')].filter((e) => { const b = e.getBoundingClientRect(); return b.height && b.height < 24; }).map((e) => e.textContent)); assert.deepEqual(tiny, [], name); };
    await page.goto(`${site.base}/lost-customer-check?headline=a`); await look('start'); await answer(page, site.base, { sells: 'trade', asked: '640', booked: '110', worth: '90000', currency: 'GBP', second: '180' }); await look('number'); await button(page, 'Show me the mistake behind it').click(); await look('mistake'); await details(page); await look('messages'); assert.deepEqual(errors, []); await context.close();
  });
  test('it works with the keyboard alone, and the title of each screen is read out', async () => {
    const { page, context } = await site.visitor({}, true); await page.goto(`${site.base}/lost-customer-check?headline=b`); await button(page, COPY.start).first().focus(); await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
    await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); assert.match(await h1(page), /Now think back/); await context.close();
  });
});
