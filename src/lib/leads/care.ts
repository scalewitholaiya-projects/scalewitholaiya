// Monthly Care's steps, Module 7. Care follows a quotation they said yes to, and lives on the sale it belongs to.
// The same steps run on the practice page. The invoices follow by themselves from what is written here.
import { CLOSING, KINDS, NOTICE_DAYS, SIGNS, WHY, type CareKind, type CloseKey, type SignKey, type WhyKey } from '../../content/care.ts';
import { iso, log, refresh } from './card.ts';
import { endChoices, findCare, monthNow, monthOf, openFixes, priceFrom, stateOf, type CareClient } from './care-plan.ts';
import { Refused, dateText, isDay, money } from './deal.ts';
import { lagosDay } from './score.ts';
import type { Care, CareEntry, CareMonth, Lead } from './types.ts';

type Body = Record<string, any>;
const text = (v: unknown, most = 400) => (typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, most) : '');
const past = (v: unknown, what: string, today: string) => { if (!isDay(v)) throw new Refused(`Please choose a date for ${what}.`); if (v > today) throw new Refused('That day has not come yet.'); return v; };
const whole = (v: unknown, most: number) => { const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > most) throw new Refused('Please write a whole number.'); return n; };
/** A password must never be kept here, and people do paste them in a hurry. */
const SECRET = /\b(pass ?word|passcode|pin|api ?key|secret|recovery (code|phrase))\b\s*(is|:|=)/i;
const COUNTS: Partial<Record<CareKind, string>> = { answers: 'how many answers you changed', help: 'how many minutes it took' };

