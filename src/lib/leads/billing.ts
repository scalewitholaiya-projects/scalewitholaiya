// Sends invoices and receipts, and shows a client their own. Everything passes the switch in the invoice settings.
// An invoice gets its number in the same save that puts it on the card, and only then is it emailed, once.
import { createHmac } from 'node:crypto';
import { iso, log } from './card.ts';
import { careStep } from './care.ts';
import { careNote, clientEnds, findCare, monthNow } from './care-plan.ts';
import { env, leadsOn } from './config.ts';
import { Refused, billed, cleanLines, dateText, isDay, money, samePart } from './deal.ts';
import { handOver, tellIsmail, type Made } from './email.ts';
import { same } from './guard.ts';
import { giveReceipt, invoiceView, issue, lineUp, maskBilling, needsReceipt, preview, problem, register, sampleLead, swap, totals, unsure, type InvoiceView, type Lined } from './invoice.ts';
import { cancelMail, careEndMail, invoiceMail, receiptMail } from './invoice-mail.ts';
import { lagosDay } from './score.ts';
import { changeLead, getBilling, getLead, getSettings, numberLead, raiseNumber, saveBilling } from './store.ts';
import type { Bank, BillLine, Billing, Lead, Payment, Settings } from './types.ts';

const OPEN = (id: string): [string, string] => ['Open their invoices', `/admin-olaiya/invoices?open=${id}`];
const text = (v: unknown, most = 200) => (typeof v === 'string' ? v.trim().slice(0, most) : '');
type Body = Record<string, any>;

/** Why nothing can go right now, if so. Test mode never uses up a number. */
export const blocked = (billing: Billing, settings: Settings) => (!billing.on ? 'Invoices are switched off in the invoice settings.' : settings.sending !== 'on' ? 'Sending is not on, so no invoice can go. Turn it on under Leads, Settings.' : undefined);

// ---------- sending ----------

/** Emails it and records how that went. "tries" is part of the key, so the email service drops a second copy of the same try. */
async function mail(settings: Settings, lead: Lead, pay: Payment, kind: 'invoice' | 'receipt', made: Made): Promise<boolean> {
  const of = (p?: Payment) => (kind === 'invoice' ? p?.bill : p?.bill?.receipt);
  const got = await handOver(settings, { id: lead.id, to: pay.bill!.to.email, who: pay.bill!.to.name, made, key: `${kind}-${pay.id}-${of(pay)!.tries}` }).catch(() => null);
  const no = of(pay)!.no;
  await changeLead(lead.id, (card) => {
    const mine = of(card.deal?.payments.find((p) => p.id === pay.id));
    if (!mine) return false;
    if (got) mine.mailed = iso();
    log(card, 'email', got ? `Sent ${kind} ${no} to ${pay.bill!.to.email}` : `The email with ${kind} ${no} may not have gone. Check before you send it again`);
  });
  return Boolean(got);
}

const who = (pay: Payment) => pay.bill!.to.business || pay.bill!.to.name;
async function afterInvoice(settings: Settings, billing: Billing, lead: Lead, pay: Payment, bySelf: boolean): Promise<{ sent: boolean; said: string }> {
  const sent = await mail(settings, lead, pay, 'invoice', invoiceMail(lead.id, pay));
  const next = lineUp(lead, billing).find((l) => l.sale === pay.sale);
  await tellIsmail(settings, `${sent ? 'Invoice sent' : 'Please check an invoice'}: ${pay.bill!.no}, ${who(pay)}`, [
    sent ? `Invoice ${pay.bill!.no} went to **${who(pay)}** at ${pay.bill!.to.email}${bySelf ? ', by itself' : ''}.` : `Invoice ${pay.bill!.no} for **${who(pay)}** has its number, but its email may not have gone. Look at it before you send it again.`,
    `${pay.what}: ${money(pay.amount, pay.currency)}, due ${dateText(pay.due!)}.`,
    ...(next ? ['', `Next in line: ${next.what}, ${money(next.amount, next.currency)}. It goes ${next.when}.`] : []),
  ], `invoice-note-${pay.id}-${pay.bill!.tries}`, OPEN(lead.id)).catch(() => false);
  return { sent, said: sent ? `Invoice ${pay.bill!.no} has gone to ${pay.bill!.to.email}.` : `Invoice ${pay.bill!.no} has its number, but the email may not have gone. Open it to send it again.` };
}

