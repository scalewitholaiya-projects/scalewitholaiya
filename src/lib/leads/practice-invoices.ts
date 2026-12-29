// Invoices on the practice page. Made-up clients, a made-up bank, and the same steps as the real ones.
import { iso, log } from './card.ts';
import { Refused, billed, cleanLines, dealStep, isDay } from './deal.ts';
import { giveReceipt, invoiceView, issue, lineUp, needsReceipt, preview, problem, sampleLead, swap, totals, type Take } from './invoice.ts';
import { DAY, lagosDay } from './score.ts';
import { DEFAULT_BILLING, type Billing, type Lead, type Payment } from './types.ts';

/** None of these numbers is a real account. */
export const PRACTICE_BILLING = (now = Date.now()): Billing => ({
  ...DEFAULT_BILLING, on: true, since: iso(now - 60 * DAY),
  ngn: { bank: 'Made-up Bank of Lagos', name: 'Scale with Olaiya Limited', number: '0123456789' },
  usd: { bank: 'Made-up Bank, New York', name: 'Scale with Olaiya Limited', number: '000111222333', kind: 'Business checking', routing: '000000000', swift: 'MADEUS33', address: '1 Made-up Street, New York' },
});
export type Counters = Record<string, number>;
export const takeFrom = (n: Counters): Take => (kind, year) => (n[kind + year] = (n[kind + year] ?? 0) + 1);

const mailed = (p: Payment, now: number, receipt?: boolean) => { const b = receipt ? p.bill!.receipt! : p.bill!; b.mailed = iso(now); };
/** What the website does after a step: every invoice and receipt whose moment has come. */
export function practiceDue(lead: Lead, billing: Billing, take: Take, now = Date.now()): string[] {
  const said: string[] = [];
  if (!billing.on) return said;
  for (let i = 0; i < 6; i++) {
    const waiting = lineUp(lead, billing, now).filter((l) => l.auto);
    const item = waiting.find((l) => !problem(lead, l, billing));
    if (!item) { if (waiting[0]) said.push(`The invoice hasn’t gone. ${problem(lead, waiting[0], billing)}`); break; }
    const p = issue(lead, item, take, now);
    mailed(p, now); log(lead, 'email', `Sent invoice ${p.bill!.no} to ${p.bill!.to.email}`, iso(now));
    said.push(`Invoice ${p.bill!.no} would now go to ${p.bill!.to.email}.`);
  }
  for (const p of needsReceipt(lead)) if (giveReceipt(lead, p.id, billing, take, now)) { mailed(p, now, true); log(lead, 'email', `Sent receipt ${p.bill!.receipt!.no} to ${p.bill!.to.email}`, iso(now)); said.push(`Receipt ${p.bill!.receipt!.no} would now go to ${p.bill!.to.email}.`); }
  return said;
}

