// The free website is a gift, not part of the sale (the scholar's answer, 30 December 2026).
// So nothing may price it, hold a payment back for it, or count it in a refund.
import assert from 'node:assert/strict';
import { agreement } from '../../src/content/agreements.ts';
import { describe, test } from 'node:test';
import { SCOPE, SMALL, STAGES_OF, TESTS, proposal, quotation, type Block, type Build, type Facts, type QuoteFacts } from '../../src/content/papers.ts';
import { freeWebsiteAnswer } from '../../src/content/websites.ts';

const PACKAGES: Build[] = ['starter', 'smaller', 'accelerator', 'transformation'];
const facts = (service: Build): Facts => ({
  no: 'P-1', date: '30 December 2026', service, serviceName: service, naira: false, client: { legal: 'Made Up Ltd', address: 'Lagos', signer: 'A Person', role: 'Owner', email: 'a@example.com' },
  total: '$100', parts: [['First half', 'Before we start', '$50'], ['Second half', 'When it passes your tests', '$50']], stages: ['$20', '$30', '$30', '$20'], priced: '30 December 2026', holds: '6 January 2027', start: '11 January 2027', handover: '1 February 2027',
  told: 'Enquiries wait.', numbers: [], software: '$40', tools: 'email', access: 'calendar', keeper: 'A Person', holders: 'Google', departments: 'sales', assistants: 'enquiries', systems: 'calendar', app: 'a page',
});
const words = (b: Block[]) => JSON.stringify(b);
const table = (b: Block[], first: string) => b.find((x) => x.t === 'table' && x.rows[0][0] === first) as Extract<Block, { t: 'table' }>;

describe('the free website is a gift', () => {
  test('every package still promises it, and calls it a gift', () => {
    for (const k of PACKAGES) {
      assert.ok(SCOPE[k].some(([a]) => a === 'A free website, our gift'), k);
      assert.match(words(proposal(facts(k))), /It’s a gift from us, one for each business, and not part of what you’re paying for\. It has no price/, k);
    }
    assert.match(freeWebsiteAnswer, /It’s a gift, so it adds nothing to the price, and it doesn’t change any refund/);
  });
  test('no stage, test or payment waits for it', () => {
    for (const k of PACKAGES) {
      assert.doesNotMatch(JSON.stringify([STAGES_OF[k], TESTS[k]]), /free website/i, k);
      const p = proposal(facts(k));
      for (const first of ['What you pay', 'Stage']) assert.doesNotMatch(words([table(p, first)]), /website/i, `${k}, ${first}`);
      assert.match(words(p), /none of your payments depend on it/, k);
    }
  });
  test('no refund counts it', () => {
    for (const k of PACKAGES) {
      const f = facts(k), a = agreement(f, { no: 'P-1', date: f.date, blocks: proposal(f, true) });
      assert.match(words(a), /If you’re ever due a refund, the website doesn’t change the amount/, k);
      assert.doesNotMatch(words(a.filter((b) => b.t === 'cl')), /free website/i, k);
    }
  });
  test('a workshop quotation gives it no line in the price', () => {
    for (const service of ['workshop-online', 'workshop-person']) {
      const f: QuoteFacts = { no: 'Q-1', date: '30 December 2026', service, serviceName: 'Workshop', naira: false, client: facts('starter').client, price: '$100', total: '$100', holds: '6 January 2027', work: SMALL[service].work, ready: '4 March 2027', not: SMALL[service].not, siteBy: '18 March 2027', hosting: '$60' };
      const q = quotation(f);
      assert.doesNotMatch(words([table(q, 'For')]), /website/i);
      assert.match(words(q), /as a gift from us[\s\S]*It has no price, so it adds nothing to the total\. If you’re ever due a refund, the website doesn’t change the amount/);
      assert.doesNotMatch(SMALL[service].cancel.join(' ') + SMALL[service].late, /website/i);
    }
  });
});
