// Everything that happens to a sale, from the Growth Call to the first payment. No secrets and no internet here,
// so the practice page runs exactly the same steps as the real one.
import { STAGES_OF, type Build } from '../../content/papers.ts';
import { EIGHT, LOST, SERVICES, auditCredit, boughtAs, canThree, checkedFirst, isBuild, isFree, isPackage, nameFor, partsOf, saleMessages, type SaleWords } from '../../content/sales.ts';
import { GENERAL_NAMES, OLD_NAMES, PACKAGE_NAMES, mid } from '../../content/names.ts';
import type { Pathway } from '../../content/pathways.ts';
import { OLD_AUDIT_NAME } from '../../content/pricing.ts';
import { SITE_PRICES, isSite, siteOff, sitePrice, type Bought } from '../../content/websites.ts';
import { iso, log, move, refresh } from './card.ts';
import { followPath, wentOut } from './pathway.ts';
import { lagosDay, workingDay } from './score.ts';
import { notPassed } from './work-plan.ts';
import { DEALS, SALES, type BillLine, type Deal, type Lead, type Money, type OneSale, type Payment, type Sheet } from './types.ts';

export class Refused extends Error {}
type Body = Record<string, any>;
const text = (v: unknown, most = 200) => (typeof v === 'string' ? v.trim().slice(0, most) : '');

export const dealOf = (lead: Lead): Deal => { lead.deal ??= { sheet: {}, sale: 1, past: [], followUps: 0, doubts: [], payments: [] }; followPath(lead); return lead.deal; };

// ---------- sums and words ----------

