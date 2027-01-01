// Invoices and receipts: what goes next, when, and what it says. No secrets and no internet here, so the
// practice page and the pictures of an invoice use exactly the same steps as the real ones.
import { SERVICES, canThree, checkedFirst, isBuild } from '../../content/sales.ts';
import { iso, log } from './card.ts';
import { Refused, billed, careAmount, counts, dateText, money, needsPaper, ofPrice, priceOf, split } from './deal.ts';
import { DAY, lagosDay } from './score.ts';
import type { CareNote } from './care-plan.ts';
import type { Bank, Bill, BillLine, BillTo, Billing, Deal, Lead, Money, OneSale, PaperKind, Payment } from './types.ts';

export const COMPANY = { name: 'Scale with Olaiya Limited', rc: 'RC 8910856', phone: '+234 810 098 5574', whatsapp: 'https://wa.me/2348100985574', email: 'info@scalewitholaiya.com', site: 'scalewitholaiya.com' };

const day = (now: number) => lagosDay(now);
const plusDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** The same day of a later month, or that month's last day. */
export function plusMonths(d: string, n: number): string {
  const [y, m, on] = d.split('-').map(Number);
  const last = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(on, last), 12)).toISOString().slice(0, 10);
}
/** The first day of one month of care. After a pause, a month can start again on a new day. */
export function careFrom(d: Pick<OneSale, 'startOn' | 'care'>, k: number): string | undefined {
  const s = (d.care?.shifts ?? []).filter((x) => x.k <= k).at(-1);
  return s ? plusMonths(s.from, k - s.k) : d.startOn && plusMonths(d.startOn, k);
}
const unitOf = (c: Money) => (c === 'NGN' ? 1 : 100);
/** Sums in whole naira or whole cents, so nothing drifts. */
export const totals = (lines: BillLine[], currency: Money, less = 0) => {
  const u = unitOf(currency), subtotal = lines.reduce((n, l) => n + Math.round(l.each * u) * l.many, 0);
  return { subtotal: subtotal / u, total: (subtotal - Math.round(less * u)) / u };
};

export const billTo = (lead: Lead): BillTo => {
  const t = lead.deal?.billTo ?? {};
  const business = t.business ?? lead.business.name;
  return { name: t.name ?? lead.name, ...(business && { business }), ...(t.address && { address: t.address }), email: t.email ?? lead.email };
};

// ---------- what is lined up ----------

export interface Lined {
  sale: number; part: number; what: string; currency: Money; lines: BillLine[]; less?: { what: string; amount: number };
  amount: number; ofPrice: number; why: string; due: string;
  /** In words: what it waits for. "ready": the moment that happened. */
  when: string; ready?: string;
  /** It goes by itself. Otherwise it waits for a press. */
  auto: boolean; hold?: string; edited: boolean;
  /** The step to press that sends it on its way. */
  step?: 'paperSent' | 'signed' | 'agreed' | 'reached';
  /** They said yes, or the agreement went out, so this is a real client. */
  begun: boolean;
  /** For Monthly Care: the first day of the month it pays for. */
  from?: string;
}

const BEFORE = 7;
/** Every invoice still to come on a card, in order. Worked out from the deal each time, so nothing is typed twice. */
export function lineUp(lead: Lead, billing: Pick<Billing, 'start' | 'days' | 'since'>, now = Date.now()): Lined[] {
  const deal = lead.deal;
  if (!deal) return [];
  const over = ['lost', 'notfit', 'later'].includes(lead.stage);
  const sales: (OneSale & { sale: number })[] = [...deal.past, ...(over ? [] : [deal])];
  return sales.filter((s) => !s.lost).flatMap((s) => ofSale(deal, s, billing, now));
}