/** Sends every invoice on this card whose moment has come. Safe to run again: one that has gone is no longer lined up. */
export async function sendDue(id: string, now = Date.now(), bySelf = true): Promise<string[]> {
  const [billing, settings] = await Promise.all([getBilling(), getSettings()]);
  if (blocked(billing, settings)) return [];
  const said: string[] = [];
  for (let i = 0; i < 6; i++) {
    let made: Payment | undefined, why: string | undefined;
    const lead = await numberLead(id, (card, take) => {
      made = why = undefined;
      for (const item of lineUp(card, billing, now).filter((l) => l.auto)) {
        const stop = problem(card, item, billing);
        if (stop) { why ??= stop; continue; }
        made = issue(card, item, take, now);
        return;
      }
      return false;
    });
    if (!lead || !made) { if (why) said.push(`The invoice hasn’t gone. ${why}`); break; }
    said.push((await afterInvoice(settings, billing, lead, made, bySelf)).said);
  }
  return said;
}

/** Receipts for money that has arrived. */
export async function sendReceipts(id: string, now = Date.now()): Promise<string[]> {
  const [billing, settings] = await Promise.all([getBilling(), getSettings()]);
  if (blocked(billing, settings)) return [];
  const said: string[] = [];
  for (let i = 0; i < 6; i++) {
    let made: Payment | undefined;
    const lead = await numberLead(id, (card, take) => {
      const waiting = needsReceipt(card)[0];
      made = waiting && giveReceipt(card, waiting.id, billing, take, now);
      return made ? undefined : false;
    });
    if (!lead || !made) break;
    const sent = await mail(settings, lead, made, 'receipt', receiptMail(id, made));
    said.push(sent ? `Receipt ${made.bill!.receipt!.no} has gone to ${made.bill!.to.email}.` : `Receipt ${made.bill!.receipt!.no} is ready, but its email may not have gone.`);
  }
  return said;
}

/** The daily run does what a press couldn't, such as an invoice that waited for bank details, or next month's care. */
export async function dailyInvoices(leads: Lead[], now = Date.now()): Promise<{ sent: number; look: string[] }> {
  const [billing, settings] = await Promise.all([getBilling(), getSettings()]);
  const look: string[] = [];
  let sent = 0;
  if (!billing.on) return { sent, look };
  if (!blocked(billing, settings)) for (const lead of leads) {
    try {
      if (lineUp(lead, billing, now).some((l) => l.auto)) sent += (await sendDue(lead.id, now)).filter((s) => s.startsWith('Invoice')).length;
      if (needsReceipt(lead).length) await sendReceipts(lead.id, now);
    } catch (error) { console.error('Invoices: a card was skipped today', error instanceof Error ? error.message : 'error'); look.push(`${lead.name}: something went wrong with an invoice, so look at the card`); }
  }
  for (const old of leads) {
    const lead = await getLeadIfBusy(old);
    for (const l of lineUp(lead, billing, now).filter((x) => x.auto)) { const p = blocked(billing, settings) ?? problem(lead, l, billing); if (p) look.push(`${lead.name}: the invoice for ${l.what} hasn’t gone. ${p}`); }
    for (const { pay } of register([lead])) {
      if (pay.status === 'cancelled') continue;
      if (unsure(pay.bill, now)) look.push(`${who(pay)}: the email with invoice ${pay.bill.no} may not have gone`);
      if (pay.bill.receipt && unsure(pay.bill.receipt, now)) look.push(`${who(pay)}: the email with receipt ${pay.bill.receipt.no} may not have gone`);
      if (pay.status === 'open' && !pay.bill.paused && pay.due! < lagosDay(now)) look.push(`${who(pay)}: ${money(pay.amount, pay.currency)} on invoice ${pay.bill.no} was due ${dateText(pay.due!)}. Check your account, then record it or write to them`);
    }
  }
  return { sent, look };
}
const getLeadIfBusy = async (lead: Lead) => (lead.deal ? await getLead(lead.id) ?? lead : lead);