const cents = (usd: number) => Math.round(usd * 100);
export const dollars = (usd: number) => `$${new Intl.NumberFormat('en-US', { minimumFractionDigits: Number.isInteger(usd) ? 0 : 2, maximumFractionDigits: 2 }).format(usd)}`;
export const nairaText = (amount: number) => `₦${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount)}`;
export const money = (amount: number, currency: Money) => (currency === 'NGN' ? nairaText(amount) : dollars(amount));
/** To the whole naira, the same as the invoice. */
export const toNaira = (usd: number, rate: number) => Math.round((cents(usd) * rate) / 100);
export const dateText = (day: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day.slice(0, 10)}T12:00:00Z`));
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/**
 * What the problem costs them, from their own four numbers. The buy rate is worked out only from the enquiries
 * that did get a second message, because those are the ones their team really handled.
 */
export interface Value { rate: number; jobs: number; month: number; careful: number; months?: number; carefulMonths?: number; worthIt?: boolean }
export function valueCheck(sheet: Sheet, price?: number): Value | null {
  const { enquiries, bought, worth, missed } = sheet;
  if (!enquiries || !bought || !worth || !missed || missed >= enquiries) return null;
  const rate = Math.min(1, bought / (enquiries - missed));
  const month = missed * rate * worth;
  const careful = month / 2;
  if (!price) return { rate, jobs: missed * rate, month, careful };
  return { rate, jobs: missed * rate, month, careful, months: price / month, carefulMonths: price / careful, worthIt: price / careful <= 12 };
}

/** The price this client was given, in the one currency they see. In naira it is only there once it has been worked out for this price. */
export function priceOf(deal: Pick<Deal, 'price' | 'currency' | 'naira'>): number | undefined {
  if (deal.currency !== 'NGN') return deal.price;
  return deal.naira && deal.naira.usd === deal.price ? deal.naira.total : undefined;
}
const currencyOf = (deal: Pick<Deal, 'currency'>): Money => deal.currency ?? 'USD';
/** An audit that a client got a quotation for, or said yes to, before it became The Lost Patient Audit. */
type Sold = Pick<OneSale, 'service' | 'sentAt' | 'agreedAt' | 'signedAt' | 'guarantee' | 'papers' | 'called' | 'path'>;
export { wentOut };
const oldAudit = (d?: Sold) => d?.service === 'audit' && !d.guarantee && wentOut(d);
/** The name on papers that have gone out: kept with the sale, or the old one for a sale from before the names changed. */
const goneName = (d?: Sold) => (wentOut(d) ? d!.called ?? OLD_NAMES[d!.service ?? ''] : undefined);
/** What this sale is called, for the client too. A small job has the name he gave it, and a sale whose papers have gone out keeps the name on them. */
export const saleName = (d?: Sold & Pick<OneSale, 'plan'>) => (oldAudit(d) && OLD_AUDIT_NAME) || (SERVICES[d?.service ?? '']?.open && d?.plan?.job) || goneName(d) || nameFor(d?.service, d?.path) || '';
/** Keeps today's name with a sale, the moment its papers go out or someone says yes to it. */
const keepName = (deal: Deal) => { const s = SERVICES[deal.service ?? '']; if (s && !s.open) deal.called = nameFor(deal.service, deal.path); };
export const priceText = (deal: Pick<Deal, 'price' | 'currency' | 'naira'>) => { const p = priceOf(deal); return p === undefined ? undefined : p === 0 ? 'Free' : money(p, currencyOf(deal)); };

// ---------- the client price of a website ----------

export const BOUGHT: Record<Bought, string> = { workshop: 'a workshop', starter: mid(PACKAGE_NAMES.starter.name), accelerator: mid(PACKAGE_NAMES.accelerator.name), transformation: mid(PACKAGE_NAMES.transformation.name) };
/** The same, in the names of the client's pathway. */
export const boughtWords = (had: Bought, path?: Pathway) => (path === 'general' && had !== 'workshop' ? mid(GENERAL_NAMES[had].name) : BOUGHT[had]);
const RANK: Bought[] = ['workshop', 'starter', 'accelerator', 'transformation'];
/** The biggest thing they bought on this card, once money for it arrived. */
export const boughtHere = (deal: Pick<Deal, 'past' | 'payments'>): Bought | undefined =>
  deal.past.filter((s) => !s.lost && deal.payments.some((p) => p.sale === s.sale && counts(p))).map((s) => boughtAs(s.service)).filter((b) => b !== undefined).sort((a, b) => RANK.indexOf(b) - RANK.indexOf(a))[0];
/** What counts for their price: what Ismail chose, or else what this card shows. */
export const boughtOf = (deal: Pick<Deal, 'past' | 'payments' | 'had'>): Bought | undefined => (deal.had === 'none' ? undefined : deal.had ?? boughtHere(deal));
/** Puts the right price for this client on a website. */
function clientPrice(deal: Deal): void {
  const site = deal.service, had = boughtOf(deal);
  delete deal.offer;
  if (!isSite(site)) return;
  deal.price = sitePrice(site, had);
  const share = siteOff(site, had);
  if (had && share) deal.offer = { share, had, saved: cents(SITE_PRICES[site] - deal.price) / 100 };
}
/** The lowest price without taking something out. */
export const floorOf = (deal: Pick<Deal, 'service' | 'offer'>) => cents((SERVICES[deal.service ?? '']?.price ?? 0) - (deal.offer?.saved ?? 0)) / 100;
/** What brings the discount, under the name on their own papers. */
const boughtName = (deal: Partial<Pick<Deal, 'past' | 'path'>>, had: Bought) => { const s = had === 'workshop' ? undefined : deal.past?.find((x) => !x.lost && boughtAs(x.service) === had); return s ? mid(saleName(s)) : boughtWords(had, deal.path); };
/** The price before the discount, and what comes off, in the client's currency. The two always add up. */
export function offOf(deal: Pick<Deal, 'price' | 'currency' | 'naira' | 'offer'> & Partial<Pick<Deal, 'past' | 'path'>>): { list: number; saved: number; why: string } | undefined {
  const price = priceOf(deal), o = deal.offer;
  if (!o || price === undefined || deal.price === undefined) return undefined;
  const usd = cents(deal.price + o.saved) / 100, list = deal.currency === 'NGN' ? toNaira(usd, deal.naira!.rate) : usd;
  return { list, saved: cents(list - price) / 100, why: `${o.share}% off, because you’ve bought ${boughtName(deal, o.had)}` };
}

/** Papers that went out online for this sale and are still open or signed. While they are, what they say can't change on the card. */
export const live = (deal: OneSale) => (deal.papers ?? []).some((p) => !p.stopped);
const GONE = 'The papers for this sale have gone out with those details. Take them back first, then change it and send new ones.';

export interface PartDue { what: string; amount: number }
/** How the price is paid, in the client's currency. The parts always add up. The audit comes off the first one, and only on a build. */
export function split(deal: Pick<Deal, 'service' | 'price' | 'currency' | 'naira' | 'auditOff' | 'three' | 'offer' | 'plan' | keyof Sold>): PartDue[] {
  const service = SERVICES[deal.service ?? ''];
  const price = priceOf(deal);
  if (!service || !price) return [];
  const unit = deal.currency === 'NGN' ? 1 : 100;
  const all = Math.round(price * unit);
  const shares = partsOf(deal), names = shares.length === 2 ? ['First half', 'Second half'] : shares.length === 3 ? ['First part', 'Second part', 'Last part'] : [''];
  let left = all;
  return shares.map((share, i) => {
    const part = i === shares.length - 1 ? left : Math.round((all * share) / 100);
    left -= part;
    const off = i === 0 && isBuild(deal.service) ? Math.round((deal.auditOff ?? 0) * unit) : 0;
    return { what: `${names[i] ? `${names[i]} of ${mid(saleName(deal))}` : `${saleName(deal)}${service.monthly ? ', one month' : ''}`}${deal.offer ? `, with your ${deal.offer.share}% client discount` : ''}${off ? ', less the audit already paid' : ''}`, amount: (part - off) / unit };
  });
}
/** The scholar's condition for paying in three parts: the parts always add up to the price of paying at once. So no invoice for a part can be changed to another sum. */
export function samePart(sale: OneSale | undefined, part: number | undefined, lines: BillLine[], less = 0): void {
  if (!sale?.three || part === undefined) return;
  const due = split(sale)[part]?.amount, unit = sale.currency === 'NGN' ? 1 : 100, asked = lines.reduce((n, l) => n + Math.round(l.each * unit) * l.many, 0) - Math.round(less * unit);
  if (due !== undefined && asked !== Math.round(due * unit)) throw new Refused(`They pay in three parts, so this one stays ${money(due, sale.currency!)}. The parts must add up to the price of paying at once. For anything extra, send a quotation for a small job.`);
}
/** What an audit takes off: what they really paid for it, or its price today. */
export function auditValue(deal: Deal): number {
  const paid = deal.payments.find((p) => p.service === 'audit' && counts(p) && p.currency === currencyOf(deal));
  return paid?.paid?.amount ?? (deal.currency === 'NGN' && deal.naira ? toNaira(auditCredit, deal.naira.rate) : auditCredit);
}
/** Real money that arrived and needs no second look. */
export const counts = (p: Payment) => p.status === 'paid' && !p.paid?.test && !p.paid?.check;
/** How much of the agreed price a payment asks for. A line added to an invoice by hand is on top of it. */
export const ofPrice = (p: Payment) => p.bill?.ofPrice ?? p.amount;
/** What one month of care costs, with any new price they were told about in time. */
export const careAmount = (d: Pick<OneSale, 'price' | 'currency' | 'naira' | 'care'>, k: number) => (d.care?.prices ?? []).filter((p) => p.k <= k).at(-1)?.amount ?? priceOf(d);
/** The next part to bill. The last part is always what is left, so a changed price can't be billed twice. */
export function nextPart(deal: Deal): (PartDue & { part: number }) | undefined {
  const service = SERVICES[deal.service ?? ''];
  const parts = split(deal);
  if (!service || !parts.length) return undefined;
  const billed = deal.payments.filter((p) => p.sale === deal.sale && p.status !== 'cancelled' && !p.paid?.test);
  if (service.monthly) return deal.care?.stop ? undefined : { what: `${service.name}, month ${billed.length + 1}`, amount: careAmount(deal, billed.length)!, part: billed.length };
  const i = parts.findIndex((_, n) => !billed.some((p) => p.part === n));
  if (i < 0) return undefined;
  const unit = deal.currency === 'NGN' ? 1 : 100;
  const rest = (Math.round((priceOf(deal)! - (isBuild(deal.service) ? deal.auditOff ?? 0 : 0)) * unit) - billed.filter((p) => p.part !== undefined).reduce((n, p) => n + Math.round(ofPrice(p) * unit), 0)) / unit;
  const amount = i === parts.length - 1 ? rest : Math.min(parts[i].amount, rest);
  return amount > 0 ? { what: parts[i].what, amount, part: i } : undefined;
}

export const needsPaper = (deal?: Deal) => SERVICES[deal?.service ?? '']?.paper ?? true;
export const paidFirst = (deal?: Deal) => Boolean(deal?.payments.some((p) => p.sale === deal.sale && counts(p)));
/** A yes by itself is never a sale. It takes a signature, where one is needed, and money received. */
export function winIfDone(lead: Lead, now = iso()): boolean {
  const deal = lead.deal;
  if (!deal || lead.stage === 'won' || lead.stage === 'stop' || (!paidFirst(deal) && !isFree(deal.service)) || (needsPaper(deal) && !deal.signedAt)) return false;
  deal.wonAt ??= now;
  move(lead, 'won', now);
  delete lead.next;
  return true;
}

export function markPaid(lead: Lead, payId: string, paid: NonNullable<Payment['paid']>, now = iso()): void {
  const payment = lead.deal?.payments.find((p) => p.id === payId);
  if (!payment) return;
  payment.status = 'paid';
  payment.paid = paid;
  log(lead, 'change', `${paid.test ? 'Test payment, no money moved' : 'Payment received'}: ${money(paid.amount, payment.currency)} for ${payment.what}${paid.check ? '. You had cancelled this payment, so look at it before it counts' : ''}`, now);
  lead.lastActivityAt = now;
  winIfDone(lead, now);
}

// ---------- what Ismail can press ----------

const day = (v: unknown, what: string) => { if (!isDay(v)) throw new Refused(`Please choose a date for ${what}.`); return v; };
const amount = (v: unknown, most: number): number | undefined => {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > most) throw new Refused('Please check that number.');
  return n;
};
const enter = (lead: Lead, stage: Lead['stage'], now: number) => {
  // A sale that is moving again is no longer lost, or waiting, or not a fit.
  if (DEALS.includes(stage) && lead.deal) { delete lead.deal.lost; delete lead.deal.later; delete lead.deal.notFit; }
  move(lead, stage, iso(now)); lead.lastActivityAt = iso(now); delete lead.next;
};
const endOf = (d: string) => `${d}T17:00:00.000Z`;

const unpriced = (deal: Deal) => !deal.price && !isFree(deal.service);
/** Before a price goes to anyone, it must be in their own currency. */
const needPrice = (deal: Deal) => {
  if (!deal.path && !wentOut(deal)) throw new Refused('Say on the card first whether this is a dental practice or another business. It decides the names and the papers they get.');
  if (!deal.currency) throw new Refused('Choose where the client is first, because it decides the currency.');
  if (priceOf(deal) === undefined) throw new Refused('Press “Work out the naira price” first. A client in Nigeria gets one fixed price in naira.');
};

const saleOf = (deal: Deal, sale?: number): OneSale => {
  const found = sale === undefined || sale === deal.sale ? deal : deal.past.find((p) => p.sale === sale);
  if (!found) throw new Refused('That sale is not on this card.');
  return found;
};
export const billed = (deal: Deal, id: unknown) => {
  const p = deal.payments.find((x) => x.id === id);
  if (!p?.bill) throw new Refused('That invoice is not on this card.');
  return p as Payment & { bill: NonNullable<Payment['bill']> };
};
/** Up to five lines, each with words, a price and how many. Naira has no kobo here. */
export function cleanLines(given: unknown, currency?: Money): BillLine[] {
  const lines = (Array.isArray(given) ? given : []).filter((l) => l && (text(l.what) || l.each)).slice(0, 6).map((l) => {
    const each = amount(l.each, 1e10), many = l.many === undefined || l.many === '' ? 1 : Number(l.many);
    if (!text(l.what) || !each) throw new Refused('Every line needs words and a price.');
    if (!Number.isInteger(many) || many < 1 || many > 999) throw new Refused('Write how many as a whole number.');
    return { what: text(l.what, 300), each: currency === 'NGN' ? Math.round(each) : cents(each) / 100, many };
  });
  if (!lines.length) throw new Refused('An invoice needs at least one line.');
  if (lines.length > 5) throw new Refused('An invoice holds five lines.');
  return lines;
}

type Step = (lead: Lead, deal: Deal, b: Body, now: number) => void;
export const DEAL_ACTIONS: Record<string, Step> = {
  sheet(_lead, deal, b) {
    const s: Body = b.sheet ?? {};
    for (const key of ['goal', 'ten', 'words', 'fix', 'fit', 'limit'] as const) if (key in s) deal.sheet[key] = text(s[key], 1500) || undefined;
    for (const [key, most] of [['enquiries', 1e6], ['bought', 1e6], ['missed', 1e6], ['worth', 1e8], ['software', 1e6]] as const) if (key in s) deal.sheet[key] = amount(s[key], most);
    if ('guess' in s) deal.sheet.guess = Boolean(s.guess);
  },
  deal(_lead, deal, b) {
    const same = (k: 'service' | 'price' | 'currency') => !(k in b) || String(b[k] ?? '') === String(deal[k] ?? '');
    if (live(deal) && (!same('service') || !same('price') || !same('currency') || 'auditPaid' in b || 'auditOff' in b || 'three' in b || 'had' in b || (('holdsUntil' in b || 'startOn' in b) && !deal.signedAt))) throw new Refused(GONE);
    if ('service' in b) {
      if (b.service && !Object.hasOwn(SERVICES, b.service)) throw new Refused('Please choose a service from the list.');
      if (b.service !== deal.service) {
        // Money and signatures belong to what they bought, so another service is another sale.
        if (deal.signedAt || deal.payments.some((p) => p.sale === deal.sale && p.status !== 'cancelled')) throw new Refused('This sale already has a payment or a signature. Press “Start another sale” for a different service.');
        if (isFree(b.service) && deal.path === 'general') throw new Refused('The free audits are for your first dental practices. Offer The Lost Customer Audit instead.');
        deal.service = b.service || undefined; deal.price = isFree(b.service) ? 0 : SERVICES[b.service]?.price || undefined; if (isFree(b.service)) deal.currency = 'USD';
        delete deal.leftOut; delete deal.auditOff; delete deal.naira; delete deal.guarantee; delete deal.called; if (!canThree(deal.service)) delete deal.three;
        clientPrice(deal);
      }
    }
    if ('had' in b) {
      if (b.had && b.had !== 'none' && !Object.hasOwn(BOUGHT, b.had)) throw new Refused('Please choose one from the list.');
      if (isSite(deal.service) && (deal.agreedAt || deal.signedAt || deal.payments.some((p) => p.sale === deal.sale && p.status !== 'cancelled'))) throw new Refused('They agreed to a price already, so it can’t change.');
      if (b.had) deal.had = b.had; else delete deal.had;
      if (isSite(deal.service)) { delete deal.leftOut; clientPrice(deal); }
    }
    if ('price' in b) {
      if (isFree(deal.service)) throw new Refused('A free audit has no price. Choose the paid audit to charge for it.');
      const price = amount(b.price, 1e6);
      const service = SERVICES[deal.service ?? ''];
      // The rule from the plan: never lower the price without taking something out.
      const low = floorOf(deal);
      if (service && price !== undefined && price < low && !text(b.why)) throw new Refused(`${nameFor(deal.service, deal.path)} is ${service.from ? 'from ' : ''}${dollars(low)}${deal.offer ? ' for this client' : ''}. For a lower price, write what you took out.`);
      if (service && price !== undefined && price < low) deal.leftOut = text(b.why, 500); else delete deal.leftOut;
      deal.price = price === undefined ? undefined : cents(price) / 100;
    }
    if ((b.currency === 'NGN' || b.currency === 'USD') && b.currency !== deal.currency && !isFree(deal.service)) {
      if (deal.agreedAt || deal.paperAt) throw new Refused('They agreed to a price already, so its currency can’t change.');
      deal.currency = b.currency; delete deal.auditOff; delete deal.naira;
    }
    // The same total, so it costs them nothing more. Once an invoice has gone, the parts stay as they are.
    if ('three' in b) {
      if (b.three && !canThree(deal.service)) throw new Refused('Three parts are only for the first package, with its assistant. The biggest one has its own three parts, and the others are paid in two halves.');
      if (deal.payments.some((p) => p.sale === deal.sale && p.status !== 'cancelled')) throw new Refused('An invoice for this sale has gone out already, so its parts stay as they are.');
      if (b.three) deal.three = true; else delete deal.three;
    }
    if ((b.auditPaid || b.auditOff) && !isPackage(deal.service)) throw new Refused('What they paid for an audit comes off a package only.');
    if ('auditPaid' in b) { if (b.auditPaid) deal.auditOff = auditValue(deal); else delete deal.auditOff; }
    if ('auditOff' in b) deal.auditOff = amount(b.auditOff, 1e8) || undefined;
    for (const key of ['holdsUntil', 'startOn'] as const) if (key in b) deal[key] = b[key] ? day(b[key], 'that') : undefined;
    for (const key of ['promises', 'leftOut'] as const) if (key in b) deal[key] = text(b[key], 1500) || undefined;
  },
  /** Fixes the naira price. The rate always comes from the website, never from what someone typed. */
  naira(lead, deal, b, now) {
    if (deal.currency !== 'NGN') throw new Refused('This is for a client in Nigeria.');
    if (!deal.price) throw new Refused('Choose the service and the price first.');
    if (deal.agreedAt || deal.paperAt) throw new Refused('They agreed to a naira price already. It stays the same to the end.');
    if (live(deal)) throw new Refused(GONE);
    if (!(b.rate > 0) || !isDay(b.date)) throw new Refused('There is no rate to use yet.');
    deal.naira = { total: toNaira(deal.price, b.rate), usd: deal.price, rate: b.rate, date: b.date, on: lagosDay(now), ...(b.moved && { moved: b.moved }) };
    if (deal.auditOff) deal.auditOff = auditValue(deal);
    log(lead, 'change', `Worked out the naira price: ${nairaText(toNaira(deal.price, b.rate))}, at ${nairaText(b.rate)} to $1`, iso(now));
  },
  /** Another sale to the same person. The first one stays on the card, with its payments. */
  newSale(lead, deal, _b, now) {
    if (!['won', 'lost', 'notfit'].includes(lead.stage)) throw new Refused('Finish this sale first: Won, Lost or Not a fit.');
    const old: OneSale & { sale: number } = { sale: deal.sale };
    for (const key of ['service', 'price', 'offer', 'currency', 'naira', 'auditOff', 'sentAt', 'agreedAt', 'signedAt', 'wonAt', 'handedOver', 'lost', 'startOn', 'paperAt', 'reached', 'edits', 'plan', 'papers', 'work', 'care', 'three', 'guarantee', 'called', 'path'] as const) if (deal[key] !== undefined) { Object.assign(old, { [key]: deal[key] }); if (key !== 'currency') delete deal[key]; }
    for (const key of ['promised', 'holdsUntil', 'leftOut', 'promises', 'later', 'notFit'] as const) delete deal[key];
    // An offer from the sale that ended can't be answered any more.
    for (const p of old.papers ?? []) if (!p.yes && !p.signed) p.stopped ??= iso(now);
    deal.past.push(old); deal.sale++; deal.followUps = 0;
    enter(lead, 'ready', now);
    log(lead, 'change', 'Started another sale', iso(now));
  },
  scoping(lead, deal, b, now) {
    deal.promised = b.by ? endOf(day(b.by, 'the proposal')) : workingDay(now, 2);
    enter(lead, 'scoping', now);
  },
  proposalSent(lead, deal, b, now) {
    if (!deal.service || unpriced(deal)) throw new Refused('Choose the service and the price first.');
    needPrice(deal);
    if (b.holdsUntil) deal.holdsUntil = day(b.holdsUntil, 'how long the price holds');
    if (!deal.holdsUntil || deal.holdsUntil <= lagosDay(now)) throw new Refused('Choose a date the price really holds until.');
    if (b.startOn) deal.startOn = day(b.startOn, 'the start');
    if (deal.service === 'audit') deal.guarantee = true;
    keepName(deal);
    deal.sentAt = iso(now); deal.followUps = 0;
    delete lead.repliedAt;
    enter(lead, 'proposal', now);
    log(lead, 'change', isFree(deal.service) ? `Sent the free audit agreement. They can sign until ${dateText(deal.holdsUntil)}` : `Sent the ${isBuild(deal.service) ? 'proposal' : 'quotation'}: ${saleName(deal)}, ${priceText(deal)}. The price holds until ${dateText(deal.holdsUntil)}`, iso(now));
  },
  doubt(lead, deal, b, now) {
    const doubt = EIGHT.find((d) => d.key === b.key);
    if (!doubt) throw new Refused('That doubt is not on the list.');
    if (b.undo) {
      const last = deal.doubts.map((d) => d.key).lastIndexOf(doubt.key);
      if (last >= 0) { deal.doubts.splice(last, 1); log(lead, 'change', `Took back the doubt “${doubt.doubt}”`, iso(now)); }
      return;
    }
    deal.doubts.push({ key: doubt.key, at: iso(now) });
    log(lead, 'reply', `They said: “${doubt.doubt}”`, iso(now));
    if (lead.stage === 'proposal') enter(lead, 'deciding', now);
  },
  deciding(lead, _deal, _b, now) { enter(lead, 'deciding', now); },
  agreed(lead, deal, _b, now) {
    // Said yes to with no quotation before it, so it's today's audit.
    if (deal.service === 'audit' && !deal.sentAt && !deal.agreedAt) deal.guarantee = true;
    if (!deal.sentAt && !deal.agreedAt) keepName(deal);
    if (!deal.service || unpriced(deal)) throw new Refused('Choose the service and the price first.');
    needPrice(deal);
    deal.agreedAt = iso(now);
    delete lead.repliedAt;
    enter(lead, 'agreed', now);
    winIfDone(lead, iso(now));
  },
  signed(lead, deal, b, now) {
    if (b.undo && (deal.papers ?? []).some((p) => p.signed)) throw new Refused('Their signature is on record, and that record stays.');
    if (b.undo && deal.work) throw new Refused('Their project has started from that signature, so it stays.');
    if (b.undo) { delete deal.signedAt; log(lead, 'change', 'Took back “signed”', iso(now)); return; }
    deal.signedAt = iso(now);
    log(lead, 'change', 'The agreement is signed', iso(now));
    winIfDone(lead, iso(now));
  },
  /** The agreement went to the client. With invoices on, the first one goes out right after this. */
  paperSent(lead, deal, b, now) {
    if (b.undo && live(deal)) throw new Refused('This one went out online. Take the papers back instead.');
    if (b.undo) {
      if (deal.payments.some((p) => p.sale === deal.sale && p.status !== 'cancelled')) throw new Refused('An invoice for this sale has gone out already. Cancel it first.');
      delete deal.paperAt; log(lead, 'change', 'Took back “I sent the agreement”', iso(now)); return;
    }
    if (!needsPaper(deal)) throw new Refused('This service needs no agreement. Press “They said yes in writing” when they do.');
    if (!deal.sentAt) throw new Refused('Press “I sent the proposal” first, so its price is kept.');
    needPrice(deal);
    deal.paperAt = iso(now);
    log(lead, 'change', 'Sent the agreement', iso(now));
  },
  /** A later payment is due now, because that part of the work passed the client's tests. */
  reached(lead, deal, b, now) {
    const d = saleOf(deal, b.sale), parts = partsOf(d), stage = Boolean(d.three && canThree(d.service)) && b.part === 1;
    if (!Number.isInteger(b.part) || b.part < 1 || b.part >= parts.length) throw new Refused('That payment is not part of this sale.');
    if (b.undo) {
      if (deal.payments.some((p) => p.sale === (b.sale ?? deal.sale) && p.part === b.part && p.status !== 'cancelled')) throw new Refused('The invoice for that has gone out already. Cancel it first.');
      delete d.reached?.[b.part]; log(lead, 'change', stage ? 'Took back “stage 2 is finished”' : 'Took back “passed their tests”', iso(now)); return;
    }
    // With a project open, its test list decides. An invoice never goes out on a test that hasn’t passed.
    const left = d.work && isBuild(d.service) && notPassed(d.work, d.service as Build, b.part, d.three);
    if (left) throw new Refused(left);
    d.reached = { ...d.reached, [b.part]: iso(now) };
    log(lead, 'change', checkedFirst(d.service) ? `They checked their ${checkedFirst(d.service)}` : stage ? 'Stage 2 is finished, and they’ve been told' : b.part === parts.length - 1 ? 'The system passed their tests' : 'The first department passed its tests', iso(now));
  },
  /** Who the invoices are for, where that isn't simply the person on the card. An empty box goes back to the card. */
  billTo(lead, deal, b, now) {
    const to = { ...deal.billTo };
    for (const [key, most] of [['name', 80], ['business', 120], ['address', 300], ['email', 254]] as const) if (key in b) { const v = text(b[key], most); if (v) to[key] = v; else delete to[key]; }
    if (to.email && !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(to.email)) throw new Refused('Please check the email address for invoices.');
    if (to.email && to.email !== deal.billTo?.email) log(lead, 'change', `Invoices go to ${to.email}`, iso(now));
    deal.billTo = to;
  },
  /** Changes a lined-up invoice, or holds it back, before it goes. */
  invEdit(lead, deal, b, now) {
    const d = saleOf(deal, b.sale), part = Number(b.part);
    if (!Number.isInteger(part) || part < 0) throw new Refused('That invoice is not lined up.');
    if (deal.payments.some((p) => p.sale === (b.sale ?? deal.sale) && p.part === part && p.status !== 'cancelled')) throw new Refused('That invoice has gone out already. Correct it from the invoice itself.');
    const e = { ...d.edits?.[part] };
    if ('hold' in b) { if (b.hold) e.hold = iso(now); else delete e.hold; log(lead, 'change', b.hold ? 'Held back a lined-up invoice' : 'Let a held invoice go again', iso(now)); }
    if (b.reset) { delete e.lines; delete e.less; delete e.due; }
    if ('lines' in b) { e.lines = cleanLines(b.lines, deal.currency); log(lead, 'change', 'Changed a lined-up invoice', iso(now)); }
    if ('less' in b) e.less = amount(b.less, 1e10) ?? 0;
    if ('due' in b) { if (b.due) e.due = day(b.due, 'when it is due'); else delete e.due; }
    if (e.lines) samePart(d, part, e.lines, e.less ?? (part === 0 ? d.auditOff : 0));
    else if (e.less !== undefined && e.less !== (part === 0 ? d.auditOff ?? 0 : 0)) samePart(d, part, [], 0);
    d.edits = { ...d.edits, [part]: e };
  },
  /** The client's page says "on hold" until he lets it go again. */
  invPause(lead, deal, b, now) {
    const p = billed(deal, b.pay);
    if (p.status !== 'open') throw new Refused('Only an invoice that isn’t paid can be paused.');
    if (b.on) p.bill.paused = iso(now); else delete p.bill.paused;
    log(lead, 'change', `${b.on ? 'Paused' : 'Opened again'} invoice ${p.bill.no}`, iso(now));
  },
  /** The number stays used, so there is never a gap. The same part doesn't go out again until he says so. */
  invCancel(lead, deal, b, now) {
    const p = billed(deal, b.pay);
    if (p.status !== 'open') throw new Refused('Only an invoice that isn’t paid can be cancelled.');
    p.status = 'cancelled'; p.bill.cancelled = iso(now); delete p.bill.paused;
    if (p.part !== undefined) { const d = saleOf(deal, p.sale); d.edits = { ...d.edits, [p.part]: { ...d.edits?.[p.part], hold: iso(now) } }; }
    log(lead, 'change', `Cancelled invoice ${p.bill.no}`, iso(now));
  },
  later(lead, deal, b, now) {
    const on = day(b.on, 'when to write to them');
    if (on <= lagosDay(now)) throw new Refused('Choose a day after today.');
    deal.later = { on, ...(text(b.why, 300) && { why: text(b.why, 300) }) };
    delete lead.repliedAt;
    enter(lead, 'later', now);
  },
  lost(lead, deal, b, now) {
    if (!Object.hasOwn(LOST, b.reason ?? '')) throw new Refused('Please choose one reason.');
    deal.lost = { reason: b.reason, at: iso(now), ...(text(b.words, 500) && { words: text(b.words, 500) }) };
    enter(lead, 'lost', now);
    log(lead, 'change', `Lost. Reason: ${LOST[b.reason]}${deal.lost.words ? `. “${deal.lost.words}”` : ''}`, iso(now));
  },
  notfit(lead, deal, b, now) {
    if (!text(b.why)) throw new Refused('Please write what they should fix first.');
    deal.notFit = text(b.why, 500);
    enter(lead, 'notfit', now);
    log(lead, 'change', `Not a fit. First thing to fix: ${deal.notFit}`, iso(now));
  },
  handedOver(lead, deal, _b, now) {
    if (lead.stage !== 'won') throw new Refused('This is for a sale that is won.');
    deal.handedOver = iso(now);
    log(lead, 'change', 'Handed over to delivery', iso(now));
    delete lead.next;
  },

  // ---------- payments ----------
  payNew(lead, deal, b, now) {
    const what = text(b.what, 120), currency = deal.currency;
    if (!currency) throw new Refused('Choose where the client is first, because it decides the currency.');
    let due = amount(b.amount, currency === 'NGN' ? 1e10 : 1e6);
    if (!what || !due || due < (currency === 'NGN' ? 100 : 1)) throw new Refused('A payment needs words and an amount.');
    due = currency === 'NGN' ? Math.round(due) : cents(due) / 100;
    if (deal.payments.some((p) => p.status === 'open' && p.what === what)) throw new Refused('There is already an open payment for that.');
    const part = Number.isInteger(b.part) && b.part >= 0 ? b.part as number : undefined;
    if (part !== undefined && deal.payments.some((p) => p.sale === deal.sale && p.part === part && p.status !== 'cancelled' && !p.paid?.test)) throw new Refused('There is already a payment for that part.');
    deal.payments.push({
      id: crypto.randomUUID(), key: crypto.randomUUID().replace(/-/g, ''), what, amount: due, currency, sale: deal.sale, ...(part !== undefined && { part }), ...(deal.service && { service: deal.service }),
      ...(text(b.number, 40) && { number: text(b.number, 40) }), ...(b.due && { due: day(b.due, 'when it is due') }), createdAt: iso(now), status: 'open', tries: [],
    });
    log(lead, 'change', `Made a payment for ${money(due, currency)}: ${what}`, iso(now));
  },
  payCancel(lead, deal, b, now) {
    const p = deal.payments.find((x) => x.id === b.pay);
    if (p?.bill) throw new Refused('Cancel the invoice instead.');
    if (!p || (p.status !== 'open' && !(p.status === 'paid' && p.paid?.test))) throw new Refused('Only an open payment or a test can be cancelled.');
    p.status = 'cancelled';
    log(lead, 'change', `Cancelled the payment for ${p.what}`, iso(now));
  },
  /** He looked at money that came after he cancelled, and it counts. */
  payFine(lead, deal, b, now) {
    const p = deal.payments.find((x) => x.id === b.pay);
    if (!p?.paid?.check) throw new Refused('There is nothing to check on that payment.');
    delete p.paid.check;
    log(lead, 'change', `You checked the payment for ${p.what}, and it counts`, iso(now));
    winIfDone(lead, iso(now));
  },
  /** Money that came by bank transfer, or through a link made by hand in Paystack. */
  payByHand(lead, deal, b, now) {
    const p = deal.payments.find((x) => x.id === b.pay);
    if (!p || p.status !== 'open') throw new Refused('Only an open payment can be marked as paid.');
    const got = amount(b.amount, 1e10), on = day(b.on, 'when it arrived');
    if (!got) throw new Refused('Write the amount that arrived.');
    if (on > lagosDay(now)) throw new Refused('That day has not come yet.');
    if (cents(got) < cents(p.amount)) throw new Refused(`${money(p.amount, p.currency)} was due. Ask for the rest before you mark it as paid.`);
    markPaid(lead, p.id, { at: endOf(on), ref: text(b.ref, 80) || 'Transfer', amount: got, how: 'transfer' }, iso(now));
  },
};

/** These stay possible after someone stops all messages, because a client can stop emails and still owe or pay. */
const PAPERWORK = ['paperSent', 'reached', 'billTo', 'invEdit', 'invPause', 'invCancel', 'signed', 'handedOver', 'payNew', 'payCancel', 'payByHand', 'payFine'];
/** Runs one of the steps above on a card. */
export function dealStep(lead: Lead, action: string, b: Body, now = Date.now()): void {
  if (lead.stage === 'stop' && !PAPERWORK.includes(action)) throw new Refused('They asked you to stop. Move the card out of Do not contact first, if they contacted you.');
  DEAL_ACTIONS[action](lead, dealOf(lead), b, now);
  refresh(lead, now);
}

/** Ismail wrote to them himself. A follow-up counts, and the next one is planned from the day the proposal went out. */
export function wroteTo(lead: Lead, b: Body, now = Date.now()): void {
  log(lead, 'message', `You wrote by ${b.by === 'whatsapp' ? 'WhatsApp' : 'email'}${text(b.text) ? `: ${text(b.text, 2000)}` : ''}`, iso(now));
  if (SALES.includes(lead.stage)) { if (lead.stage === 'proposal' && b.followUp) dealOf(lead).followUps++; }
  else if (lead.group === 'hot') { lead.answeredHotAt ??= iso(now); lead.followUps++; }
  delete lead.repliedAt;
  delete lead.next;
  refresh(lead, now);
}
/** They wrote back. Every automatic email stops, and so do the messages after a proposal. */
export function wroteBack(lead: Lead, b: Body, now = Date.now()): void {
  lead.repliedAt = iso(now); lead.lastActivityAt = iso(now);
  log(lead, 'reply', `They wrote back${text(b.text) ? `: ${text(b.text, 2000)}` : ''}`, iso(now));
  if (lead.may.contact === undefined && ['nurturing', 'quiet'].includes(lead.stage)) move(lead, 'qualifying', iso(now));
  if (lead.stage === 'proposal' || lead.stage === 'later') { move(lead, 'deciding', iso(now)); if (lead.deal) delete lead.deal.later; }
  delete lead.next;
  refresh(lead, now);
}

// ---------- words that fill themselves in ----------

export function saleWords(lead: Lead, more: Partial<SaleWords> = {}): SaleWords {
  const d = lead.deal;
  const last = d?.doubts.at(-1);
  return {
    first: lead.name.split(/\s+/)[0], ...(isFree(d?.service) && { free: true }), ...(d?.startOn && { start: dateText(d.startOn) }), ...(d?.holdsUntil && { holds: dateText(d.holdsUntil) }),
    ...(last && { doubt: EIGHT.find((x) => x.key === last.key)?.about }), ...(d?.service && { service: saleName(d) }), ...(d?.plan?.ready && { ready: isDay(d.plan.ready) ? dateText(d.plan.ready) : d.plan.ready }), ...(d?.plan?.not && { not: d.plan.not }), ...(checkedFirst(d?.service) && { halves: true }), ...(d && priceText(d) && { price: priceText(d) }), ...more,
  };
}
export const messagesFor = (lead: Lead, more?: Partial<SaleWords>) => saleMessages(saleWords(lead, more));

const months = (n: number) => (n < 1 ? 'less than a month' : `about ${Math.round(n)} ${Math.round(n) === 1 ? 'month' : 'months'}`);
export const valueWords = (v: Value, currency: Money = 'USD'): string[] => [
  `What slips away: about ${money(Math.round(v.month), currency)} a month`,
  `The careful version, if only half comes back: ${money(Math.round(v.careful), currency)} a month`,
  ...(v.months && v.carefulMonths ? [`To earn the price back: ${months(v.months)}, or ${months(v.carefulMonths)} on the careful version. Software costs come on top`] : []),
];

/** What each finished stage is worth, for the table in the proposal, once any audit has come off. The last one takes what is left. */
export function stageValues(deal: Deal): number[] {
  const price = priceOf(deal);
  if (!price || !isBuild(deal.service)) return [];
  const unit = deal.currency === 'NGN' ? 1 : 100, all = Math.round((price - (deal.auditOff ?? 0)) * unit);
  const first = STAGES_OF[deal.service as Build].slice(0, -1).map(([, , , s]) => Math.round((all * s) / 100));
  return [...first, all - first.reduce((a, b) => a + b, 0)].map((n) => n / unit);
}
const stages = (d: Deal) => { const v = stageValues(d); return v.length ? `Each finished stage: ${v.map((n, i) => `${i + 1}. ${money(n, currencyOf(d))}`).join(', ')}\n` : ''; };

/** Words and sums to paste into the Word proposal. Nothing here is written by AI. */
export function proposalNotes(lead: Lead): string {
  const d = lead.deal ?? dealOf(structuredClone(lead));
  const s = d.sheet;
  const service = SERVICES[d.service ?? ''];
  const cur = currencyOf(d);
  const v = valueCheck(s, priceOf(d));
  const parts = split(d), off = offOf(d);
  const less = isBuild(d.service) && priceOf(d) !== undefined ? d.auditOff : undefined;
  const n = (x: number | undefined, or: string) => (x === undefined ? `[${or}]` : new Intl.NumberFormat('en-US').format(x));
  return `FOR THE PROPOSAL: ${lead.name}${lead.business.name ? `, ${lead.business.name}` : ''}