function ofSale(deal: Deal, d: OneSale & { sale: number }, billing: Pick<Billing, 'start' | 'days' | 'since'>, now: number): Lined[] {
  const service = SERVICES[d.service ?? ''], price = priceOf(d), currency = d.currency;
  if (!service || !price || !currency) return [];
  const u = unitOf(currency), today = day(now);
  const sent = deal.payments.filter((p) => p.sale === d.sale && p.status !== 'cancelled' && !p.paid?.test);
  const has = (part: number) => sent.some((p) => p.part === part);
  const paper = needsPaper({ ...deal, service: d.service });
  // Sent from here, the agreement has the day they signed, and the first invoice waits for that. Both happen by themselves.
  const online = (d.papers ?? []).some((p) => p.kind === 'agreement' && !p.stopped);
  const care = service.monthly && (d.papers ?? []).some((p) => !p.stopped) ? deal.past.find((s) => isBuild(s.service) && s.signedAt)?.signedAt : undefined;
  const agreed = care ?? (online ? d.signedAt : d.paperAt ?? d.signedAt);
  const under = paper && agreed ? `, under our agreement of ${dateText(lagosDay(agreed))}` : '';
  const off = isBuild(d.service) ? d.auditOff ?? 0 : 0;
  const begun = Boolean(d.agreedAt || d.paperAt || d.signedAt || sent.length);

  const first = !paper ? { when: 'once they say yes to the quotation', ready: d.agreedAt, step: 'agreed' as const }
    : online ? { when: 'once they sign the agreement', ready: d.signedAt, step: 'signed' as const }
    : billing.start === 'signed' ? { when: 'once the agreement is signed', ready: d.signedAt, step: 'signed' as const }
      : { when: 'once you’ve sent the agreement', ready: agreed, step: 'paperSent' as const };
  const make = (part: number, words: string, share: number, less: number, why: string, t: { when: string; ready?: string; step?: Lined['step'] }, latest?: string): Lined => {
    const e = d.edits?.[part] ?? {};
    const lines = e.lines ?? [{ what: words + under, each: (Math.round(share * u) + Math.round(less * u)) / u, many: 1 }];
    const took = e.less ?? less;
    const usual = plusDays(today, billing.days);
    const due = e.due && e.due >= today ? e.due : latest && latest > today && latest < usual ? latest : usual;
    return {
      sale: d.sale, part, what: words, currency, lines, ...(took > 0 && { less: { what: 'Audit already paid', amount: took } }), amount: totals(lines, currency, took).total, ofPrice: share, why, due,
      ...t, auto: Boolean(t.ready) && !e.hold && (!billing.since || t.ready! >= billing.since), ...(e.hold && { hold: e.hold }), edited: Boolean(e.lines || e.less !== undefined || e.due), begun,
    };
  };

  if (service.monthly) {
    let k = 0;
    while (has(k)) k++;
    const from = careFrom(d, k), next = careFrom(d, k + 1), to = next && plusDays(next, -1), each = careAmount(d, k)!;
    // They asked to stop, so nothing is billed for a month after their last day.
    if (d.care?.stop && (!from || from > d.care.stop.last)) return [];
    const words = from && to ? `${service.name}, ${dateText(from)} to ${dateText(to)}` : `${service.name}, month ${k + 1}`;
    const month = (t: { when: string; ready?: string; step?: Lined['step'] }): Lined[] => [{ ...make(k, words, each, 0, 'before the month begins', t, from), ...(from && { from }) }];
    if (k === 0) return month(first);
    if (!from) return month({ when: 'when you add the day the first month started' });
    // A month that isn't paid holds back the next one, so a client who has gone quiet never collects bills.
    if (sent.some((p) => p.part !== undefined && p.part < k && p.status === 'open')) return month({ when: 'once the month before is paid' });
    const goes = plusDays(from, -BEFORE);
    return month({ when: `on ${dateText(goes)}, a week before the month begins`, ...(goes <= today && { ready: `${goes}T06:00:00.000Z` }) });
  }

  const parts = split(d);
  let left = Math.round((price - off) * u) - sent.filter((p) => p.part !== undefined).reduce((n, p) => n + Math.round(ofPrice(p) * u), 0);
  const list: Lined[] = [];
  parts.forEach((p, i) => {
    if (has(i)) return;
    // The last part is always what is left, so a changed price can't be billed twice.
    const share = i === parts.length - 1 ? left : Math.min(Math.round(p.amount * u), left);
    left -= share;
    if (share <= 0) return;
    const last = i === parts.length - 1;
    const check = checkedFirst(d.service), stage = d.three && canThree(d.service) && i === 1;
    const t = i === 0 ? first : { when: check ? `when they’ve checked their ${check}` : last ? 'when the system passes their tests' : stage ? 'when stage 2 is finished and you’ve told them' : 'when the first department passes its tests', ready: d.reached?.[i], step: 'reached' as const };
    const why = i === 0 ? 'before the work starts' : check ? `when you’ve checked your ${check}, before we hand it over` : last ? 'when it passes your tests, before final handover' : stage ? 'when stage 2 is finished' : 'when the first department passes your tests';
    list.push(make(i, p.what.replace(', less the audit already paid', ''), share / u, i === 0 ? off : 0, why, t, i === 0 ? d.startOn : undefined));
  });
  return list;
}