// ---------- what Ismail can press ----------

const need = <T>(v: T | null | undefined, words = 'That card no longer exists.'): T => { if (!v) throw new Refused(words); return v; };
const ready = async () => {
  const [billing, settings] = await Promise.all([getBilling(), getSettings()]);
  const stop = blocked(billing, settings);
  if (stop) throw new Refused(stop);
  return { billing, settings };
};
const lined = (lead: Lead, billing: Billing, b: Body): Lined => need(lineUp(lead, billing).find((l) => l.sale === (b.sale ?? lead.deal?.sale) && l.part === b.part), 'That invoice is no longer lined up.');
const DOUBLE = 60_000;

/** Eight or more digits, letters and spaces kept out. */
const digits = (v: unknown) => text(v, 60).replace(/[\s-]/g, '');
/** The check that every United States routing number passes. It catches one wrong digit. */
export const routingOk = (n: string) => /^\d{9}$/.test(n) && [3, 7, 1, 3, 7, 1, 3, 7, 1].reduce((s, w, i) => s + w * Number(n[i]), 0) % 10 === 0;
const samplePath = () => createHmac('sha256', env.cronSecret()).update('invoice-sample').digest('hex').slice(0, 32);

export const INVOICE_ACTIONS: Record<string, (b: Body) => Promise<unknown>> = {
  async billing(b) {
    const change: Partial<Billing> = {};
    if (b.start === 'sent' || b.start === 'signed') change.start = b.start;
    if ('days' in b) { const n = Number(b.days); if (!Number.isInteger(n) || n < 1 || n > 60) throw new Refused('Choose between 1 and 60 days.'); change.days = n; }
    if ('address' in b) { if (!text(b.address, 200)) throw new Refused('An invoice needs your address.'); change.address = text(b.address, 200); }
    if (typeof b.on === 'boolean') {
      const [now, settings] = await Promise.all([getBilling(), getSettings()]);
      if (b.on && !settings.sales) throw new Refused('Turn on the sales steps first. Invoices follow them.');
      if (b.on && !now.ngn && !now.usd) throw new Refused('Add your bank details first, so clients know where to pay.');
      // Anything that was ready earlier waits for a press, so switching this on never sends a pile of old invoices.
      if (b.on !== now.on) Object.assign(change, { on: b.on, ...(b.on && { since: iso() }) });
    }
    return { billing: maskBilling(Object.keys(change).length ? await saveBilling(change) : await getBilling()) };
  },
  /** Typed twice, checked, and kept only in the private settings. Never logged, and never sent back whole. */
  async bank(b) {
    const which = b.currency === 'NGN' ? 'ngn' : b.currency === 'USD' ? 'usd' : undefined;
    if (!which) throw new Refused('Choose naira or dollars.');
    let bank: Bank | undefined;
    if (!b.remove) {
      const number = digits(b.number);
      if (!text(b.bank) || !text(b.name)) throw new Refused('Write the bank’s name and the name on the account.');
      if (which === 'ngn' ? !/^\d{10}$/.test(number) : !/^[A-Za-z0-9]{5,34}$/.test(number)) throw new Refused(which === 'ngn' ? 'A Nigerian account number has 10 digits.' : 'Please check the account number.');
      if (number !== digits(b.again)) throw new Refused('The two account numbers are not the same. Type them again.');
      const routing = digits(b.routing), wire = digits(b.wire), swift = digits(b.swift).toUpperCase();
      if (which === 'usd' && [routing, wire].some((n) => n && !routingOk(n))) throw new Refused('A routing number has 9 digits, and that one doesn’t add up. Please check it.');
      if (swift && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(swift)) throw new Refused('A SWIFT code has 8 or 11 letters and numbers. Please check it.');
      if (which === 'usd' && !routing && !wire && !swift) throw new Refused('Add a routing number or a SWIFT code, or a client abroad can’t send you money.');
      bank = { bank: text(b.bank, 80), name: text(b.name, 80), number, ...(which === 'usd' && { ...(text(b.kind, 40) && { kind: text(b.kind, 40) }), ...(routing && { routing }), ...(wire && { wire }), ...(swift && { swift }), ...(text(b.address, 200) && { address: text(b.address, 200) }) }) };
    }
    const billing = await saveBilling({ [which]: bank, ...(!bank && !(await getBilling())[which === 'ngn' ? 'usd' : 'ngn'] && { on: false }) });
    // Someone else changing where the money goes is the worst that could happen here, so he always hears of it.
    await tellIsmail(await getSettings(), `Your ${which === 'ngn' ? 'naira' : 'dollar'} bank details were ${bank ? 'changed' : 'removed'}`, [`The ${which === 'ngn' ? 'naira' : 'dollar'} bank details on your invoices were ${bank ? `changed to **${bank.bank}**, account ending ${bank.number.slice(-4)}` : 'removed'}.`, '', 'If this wasn’t you, switch invoices off and change your admin password straight away.'], `bank-${which}-${Date.now()}`, ['Open your invoices', '/admin-olaiya/invoices']).catch(() => false);
    return { billing: maskBilling(billing) };
  },
  /** He already used some numbers in another place, such as the Excel file. */
  async invStart(b) {
    const last = Number(b.last), kind = b.kind === 'receipt' ? 'receipt' : 'invoice';
    if (!Number.isInteger(last) || last < 1 || last > 9999) throw new Refused('Write the last number you used, such as 4.');
    return { numbers: await raiseNumber(`${kind}${lagosDay(Date.now()).slice(0, 4)}`, last) };
  },
  /** Exactly what the client sees, or will see, with the real bank details. */
  async invSee(b) {
    const billing = await getBilling();
    if (b.sample) return { view: preview(sampleLead(), lineUp(sampleLead(), DEFAULT_START)[0], billing) };
    const lead = need(await getLead(b.id));
    return { view: b.pay ? invoiceView(billed(need(lead.deal), b.pay), billing) : preview(lead, lined(lead, billing, b), billing) };
  },
  /** Sends a lined-up invoice now, whatever it was waiting for. */
  async invSend(b) {
    const { billing, settings } = await ready();
    let made: Payment | undefined;
    const lead = need(await numberLead(b.id, (card, take) => {
      const item = lined(card, billing, b), stop = problem(card, item, billing);
      if (stop) throw new Refused(stop);
      made = issue(card, item, take);
    }));
    const { said } = await afterInvoice(settings, billing, lead, made!, false);
    return { lead: await getLead(b.id), said };
  },
  /** One for something outside the price they agreed. */
  async invNew(b) {
    const { billing, settings } = await ready();
    let made: Payment | undefined;
    const lead = need(await numberLead(b.id, (card, take) => {
      const deal = need(card.deal, 'Choose the service and where the client is first.');
      const currency = need(deal.currency, 'Choose where the client is first, because it decides the currency.');
      const lines = cleanLinesOf(b, currency), { total } = totals(lines, currency), due = dueOf(b.due);
      const stop = problem(card, { amount: total, currency, lines }, billing);
      if (stop) throw new Refused(stop);
      const what = lines[0].what.slice(0, 120);
      if (deal.payments.some((p) => p.status === 'open' && p.bill && p.what === what && p.amount === total)) throw new Refused('There’s already an open invoice for exactly that.');
      made = issue(card, { sale: deal.sale, what, currency, lines, amount: total, due, why: '' }, take);
    }));
    const { said } = await afterInvoice(settings, billing, lead, made!, false);
    return { lead: await getLead(b.id), said };
  },
  /** Something was wrong on it. The old one is cancelled and the right one goes, with a new number. */
  async invFix(b) {
    const { billing, settings } = await ready();
    let made: Payment | undefined;
    const lead = need(await numberLead(b.id, (card, take) => {
      const old = billed(need(card.deal), b.pay), lines = cleanLinesOf(b, old.currency);
      const deal = card.deal!;
      samePart(deal.sale === old.sale ? deal : deal.past.find((s) => s.sale === old.sale), old.part, lines, Number(b.less) || 0);
      const stop = problem(card, { amount: totals(lines, old.currency, Number(b.less) || 0).total, currency: old.currency, lines }, billing);
      if (stop) throw new Refused(stop);
      made = swap(card, b.pay, { lines, ...(Number(b.less) > 0 && { less: Number(b.less) }), due: dueOf(b.due) }, take);
    }));
    const { said } = await afterInvoice(settings, billing, lead, made!, false);
    return { lead: await getLead(b.id), said };
  },
  /** The same invoice or receipt by email once more, for when they can't find it. A mistyped address can be put right here. */
  async invAgain(b) {
    const { settings } = await ready();
    const kind = b.receipt ? 'receipt' : 'invoice';
    const lead = need(await changeLead(b.id, (card) => {
      const p = billed(need(card.deal), b.pay), mine = kind === 'receipt' ? p.bill.receipt : p.bill;
      if (!mine || (kind === 'invoice' && p.status !== 'open') || p.bill.paused) throw new Refused('Only an open invoice can be sent again.');
      if (Date.now() - Date.parse(mine.tried ?? '') < DOUBLE) throw new Refused('It went less than a minute ago. Wait a moment, then try again if they still don’t have it.');
      const to = { ...p.bill.to, email: card.deal?.billTo?.email ?? card.email };
      const stop = problem({ ...card, deal: { ...card.deal!, billTo: to } }, { amount: p.amount, currency: p.currency, lines: p.bill.lines }, { ngn: { number: 'x' } as Bank, usd: { number: 'x' } as Bank });
      if (stop) throw new Refused(stop);
      p.bill.to = to; mine.tries++; mine.tried = iso();
    }));
    const pay = billed(lead.deal!, b.pay);
    const sent = await mail(settings, lead, pay, kind, kind === 'receipt' ? receiptMail(b.id, pay) : invoiceMail(b.id, pay, true));
    return { lead: await getLead(b.id), said: sent ? `Sent again to ${pay.bill.to.email}.` : 'The email service didn’t accept it. Try again in a few minutes.' };
  },
  /** An email to himself, with a private page that shows a made-up client and his real bank details. */
  async invSample() {
    const [billing, settings] = await Promise.all([getBilling(), getSettings()]);
    if (settings.sending === 'off') throw new Refused('Turn on test mode or sending first. While sending is off, nothing leaves the website.');
    const lead = sampleLead(), year = lagosDay(Date.now()).slice(0, 4);
    const pay = issue(lead, lineUp(lead, billing)[0] ?? lineUp(lead, DEFAULT_START)[0], () => 0);
    pay.bill!.no = `SWO-${year}-SAMPLE`; pay.key = samplePath();
    const got = await handOver({ ...settings, sending: 'test' }, { id: 'sample', to: settings.alertTo, who: 'a made-up client', made: invoiceMail('sample', pay), key: `invoice-sample-${Date.now()}` });
    if (!got) throw new Refused('The email service did not accept it.');
    return { said: `A sample has gone to ${settings.alertTo}.` };
  },
};
const DEFAULT_START = { start: 'sent' as const, days: 7 };
const dueOf = (v: unknown) => { if (!isDay(v) || v < lagosDay(Date.now())) throw new Refused('Choose a due date that hasn’t passed.'); return v; };
const cleanLinesOf = (b: Body, currency: 'NGN' | 'USD'): BillLine[] => cleanLines(b.lines, currency);