Word file to use: ${service && !service.template ? 'none. Make this one under Proposals on the card' : service && d.currency ? `${service.template}, in ${cur === 'NGN' ? 'naira' : 'dollars'}` : '[choose the service, and where the client is, first]'}

What you told me
${s.words ?? '[the problem, in their words]'}
You get about ${n(s.enquiries, 'number')} enquiries a month. About ${n(s.missed, 'number')} never hear from you a second time.${v ? ` By your numbers, that’s around ${money(Math.round(v.month), cur)} a month.` : ' By your numbers, that’s around [amount] a month.'}${s.guess ? ' These numbers are a careful guess, and we’ll check them in the first week.' : ''}

What I suggest
${saleName(d) || '[service]'}. ${s.fit ?? '[why it fits, from what they said]'}

What it won’t do
${s.limit ?? '[one honest limit]'}

Price
${priceText(d) ?? '[price]'}${d.leftOut ? `. Left out: ${d.leftOut}` : ''}
${off ? `The usual price is ${money(off.list, cur)}. ${off.why}
` : ''}${less ? `Audit already paid, taken off: ${money(less, cur)}. The price left: ${money(cents(priceOf(d)! - less) / 100, cur)}
` : ''}${parts.map((p) => `${p.what}: ${money(p.amount, cur)}`).join('\n') || '[how it is paid]'}
Software, paid by them: ${s.software === undefined ? '[amount]' : money(s.software, cur)} a month
${cur === 'NGN' && d.naira ? `Worked out on: ${dateText(d.naira.on)}\n` : ''}${stages(d)}
Dates
The price holds until: ${d.holdsUntil ? dateText(d.holdsUntil) : '[a real date]'}
Start: ${d.startOn ? dateText(d.startOn) : '[date]'}