// ---------- the checks before anything goes ----------

/** Slips people make when they type an address in a hurry. */
const SLIP = /@(gmial|gmai|gamil|gnail|gmal|gmail\.co|hotmial|hotmal|yaho|yahooo|outlok|iclod)\.|@gmail\.(?!com$)|\.(con|cmo|coom|comm|ocm|cim)$/i;
/** What stops an invoice from going, in words Ismail can act on. Nothing goes while this answers. */
export function problem(lead: Lead, item: Pick<Lined, 'amount' | 'currency' | 'lines'>, billing: Pick<Billing, 'ngn' | 'usd'>): string | undefined {
  const to = billTo(lead);
  if (!(item.amount > 0) || !item.lines.length) return 'There’s no amount to pay on it.';
  if (!to.email) return 'There’s no email address for this client.';
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(to.email) || SLIP.test(to.email)) return `Check the email address. ${to.email} looks mistyped.`;
  if (!to.name.trim()) return 'There’s no name for this client.';
  if (!(item.currency === 'NGN' ? billing.ngn : billing.usd)?.number) return `Add your ${item.currency === 'NGN' ? 'naira' : 'dollar'} bank details in the invoice settings.`;
  return undefined;
}

// ---------- giving it its number ----------

export const invoiceNo = (year: string, n: number) => `SWO-${year}-${String(n).padStart(3, '0')}`;
export const receiptNo = (year: string, n: number) => `SWO-R-${year}-${String(n).padStart(3, '0')}`;
/** Takes the next number. The website does this in one save with the card, so no number is skipped or used twice. */
export type Take = (kind: 'invoice' | 'receipt' | PaperKind, year: string) => number;

/** Monthly Care carries on by itself, so each invoice also says when the month after it begins and what it costs. That is about five weeks' notice. */
function after(sale: OneSale | undefined, part?: number): Pick<Payment, 'next' | 'lastMonth'> {
  const from = sale && part !== undefined ? careFrom(sale, part + 1) : undefined, amount = from && careAmount(sale!, part! + 1);
  if (!from || !amount) return {};
  return sale!.care?.stop && from > sale!.care.stop.last ? { lastMonth: true } : { next: { from, amount } };
}
/** Turns a lined-up invoice into a real one. From here on, what it says never changes. */
export function issue(lead: Lead, item: Pick<Lined, 'what' | 'currency' | 'lines' | 'less' | 'amount' | 'due' | 'why'> & { sale: number; part?: number; ofPrice?: number; from?: string }, take: Take, now = Date.now(), replaces?: Payment): Payment {
  const deal = lead.deal!, date = day(now);
  if (item.part !== undefined && deal.payments.some((p) => p.sale === item.sale && p.part === item.part && p.status !== 'cancelled' && !p.paid?.test)) throw new Refused('There’s already an invoice for that.');
  const no = invoiceNo(date.slice(0, 4), take('invoice', date.slice(0, 4)));
  const sale = item.sale === deal.sale ? deal : deal.past.find((p) => p.sale === item.sale);
  const bill: Bill = { no, date, to: billTo(lead), lines: item.lines, ...(item.less && { less: item.less }), ...(item.ofPrice !== undefined && { ofPrice: item.ofPrice }), ...(item.why && { why: item.why }), tries: 1, tried: iso(now), ...(replaces?.bill && { replaces: replaces.bill.no }) };
  const payment: Payment = { id: crypto.randomUUID(), key: crypto.randomUUID().replace(/-/g, ''), what: item.what, amount: item.amount, currency: item.currency, sale: item.sale, ...(item.part !== undefined && { part: item.part }), ...(sale?.service && { service: sale.service }), number: no, ...(item.from && { from: item.from, ...after(sale, item.part) }), due: item.due, createdAt: iso(now), status: 'open', tries: [], bill };
  deal.payments.push(payment);
  if (replaces?.bill) replaces.bill.replacedBy = { no, key: payment.key };
  if (item.part !== undefined && sale?.edits) delete sale.edits[item.part];
  log(lead, 'change', `Invoice ${no} for ${money(item.amount, item.currency)}: ${item.what}`, iso(now));
  return payment;
}