/** Tells the client that an invoice is cancelled. Cancelling itself is a step on the card. */
export async function tellCancelled(lead: Lead, payId: string): Promise<string[]> {
  const settings = await getSettings(), pay = billed(lead.deal!, payId);
  if (settings.sending !== 'on') return [];
  const got = await handOver(settings, { id: lead.id, to: pay.bill.to.email, who: pay.bill.to.name, made: cancelMail(lead.id, pay), key: `cancelled-${pay.id}` }).catch(() => null);
  return [got ? `Cancelled. ${pay.bill.to.email} has been told.` : 'Cancelled. The email to the client may not have gone.'];
}

// ---------- what a client sees ----------

const KEY = /^[0-9a-f]{32}$/;
/** Reads one invoice link. The long key is the only way in, and it opens this one invoice and nothing else. */
export async function viewInvoice(id: string, key: string): Promise<InvoiceView> {
  if (!leadsOn() || !KEY.test(key)) return { state: 'gone' };
  if (id === 'sample') {
    if (!same(key, samplePath())) return { state: 'gone' };
    const lead = sampleLead(), view = preview(lead, lineUp(lead, DEFAULT_START)[0], await getBilling());
    return view;
  }
  if (!/^[\w-]{8,64}$/.test(id)) return { state: 'gone' };
  const lead = await getLead(id), pay = lead?.deal?.payments.find((p) => p.bill && p.key === key);
  if (!pay) return { state: 'gone' };
  const care = careNote(lead!, pay);
  return { ...invoiceView(pay, await getBilling()), ...(care && { care }) } as InvoiceView;
}