type Step = (lead: Lead, c: CareClient, care: Care, b: Body, now: number) => void;
export const CARE_ACTIONS: Record<string, Step> = {
  /** One thing done for them, or a change to one already written. */
  careLog(_lead, _c, care, b, now) {
    const today = lagosDay(now);
    if (b.drop) { care.log = care.log.filter((e) => e.id !== b.drop); return; }
    if (typeof b.what === 'string' && SECRET.test(b.what)) throw new Refused('That looks like a password or a key. Please never write one here.');
    const old = care.log.find((e) => e.id === b.row);
    if (b.row && !old) throw new Refused('That line is no longer there.');
    if (!old && !Object.hasOwn(KINDS, b.kind ?? '')) throw new Refused('Choose what you did from the list.');
    if (!old && care.log.length >= 600) throw new Refused('This record is full.');
    const e: CareEntry = old ? { ...old } : { id: crypto.randomUUID().slice(0, 8), on: today, kind: b.kind, what: '' };
    if ('on' in b) e.on = past(b.on, 'that', today);
    if ('what' in b) e.what = text(b.what);
    if (e.kind === 'check') { if ('ok' in b) e.ok = b.ok !== false; e.ok ??= true; e.what ||= e.ok ? 'Everything passed' : ''; }
    if (!e.what) throw new Refused(e.kind === 'check' ? 'Write what you found.' : 'Write what it was, in a few words.');
    if (COUNTS[e.kind]) { if ('n' in b) e.n = whole(b.n, 2000); if (!e.n) throw new Refused(`Write ${COUNTS[e.kind]}.`); }
    if (e.kind === 'fix') {
      for (const key of ['began', 'fixed'] as const) if (key in b) { if (b[key]) e[key] = past(b[key], 'that', today); else delete e[key]; }
      if (e.fixed) e.began ??= e.fixed;
      if ((e.began && e.began < e.on) || (e.fixed && e.began && e.fixed < e.began)) throw new Refused('Those days are the wrong way round. Check when it was told, started and fixed.');
    }
    if (old) care.log[care.log.indexOf(old)] = e; else care.log.push(e);
    care.log.sort((x, y) => x.on.localeCompare(y.on));
  },
  /** The page that is opened every morning. Nothing is ever typed into it or sent through it. */
  carePage(_lead, _c, care, b) {
    if (b.drop) { delete care.page; return; }
    const typed = text(b.url, 300), full = /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
    let url: URL | undefined;
    try { url = new URL(full); } catch { /* said below */ }
    if (!typed || !url || /\s/.test(typed) || !/^https?:$/.test(url.protocol) || !url.hostname.includes('.') || url.port || url.username) throw new Refused('Please check the web address. It looks like brightrooms.com.');
    const words = text(b.words, 80);
    const same = care.page?.url === url.href;
    care.page = { ...(same && care.page), url: url.href, ...(b.form === true && { form: true }), ...(words && { words }) } as typeof care.page;
    if (b.form !== true) delete care.page!.form; if (!words) delete care.page!.words;
  },
  careSign(_lead, _c, care, b, now) {
    if (!Object.hasOwn(SIGNS, b.key ?? '') || !SIGNS[b.key as SignKey].own) throw new Refused('That sign follows the record by itself.');
    if (!b.is) { delete care.signs[b.key as SignKey]; return; }
    if (!['green', 'amber', 'red'].includes(b.is)) throw new Refused('Choose one of the three.');
    care.signs[b.key as SignKey] = { is: b.is, on: lagosDay(now) };
  },
  /** The numbers and the words of one month's report. */
  careMonth(lead, c, care, b, now) {
    const m = monthOf(c, Number(b.k)), today = lagosDay(now);
    if (!m || !Number.isInteger(b.k) || m.from > today) throw new Refused('That month has not started yet.');
    const old = care.months.find((x) => x.k === m.k), row: CareMonth = { ...(old ?? { k: m.k }) }, set: Body = b.set ?? {};
    for (const key of ['came', 'booked', 'waiting', 'number'] as const) if (key in set) { if (set[key] === '' || set[key] === null) delete row[key]; else row[key] = whole(set[key], 1e7); }
    for (const [key, most] of [['suggest', 600], ['words', 1200]] as const) if (key in set) { const v = text(set[key], most); if (v) row[key] = v; else delete row[key]; }
    if ('sent' in b) { if (b.sent) { if (!m.paid) throw new Refused('They haven’t paid for that month, so it has no report.'); row.sent = past(b.sent, 'that', today); if (!old?.sent) log(lead, 'message', `Sent their ${c.limit.report ? 'report' : 'note'} for the month from ${dateText(m.from)}`, iso(now)); } else delete row.sent; }
    if (old) care.months[care.months.indexOf(old)] = row; else care.months.push(row);
  },
  careLook(lead, _c, care, b, now) {
    const today = lagosDay(now);
    if (typeof b.worth !== 'boolean') throw new Refused('Choose whether it’s still worth it to them.');
    care.looks.push({ on: past(b.on || today, 'the call', today), worth: b.worth, ...(b.score !== '' && b.score !== undefined && { score: whole(b.score, 10) }), ...(text(b.note, 800) && { note: text(b.note, 800) }) });
    log(lead, 'call', `Three-month look back: ${b.worth ? 'still worth it to them' : 'not worth it to them now'}`, iso(now));
  },
  /** The price stays the same until a month that starts at least 30 days after they were told. */
  carePrice(lead, c, care, b, now) {
    const today = lagosDay(now), cur = c.sale.currency ?? 'USD', k = monthNow(c, today);
    if (b.same) { care.priceLook = today; return; }
    if (b.undo) {
      const p = care.prices.at(-1);
      if (!p || monthOf(c, p.k)?.pay) throw new Refused('That price has been billed already.');
      care.prices.pop(); log(lead, 'change', 'Took back the new price for Monthly Care', iso(now)); return;
    }
    if (care.stop) throw new Refused('Their care is ending, so its price can’t change.');
    if (care.prices.some((p) => p.k > k)) throw new Refused('A new price is waiting to begin already. Take that one back first.');
    const amount = Number(b.amount), told = past(b.told, 'the day you told them', today);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e9) throw new Refused('Please check the new price.');
    const m = priceFrom(c, told);
    if (!m) throw new Refused('Add the day their first month starts, on their card.');
    care.prices.push({ k: m.k, amount: cur === 'NGN' ? Math.round(amount) : Math.round(amount * 100) / 100, told }); care.priceLook = today;
    log(lead, 'change', `Monthly Care becomes ${money(amount, cur)} a month from ${dateText(m.from)}. They were told on ${dateText(told)}, at least ${NOTICE_DAYS} days before`, iso(now));
  },
  /** They want to stop. Nothing is billed after the last day, and an invoice for a later month is cancelled. */
  careStop(lead, c, care, b, now) {
    const today = lagosDay(now);
    if (care.stop) throw new Refused('Their care is ending already.');
    const choice = endChoices(c, now).find((x) => x.last === b.last);
    if (!choice) throw new Refused('Choose the last day from the list.');
    if (b.why && !Object.hasOwn(WHY, b.why)) throw new Refused('Choose the reason from the list.');
    const asked = b.asked ? past(b.asked, 'the day they asked', today) : today;
    for (const p of choice.cancels) { p.status = 'cancelled'; if (p.bill) { p.bill.cancelled = iso(now); delete p.bill.paused; log(lead, 'change', `Cancelled invoice ${p.bill.no}, because their care ends before that month`, iso(now)); } }
    if (choice.back.length) care.back = choice.back.map((p) => ({ pay: p.id, amount: p.paid!.amount }));
    care.stop = { asked, last: choice.last, ...(b.why && { why: b.why as WhyKey }), ...(text(b.words, 500) && { words: text(b.words, 500) }), ...(b.them === true && { them: true as const }) };
    log(lead, b.them === true ? 'reply' : 'change', `${b.them === true ? 'They pressed “Stop Monthly Care” on their invoice page. ' : ''}Monthly Care ends on ${dateText(choice.last)}. No invoice goes after that${b.why ? `. Reason: ${WHY[b.why as WhyKey]}` : ''}`, iso(now));
  },
  /** They changed their mind before it ended. */
  careStay(lead, _c, care, _b, now) {
    if (!care.stop || care.ended) throw new Refused('Their care isn’t ending.');
    if (care.back?.some((x) => x.on)) throw new Refused('You’ve sent money back for a later month. Send a new quotation if they want to carry on.');
    if (lagosDay(now) > care.stop.last) throw new Refused('Their care has ended. Send a new quotation if they want to start again.');
    delete care.stop; delete care.back; care.closing = {};
    log(lead, 'change', 'They’re staying on Monthly Care', iso(now));
  },
  /** After a pause, the month they missed starts again on a new day, with a new invoice. */
  careRestart(lead, c, care, b, now) {
    const today = lagosDay(now), k = monthNow(c, today), m = monthOf(c, k);
    if (care.stop) throw new Refused('Their care is ending.');
    if (stateOf(c, today) !== 'paused' || !m) throw new Refused('This is for care that is paused.');
    if (!isDay(b.from) || b.from < today) throw new Refused('Choose a day from today on.');
    for (const p of c.deal.payments) if (p.sale === c.sale.sale && p.part !== undefined && p.part >= m.k && p.status === 'open') { p.status = 'cancelled'; if (p.bill) { p.bill.cancelled = iso(now); delete p.bill.paused; log(lead, 'change', `Cancelled invoice ${p.bill.no}, because that month starts again on ${dateText(b.from)}`, iso(now)); } }
    care.shifts = [...care.shifts.filter((s) => s.k < m.k), { k: m.k, from: b.from }];
    if (c.sale.edits) delete c.sale.edits[m.k];
    log(lead, 'change', `Monthly Care starts again on ${dateText(b.from)}`, iso(now));
  },
  careBack(lead, c, care, b, now) {
    const x = care.back?.find((r) => r.pay === b.pay);
    if (!x) throw new Refused('There’s nothing to send back for that.');
    if (b.undo) { delete x.on; return; }
    x.on = past(b.on, 'the day you sent it', lagosDay(now));
    log(lead, 'change', `You sent back ${money(x.amount, c.sale.currency ?? 'USD')} for a month of care that won’t happen`, iso(now));
  },
  careClose(lead, c, care, b, now) {
    const today = lagosDay(now);
    if (!care.stop) throw new Refused('Choose their last day first.');
    if (b.key) {
      if (!CLOSING.some(([k]) => k === b.key)) throw new Refused('That is not on the list.');
      if (b.key === 'fixes' && b.on && openFixes(c).length) throw new Refused('A fix is still open. Finish it first, or write what you agreed about it.');
      if (b.on) care.closing[b.key as CloseKey] = past(b.on, 'that', today); else delete care.closing[b.key as CloseKey];
      return;
    }
    if (today <= care.stop.last) throw new Refused(`Their care runs until ${dateText(care.stop.last)}.`);
    const left = CLOSING.filter(([k]) => !care.closing[k]);
    if (left.length) throw new Refused(`Still to do: ${left.map(([, w]) => w.charAt(0).toLowerCase() + w.slice(1)).join('; ')}.`);
    if (care.back?.some((x) => !x.on)) throw new Refused('Send their money back first, and record it.');
    care.ended = today;
    log(lead, 'change', 'Monthly Care is closed', iso(now));
  },
};

/** Runs one step on the care of one client. It never sends anything. */
export function careStep(lead: Lead, action: string, b: Body, now = Date.now()): void {
  const c = findCare(lead, b.sale);
  if (!c) throw new Refused('They have no Monthly Care yet. It starts from a quotation they said yes to.');
  if (c.care.ended) throw new Refused('Their care is closed, and its record stays as it is.');
  const care = (c.sale.care = structuredClone(c.care));
  CARE_ACTIONS[action](lead, { ...c, care }, care, b, now);
  refresh(lead, now);
}