/** What the client still has to pay after this, and when. Monthly work has no end, so nothing is said about it. */
export function stillToPay(lead: Lead, payment: Payment, billing: Pick<Billing, 'start' | 'days' | 'since'>, now = Date.now()): { left: number; next?: string } | undefined {
  const deal = lead.deal!, u = unitOf(payment.currency);
  const sale = payment.sale === deal.sale ? deal : deal.past.find((p) => p.sale === payment.sale);
  if (SERVICES[sale?.service ?? '']?.monthly) return undefined;
  const open = deal.payments.filter((p) => p.bill && p.status === 'open' && p.sale === payment.sale && p.id !== payment.id);
  const later = lineUp(lead, billing, now).filter((l) => l.sale === payment.sale);
  const left = [...open, ...later].reduce((n, x) => n + Math.round(x.amount * u), 0) / u;
  return { left, ...(open[0] ? { next: `on invoice ${open[0].number}, due ${dateText(open[0].due!)}` } : later[0] && { next: later[0].why }) };
}
/** A receipt only ever follows real money that Ismail recorded, or that Paystack confirmed. */
export function giveReceipt(lead: Lead, payId: string, billing: Pick<Billing, 'start' | 'days' | 'since'>, take: Take, now = Date.now()): Payment | undefined {
  const p = lead.deal?.payments.find((x) => x.id === payId);
  if (!p?.bill || p.bill.receipt || !counts(p)) return undefined;
  const date = day(now);
  p.bill.receipt = { no: receiptNo(date.slice(0, 4), take('receipt', date.slice(0, 4))), date, ...stillToPay(lead, p, billing, now), tries: 1, tried: iso(now) };
  log(lead, 'change', `Receipt ${p.bill.receipt.no} for invoice ${p.bill.no}`, iso(now));
  return p;
}
export const needsReceipt = (lead: Lead) => (lead.deal?.payments ?? []).filter((p) => p.bill && !p.bill.receipt && counts(p));

/** Swaps a wrong invoice for a right one in one go. The old number stays on the list as cancelled. */
export function swap(lead: Lead, payId: unknown, change: { lines: BillLine[]; less?: number; due: string }, take: Take, now = Date.now()): Payment {
  const old = billed(lead.deal!, payId);
  if (old.status !== 'open') throw new Refused('Only an invoice that isn’t paid can be corrected.');
  const { total } = totals(change.lines, old.currency, change.less);
  if (!(total > 0)) throw new Refused('There’s no amount to pay on it.');
  if (change.due < day(now)) throw new Refused('Choose a due date that hasn’t passed.');
  old.status = 'cancelled'; old.bill.cancelled = iso(now); delete old.bill.paused;
  log(lead, 'change', `Cancelled invoice ${old.bill.no}, to correct it`, iso(now));
  return issue(lead, { sale: old.sale, part: old.part, what: old.what, currency: old.currency, lines: change.lines, ...(change.less && { less: { what: old.bill.less?.what ?? 'Already paid', amount: change.less } }), amount: total, ofPrice: old.bill.ofPrice, why: old.bill.why ?? '', due: change.due, ...(old.from && { from: old.from }) }, take, now, old);
}

// ---------- what the client sees ----------

export interface InvoiceDoc {
  no: string; date: string; due: string; to: BillTo; lines: BillLine[]; less?: { what: string; amount: number }; subtotal: number; total: number; currency: Money; why?: string;
  address: string; next?: { from: string; amount: number }; replaces?: string; replacedBy?: { no: string; key: string }; what: string;
  paid?: { on: string; amount: number; how: string; ref: string };
  receipt?: { no: string; date: string; left?: number; next?: string };
}
export type InvoiceView = { state: 'gone' | 'error' } | { state: 'open' | 'paused' | 'cancelled' | 'paid'; doc: InvoiceDoc; bank?: Bank; draft?: boolean; care?: CareNote };

