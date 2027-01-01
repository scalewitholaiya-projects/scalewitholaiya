// The two brand kits, and the free one for clients who pay $1,000 or more at once (agreed 31 December 2026). Every person here is made up.
import assert from 'node:assert/strict';
import { agreement } from '../../src/content/agreements.ts';
import { describe, test } from 'node:test';
import { GIFT_FROM, KIT_DIFFERENCE, KIT_PRICES, bringsBranding, freeBrandingAnswer, kitCostAnswer, kitTermsAnswer, kits } from '../../src/content/brand-kits.ts';
import { SMALL, STAGES_OF, TESTS, proposal, quotation, type Block, type Build, type Facts, type QuoteFacts } from '../../src/content/papers.ts';
import { packages, pricingFaqs, startSmall } from '../../src/content/pricing.ts';
import { SERVICES } from '../../src/content/sales.ts';
import { freeWebsiteAnswer, sitePrice } from '../../src/content/websites.ts';

const BUILDS: Build[] = ['starter', 'smaller', 'accelerator', 'transformation', 'site-crm'];
const client = { legal: 'Made Up Ltd', address: 'Lagos', signer: 'A Person', role: 'Owner', email: 'a@example.com' };
const facts = (service: Build, more: Partial<Facts> = {}): Facts => ({
  no: 'P-1', date: '31 December 2026', service, serviceName: service, naira: false, client, brand: true,
  total: '$100', parts: [['First half', 'Before we start', '$50'], ['Second half', 'When it passes your tests', '$50']], stages: ['$20', '$30', '$30', '$20'], priced: '31 December 2026', holds: '7 January 2027', start: '11 January 2027', handover: '1 February 2027',
  told: 'Enquiries wait.', numbers: [], software: '$40', tools: 'email', access: 'calendar', keeper: 'A Person', holders: 'Google', departments: 'sales', assistants: 'enquiries', systems: 'calendar', app: 'a page', ...more,
});
const quote = (service: string, more: Partial<QuoteFacts> = {}): QuoteFacts => ({ no: 'Q-1', date: '31 December 2026', service, serviceName: service, naira: false, client, brand: true, price: '$100', total: '$100', holds: '7 January 2027', work: SMALL[service].work, ready: '4 March 2027', not: SMALL[service].not, siteBy: '18 March 2027', hosting: '$60', ...more });
const words = (b: Block[]) => JSON.stringify(b);

describe('the brand kits', () => {
  test('two prices, and the difference between them', () => {
    assert.deepEqual([KIT_PRICES, KIT_DIFFERENCE, GIFT_FROM, kits.map((k) => k.price)], [{ small: 350, full: 950 }, 600, 1000, ['$350', '$950']]);
    for (const p of ['$350', '$950', 'five post designs', 'either packaging or signs']) assert.ok(kitCostAnswer.includes(p), p);
    assert.deepEqual(startSmall.find((s) => s.name === 'Brand Kits')!.prices.map((p) => p.price), ['$350', '$950']);
  });
  test('a paid kit’s payment, time and changes, as agreed', () => {
    for (const t of [/half before we start and half when your kit is ready/, /Small Brand Kit takes one week and the Full Brand Kit takes three/, /small kit has one round of changes and the full kit has two/]) assert.match(kitTermsAnswer, t);
    assert.deepEqual(kits.map((k) => k.terms), ['Ready in one week, with one round of changes.', 'Ready in three weeks, with two rounds of changes.']);
  });
  test('both gifts say “$1,000 or more”, and nothing says “above”', () => {
    const all = JSON.stringify([freeWebsiteAnswer, freeBrandingAnswer, pricingFaqs, startSmall, packages]);
    assert.match(freeWebsiteAnswer, /package or workshop of \$1,000 or more/); assert.match(freeBrandingAnswer, /\$1,000 or more at once/);
    assert.doesNotMatch(all, /above \$1,000/);
  });
  test('the answer holds every term', () => {
    for (const t of [/branding needs fixing/, /after your first payment/, /one round of changes/, /one for each business/, /Monthly Care doesn’t count/, /\$600 difference/, /free one-page website too/]) assert.match(freeBrandingAnswer, t);
  });
});

describe('who gets the free one', () => {
  test('one purchase of $1,000 or more brings it, and Monthly Care never does', () => {
    const gets = Object.entries(SERVICES).filter(([k, s]) => bringsBranding(k, s.price)).map(([k]) => k);
    assert.deepEqual(gets, ['workshop-online', 'workshop-person', 'starter', 'smaller', 'accelerator', 'transformation', 'site-full', 'site-crm']);
    assert.deepEqual([bringsBranding('small', 1000), bringsBranding('small', 999.99), bringsBranding('care', 2000), bringsBranding('site-full', sitePrice('site-full', 'starter')), bringsBranding('small', 1200, 'Full brand kit and menus'), bringsBranding(undefined, 5000)], [true, false, false, false, false, false]);
  });
});

describe('what the papers say', () => {
  test('every build proposal has it, and so does the agreement, once', () => {
    for (const k of BUILDS) {
      const f = facts(k), p = proposal(f), a = agreement(f, { no: 'P-1', date: f.date, blocks: proposal(f, true) });
      assert.equal(words(p).match(/\*\*Free branding\.\*\*/g)?.length, 1, k); assert.equal(words(a).match(/\*\*Free branding\.\*\*/g)?.length, 1, k);
      assert.match(words(p), /If we agree that your branding needs fixing[\s\S]*one round of changes\. We start it after your first payment[\s\S]*\$600 difference[\s\S]*one for each business/, k);
      assert.doesNotMatch(words(proposal(facts(k, { brand: undefined }))), /Free branding/, k);
    }
  });
  test('it is a gift, so no stage, test, clause or payment waits for it', () => {
    for (const k of BUILDS) {
      const f = facts(k), a = agreement(f, { no: 'P-1', date: f.date, blocks: proposal(f, true) });
      assert.doesNotMatch(JSON.stringify([STAGES_OF[k], TESTS[k], a.filter((b) => b.t === 'cl')]), /branding|brand kit/i, k);
      assert.match(words(a), /none of your payments depend on it\. If you’re ever due a refund, the branding doesn’t change the amount/, k);
    }
  });
  test('a naira paper shows no dollar price', () => {
    for (const b of [proposal(facts('starter', { naira: true, total: '₦1', stages: ['₦1', '₦1', '₦1', '₦1'], parts: [], software: '₦1' })), quotation(quote('workshop-online', { naira: true, price: '₦1', total: '₦1', hosting: '₦1' }))]) { assert.match(words(b), /Free branding/); assert.doesNotMatch(words(b), /\$/); }
  });
  test('a quotation has it only when it is told to, and never in the price', () => {
    for (const s of ['workshop-online', 'workshop-person', 'site-full']) {
      const q = quotation(quote(s)); assert.match(words(q), /Free branding/, s);
      assert.doesNotMatch(words(q.filter((b) => b.t === 'table')), /branding|brand kit/i, s);
      assert.doesNotMatch(words(quotation(quote(s, { brand: undefined }))), /branding/i, s);
    }
  });
});