For you, not for the proposal
${v ? valueWords(v, cur).join('\n') : 'The value check needs all four numbers.'}
${v?.worthIt === false ? 'The careful version takes longer than 12 months. Suggest something smaller, and say why.\n' : ''}Doubts so far: ${[...new Set(d.doubts.map((x) => EIGHT.find((e) => e.key === x.key)?.doubt))].join('. ') || 'none recorded'}
Promises you made: ${d.promises ?? 'none recorded'}`;
}

/** The note that goes with a new client from Module 5 to Module 6. */
export function clientNote(lead: Lead): string {
  const d = lead.deal ?? dealOf(structuredClone(lead));
  const s = d.sheet;
  const service = SERVICES[d.service ?? ''];
  const signed = (d.papers ?? []).find((p) => p.signed);
  const paid = d.payments.filter((p) => p.status !== 'cancelled' && p.sale === d.sale).map((p) => `- ${p.what}: ${money(p.amount, p.currency)}, ${counts(p) ? `paid ${dateText(lagosDay(p.paid!.at))}` : `not paid yet${p.due ? `, due ${dateText(p.due)}` : ''}`}`);
  return `NEW CLIENT: ${lead.name}${lead.business.name ? `, ${lead.business.name}` : ''}

What they bought: ${saleName(d) || '[service]'}, ${priceText(d) ?? '[price]'}
Left out: ${d.leftOut ?? 'nothing beyond the scope limits'}
Start date: ${d.startOn ? dateText(d.startOn) : '[date]'}