/** A client stops their own Monthly Care, on the page of any of its invoices. As easy as saying yes was: no reason is asked for, and nobody has to be called. */
export async function stopCare(b: Body): Promise<{ view: InvoiceView }> {
  const { card: id, key } = b;
  if (!leadsOn() || typeof id !== 'string' || typeof key !== 'string' || !KEY.test(key) || !/^[\w-]{8,64}$/.test(id)) throw new Refused('This link isn’t open. Message Ismail and he’ll stop it for you.');
  let done: { pay: Payment; last: string; begun: boolean; cancelled: string[]; plan: string; sale: number } | undefined;
  const lead = need(await changeLead(id, (card) => {
    done = undefined;
    const pay = card.deal?.payments.find((p) => p.bill && p.key === key), c = pay?.part !== undefined ? findCare(card, pay.sale) : undefined;
    if (!pay || !c || c.care.ended) throw new Refused('There’s no Monthly Care to stop on this page. Message Ismail if that’s a surprise.');
    if (c.care.stop) return false;
    if (!clientEnds(c).some((x) => x.last === b.last)) throw new Refused('This page has changed since you opened it. Please load it again.');
    const open = c.deal.payments.filter((p) => p.status === 'open' && p.bill), begun = monthNow(c, lagosDay(Date.now())) >= 0;
    careStep(card, 'careStop', { sale: pay.sale, last: b.last, them: true });
    done = { pay, last: b.last, begun, cancelled: open.filter((p) => (p.status as string) === 'cancelled').map((p) => p.bill!.no), plan: c.name, sale: pay.sale };
  }), 'This link isn’t open. Message Ismail and he’ll stop it for you.');
  if (done) {
    const settings = await getSettings(), d = done, stop = careNote(lead, d.pay)?.stop;
    const told = settings.sending === 'on' && await handOver(settings, { id, to: d.pay.bill!.to.email, who: d.pay.bill!.to.name, made: careEndMail(id, d.pay, { ...d, ...(stop?.back && { back: stop.back }) }), key: `care-stop-${d.sale}-${d.last}` }).catch(() => null);
    if (told) await changeLead(id, (card) => { const care = findCare(card, d.sale)?.sale.care; if (!care?.stop) return false; care.closing.told = lagosDay(Date.now()); log(card, 'email', `Told ${d.pay.bill!.to.email} in writing that their care ends on ${dateText(d.last)}`); });
    await tellIsmail(settings, `They stopped Monthly Care: ${who(d.pay)}`, [`**${who(d.pay)}** pressed “Stop Monthly Care” on their invoice page. ${d.begun ? `Their last day is ${dateText(d.last)}` : 'It hadn’t begun yet'}, and no invoice goes after that.`, ...(d.cancelled.length ? [`Cancelled: ${d.cancelled.join(', ')}.`] : []), ...(stop?.back ? [`Send back ${stop.back}, then record it.`] : []), told ? `${d.pay.bill!.to.email} has it in writing.` : `The email to ${d.pay.bill!.to.email} didn’t go, so write to them yourself.`, '', 'The closing list is on their care page.'], `care-stop-note-${id}-${d.sale}-${d.last}`, ['Open their Monthly Care', `/admin-olaiya/care?open=${id}`]).catch(() => false);
  }
  return { view: await viewInvoice(id, key) };
}