/** Bank details go only on an invoice that is open, and only to whoever holds its private link. */
export function invoiceView(p: Payment, billing: Billing): InvoiceView {
  const b = p.bill!;
  const { subtotal, total } = totals(b.lines, p.currency, b.less?.amount);
  const doc: InvoiceDoc = {
    no: b.no, date: b.date, due: p.due!, to: b.to, lines: b.lines, ...(b.less && { less: b.less }), subtotal, total, currency: p.currency, ...(b.why && { why: b.why }), address: billing.address, what: p.what, ...(p.next && { next: p.next }),
    ...(b.replaces && { replaces: b.replaces }), ...(b.replacedBy && { replacedBy: b.replacedBy }),
    ...(p.status === 'paid' && counts(p) && { paid: { on: lagosDay(p.paid!.at), amount: p.paid!.amount, how: p.paid!.how === 'transfer' ? 'Bank transfer' : 'Card, through Paystack', ref: p.paid!.ref } }),
    ...(b.receipt && { receipt: b.receipt }),
  };
  if (doc.paid) return { state: 'paid', doc };
  if (p.status !== 'open') return { state: 'cancelled', doc };
  if (b.paused) return { state: 'paused', doc };
  return { state: 'open', doc, bank: p.currency === 'NGN' ? billing.ngn : billing.usd };
}
/** A look at an invoice before it goes. */
export function preview(lead: Lead, item: Lined, billing: Billing, now = Date.now()): InvoiceView {
  const copy = structuredClone(lead);
  const year = day(now).slice(0, 4);
  const p = issue(copy, item, () => 0, now);
  p.bill!.no = `SWO-${year}-···`;
  return { ...invoiceView(p, billing), draft: true } as InvoiceView;
}

/** Everything about invoices on all cards, for the invoices page. */
export interface Row { lead: Lead; pay: Payment & { bill: Bill } }
export function register(leads: Lead[]): Row[] {
  return leads.flatMap((lead) => (lead.deal?.payments ?? []).filter((p): p is Row['pay'] => Boolean(p.bill)).map((pay) => ({ lead, pay }))).sort((a, b) => b.pay.bill.no.localeCompare(a.pay.bill.no, 'en', { numeric: true }));
}
/** Its email may not have left. Nobody tries again by themselves, because that could send it twice. */
export const unsure = (b: Pick<Bill, 'tried' | 'mailed'>, now = Date.now()) => Boolean(b.tried) && (!b.mailed || b.mailed < b.tried!) && now - Date.parse(b.tried!) > 60_000;

const last4 = (n?: string) => (n ? `•••• ${n.slice(-4)}` : undefined);
const hide = (b?: Bank): Bank | undefined => b && { ...b, number: last4(b.number)!, ...(b.routing && { routing: last4(b.routing)! }), ...(b.wire && { wire: last4(b.wire)! }) };
/** For the admin page, which never needs a whole account number. */
export const maskBilling = (b: Billing): Billing => { const { ngn, usd, ...rest } = b; return { ...rest, ...(ngn && { ngn: hide(ngn)! }), ...(usd && { usd: hide(usd)! }) }; };

/** Made up, for looking at the page and for the sample he sends himself. */
export function sampleLead(now = Date.now()): Lead {
  const at = iso(now);
  return {
    id: 'sample', name: 'Amina Bello', email: 'amina@example.com', business: { name: 'Bright Rooms Cleaning (made up)' }, pathway: 'general', answers: {}, tools: {}, source: { first: '', latest: '' }, may: {}, stage: 'agreed', stageAt: at, readiness: {},
    checks: { problem: true, number: true, decider: true, realistic: true }, sent: {}, followUps: 0, lastActivityAt: at, createdAt: at, updatedAt: at, stopKey: '', history: [],
    deal: { path: 'general', called: 'The Never-Closed Sales Desk', sheet: {}, sale: 1, past: [], followUps: 0, doubts: [], payments: [], service: 'starter', price: 3214, currency: 'NGN', naira: { total: 4_499_600, usd: 3214, rate: 1400, date: at.slice(0, 10), on: at.slice(0, 10) }, sentAt: at, agreedAt: at, paperAt: at, billTo: { address: 'Yaba, Lagos, Nigeria' } },
  };
}