type Body = Record<string, any>;
const due = (v: unknown) => { if (!isDay(v) || v < lagosDay(Date.now())) throw new Refused('Choose a due date that hasn’t passed.'); return v; };
/** The buttons on an invoice. Each one changes the made-up card, or refuses in the same words as the real one. */
export const PRACTICE_STEPS: Record<string, (lead: Lead, b: Body, billing: Billing, take: Take) => string> = {
  invSend(lead, b, billing, take) {
    const item = lineUp(lead, billing).find((l) => l.sale === (b.sale ?? lead.deal?.sale) && l.part === b.part);
    if (!item) throw new Refused('That invoice is no longer lined up.');
    const stop = problem(lead, item, billing);
    if (stop) throw new Refused(stop);
    const p = issue(lead, item, take); mailed(p, Date.now());
    return `Invoice ${p.bill!.no} would now go to ${p.bill!.to.email}.`;
  },
  invNew(lead, b, _billing, take) {
    const currency = lead.deal!.currency!, lines = cleanLines(b.lines, currency);
    const p = issue(lead, { sale: lead.deal!.sale, what: lines[0].what, currency, lines, amount: totals(lines, currency).total, due: due(b.due), why: '' }, take); mailed(p, Date.now());
    return `Invoice ${p.bill!.no} would now go to ${p.bill!.to.email}.`;
  },
  invFix(lead, b, _billing, take) {
    const old = billed(lead.deal!, b.pay);
    const p = swap(lead, b.pay, { lines: cleanLines(b.lines, old.currency), ...(Number(b.less) > 0 && { less: Number(b.less) }), due: due(b.due) }, take); mailed(p, Date.now());
    return `Invoice ${p.bill!.no} would now go to ${p.bill!.to.email}, in place of ${old.bill.no}.`;
  },
  invAgain(lead, b) { return `It would now go to ${billed(lead.deal!, b.pay).bill.to.email} again.`; },
};
export function practiceSee(lead: Lead | undefined, b: Body, billing: Billing) {
  if (b.sample || !lead) return { view: preview(sampleLead(), lineUp(sampleLead(), billing)[0], billing) };
  if (b.pay) return { view: invoiceView(billed(lead.deal!, b.pay), billing) };
  return { view: preview(lead, lineUp(lead, billing).find((l) => l.sale === (b.sale ?? lead.deal?.sale) && l.part === b.part)!, billing) };
}

/** Three made-up clients at different points, for the invoices page. */
export function practiceClients(make: (name: string, business: string, days: number) => Lead, billing: Billing, take: Take, now = Date.now()): Lead[] {
  const on = (days: number) => lagosDay(now + days * DAY);
  const run = (lead: Lead, steps: [string, Body, number][]) => { for (const [action, body, ago] of steps) { dealStep(lead, action, body, now - ago * DAY); practiceDue(lead, billing, take, now - ago * DAY); } return lead; };
  const paid = (lead: Lead, ago: number, ref: string) => { const p = lead.deal!.payments.filter((x) => x.status === 'open').at(-1)!; run(lead, [['payByHand', { pay: p.id, amount: p.amount, on: on(-ago), ref }, ago]]); };
  const rate = { rate: 1400, date: on(-30) };
  const zara = run(make('Zara Musa', 'Zara Dental', 26), [
    ['deal', { service: 'starter', currency: 'NGN', startOn: on(-12) }, 24], ['naira', rate, 24], ['billTo', { address: '14 Admiralty Way, Lekki, Lagos' }, 24], ['proposalSent', { holdsUntil: on(5) }, 23], ['agreed', {}, 19], ['paperSent', {}, 19], ['signed', {}, 18]]);
  paid(zara, 16, 'ZARA-0112 (made up)');
  const tom = run(make('Tom Reed', 'Reed and Sons', 12), [
    ['deal', { service: 'accelerator', currency: 'USD', startOn: on(9) }, 9], ['deal', { auditOff: 499 }, 9], ['billTo', { address: '22 Harbour Street, Bristol, United Kingdom' }, 9], ['proposalSent', { holdsUntil: on(8) }, 8], ['agreed', {}, 2], ['paperSent', {}, 2]]);
  const bisi = run(make('Bisi Cole', 'Cole Academy', 60), [
    ['deal', { service: 'transformation', currency: 'NGN', startOn: on(-40) }, 50], ['naira', rate, 50], ['billTo', { address: 'Ring Road, Ibadan, Oyo State' }, 50], ['proposalSent', { holdsUntil: on(-40) }, 49], ['agreed', {}, 45], ['paperSent', {}, 45], ['signed', {}, 44]]);
  paid(bisi, 42, 'COLE-2201 (made up)');
  run(bisi, [['reached', { part: 1 }, 11]]);
  const audit = run(make('Emeka Obi', 'Obi Motors', 9), [['deal', { service: 'audit', currency: 'NGN' }, 6], ['naira', rate, 6], ['proposalSent', { holdsUntil: on(8) }, 6], ['agreed', {}, 4]]);
  paid(audit, 1, 'OBI-77 (made up)');
  return [zara, tom, bisi, audit];
}
