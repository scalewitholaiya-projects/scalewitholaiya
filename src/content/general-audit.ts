// The Lost Customer Audit: the same audit, price and guarantee as the Lost Patient Audit (pricing.ts and papers.ts), in words for every other business.
// Its public page is /lost-customer-audit, and the Lost Customer Check links to the guarantee there.
import { GENERAL_NAMES } from './names.ts';
import { AUDIT_WAIT } from './papers.ts';
import { AUDIT_PRICE, auditGuarantee } from './pricing.ts';

const price = `$${AUDIT_PRICE}`;
export const auditGuaranteeGeneral = auditGuarantee(price);
export const generalAudit = {
  name: GENERAL_NAMES.audit, price, path: '/lost-customer-audit',
  promise: 'In 10 working days, you’ll know where your customers slip away, what it costs you, and what to fix first.',
  feel: 'People ask your price every week. Some buy, and the rest go quiet. You know it’s costing you something, but nobody has ever shown you how much, or where it happens.',
  includes: [
    'What your customers see: we write to your business the way a customer would, and you see when the reply came and what it said',
    'What it costs you: the customers who slip away each month, added up from your own numbers',
    'Three replies to use that week: for a price question, a late-night message and “let me think about it”',
    'A plan you keep: what to fix first, in writing, whether or not you build with us',
    `The ${price} comes off any package you buy within 60 days of your report`,
  ],
  steps: [
    ['A free Growth Call', 'Twenty minutes. We look at your numbers together, and we tell you if the audit isn’t worth it for you.'],
    ['You show us how people reach you', 'You answer some questions and collect ten recent enquiries, with the names taken out. We go through them together on two working calls.'],
    ['We look from the other side', 'We write to your business the way a customer would. We tell you before we do.'],
    ['You get your report', 'Within 10 working days of our first working call, you have it in writing, with three replies ready to use. Then we go through it with you on a last call.'],
  ] as [string, string][],
  guarantee: [
    'We count the customers who wrote to you in a normal month and got no reply, or went quiet and never heard from you again.',
    'Then we use your own numbers: how many customers usually buy, and what one new customer is worth to you. You agree each number with us.',
    `If that comes to less than ${price} a month, we send back the full ${price} within 7 days of your report. You don’t have to ask, and you keep the report.`,
    `Your part is to answer our questions, bring the ten enquiries and join both working calls. If something is still missing ${AUDIT_WAIT} days after our first working call, we write the report from what we have, and the guarantee no longer applies.`,
    'The guarantee is about what we find. It doesn’t promise you new customers.',
  ],
  privacy: 'We only need counts. Your customers’ names and details stay with you.',
};