What you promised
${d.promises ?? '[every promise from calls and messages, with dates]'}

The number to beat
${s.missed ? `About ${s.missed} of ${s.enquiries ?? '[number]'} enquiries a month got no second message before the work started${s.guess ? '. This is a guess, so measure it in the first week' : ''}.` : '[their figure before the work starts]'}

People
Contact: ${lead.name}${lead.role ? `, ${lead.role}` : ''}. ${[lead.email, lead.phone].filter(Boolean).join(', ')}
Who decides: ${signed ? signed.signed!.name : '[name]'}
Who will look after the system: ${d.plan?.keeper ?? '[name]'}

What you need from them
[accounts, approved answers, prices, opening hours]

Doubts they had
${[...new Set(d.doubts.map((x) => EIGHT.find((e) => e.key === x.key)?.doubt))].map((x) => `- ${x}`).join('\n') || '- None recorded'}

Papers
Agreement signed: ${d.signedAt ? `${dateText(lagosDay(d.signedAt))}${signed ? `, ${signed.signed!.pen ? 'on paper' : 'online'}, ${signed.no}` : ''}` : needsPaper(d) ? 'NOT YET' : 'not needed for this service'}
${paid.join('\n') || '- No payments recorded'}
May I name them or show the work? ${signed ? `${['name', 'pictures', 'results'].map((k, i) => `${['Name them', 'Show pictures', 'Share results'][i]}: ${signed.signed!.ticks[k] ? 'yes' : 'no'}`).join('. ')}. From their signed agreement` : '[yes or no]'}`;
}

// ---------- the monthly count ----------

export interface Month { held: number; proposals: number; won: number; lost: number; doubts: [string, number][]; reasons: [string, number][] }
const count = (keys: string[]) => [...keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
/** Counts what happened in one month, Lagos time, such as "2027-01". */
export function monthOf(leads: Pick<Lead, 'history' | 'deal'>[], month: string): Month {
  const during = (at?: string) => Boolean(at) && lagosDay(at!).startsWith(month);
  const deals = leads.map((l) => l.deal).filter((d): d is Deal => Boolean(d));
  // Earlier sales on the same card count in the month they happened too.
  const sales: OneSale[] = deals.flatMap((d) => [d, ...d.past]);
  const lost = sales.filter((d) => during(d.lost?.at));
  return {
    held: leads.reduce((n, l) => n + l.history.filter((h) => h.kind === 'call' && h.text === 'The Growth Call took place' && during(h.at)).length, 0),
    proposals: sales.filter((d) => during(d.sentAt)).length,
    won: sales.filter((d) => during(d.wonAt) && !isFree(d.service)).length,
    lost: lost.length,
    doubts: count(deals.flatMap((d) => d.doubts.filter((x) => during(x.at)).map((x) => EIGHT.find((e) => e.key === x.key)?.doubt ?? x.key))).slice(0, 3),
    reasons: count(lost.map((d) => LOST[d.lost!.reason])),
  };
}
