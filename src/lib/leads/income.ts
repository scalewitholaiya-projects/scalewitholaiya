// Money that came in, month by month, and money that repeats. Module 7.
// Dollars and naira are never added together. Only money that really arrived counts.
import { careAmount, counts } from './deal.ts';
import { caresOf, monthNow, monthOf, stateOf, type CareClient } from './care-plan.ts';
import { PATHWAYS, SIDE_NAMES, type Pathway } from '../../content/pathways.ts';
import { pathOf } from './pathway.ts';
import { pathOfSale } from './sides.ts';
import { lagosDay } from './score.ts';
import type { Lead, Money } from './types.ts';

/** From the plan: $300 that repeats, by the third client on Monthly Care. It is counted in the dollar price list. */
export const AIM = { sum: 300, clients: 3 };
const next = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
export const monthText = (month: string, style: 'long' | 'short' = 'long') => new Intl.DateTimeFormat('en-GB', { month: style, ...(style === 'long' && { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(`${month}-15T12:00:00Z`));

export interface InMonth { month: string; care: number; other: number; back: number }
export interface Repeats { c: CareClient; amount: number; until?: string }
/** One pathway's part of the same money: these months together, less what went back, and what repeats. */
export interface IncomeSide { path?: Pathway; name: string; sum: number; monthly: number }
export interface Income {
  cur: Money;
  /** The two pathways, and whatever has none. They always add up to the totals. */
  sides: IncomeSide[];
  /** The last twelve months, oldest first. This month is the last one, and it isn't over. */
  months: InMonth[];
  /** What repeats now, client by client. "until": it ends on that day. "paused": not paid, so it isn't counted. */
  repeats: Repeats[]; monthly: number; ending: number; paused: Repeats[];
  waiting: { count: number; sum: number; late: number; lateSum: number };
}
const cents = (n: number) => Math.round(n * 100) / 100;

/** All of it, or only what belongs to one side. "none": what waits for him to choose a side. */
export function incomeOf(leads: Lead[], cur: Money, now = Date.now(), many = 12, side?: Pathway | 'none'): Income {
  const mine = (path?: Pathway) => !side || (path ?? 'none') === side;
  const today = lagosDay(now), this_ = today.slice(0, 7), months: InMonth[] = Array.from({ length: many }, (_, i) => ({ month: next(this_, i - many + 1), care: 0, other: 0, back: 0 }));
  const at = (day: string) => months.find((m) => m.month === day.slice(0, 7)), waiting = { count: 0, sum: 0, late: 0, lateSum: 0 };
  const got = new Map<Pathway | undefined, number>(), put = (path: Pathway | undefined, n: number) => got.set(path, (got.get(path) ?? 0) + n);
  const repeats: Repeats[] = [], paused: Repeats[] = [];
  for (const lead of leads) {
    const cares = caresOf(lead), sales = new Set(cares.map((c) => c.sale.sale));
    for (const p of lead.deal?.payments ?? []) {
      if (p.currency !== cur || !mine(pathOfSale(lead, p.sale))) continue;
      if (counts(p)) { const m = at(lagosDay(p.paid!.at)); if (m) m[sales.has(p.sale) || p.service === 'care' ? 'care' : 'other'] += p.paid!.amount; if (m) put(pathOfSale(lead, p.sale), p.paid!.amount); }
      else if (p.status === 'open' && !p.bill?.paused) { waiting.count++; waiting.sum += p.amount; if (p.due && p.due < today) { waiting.late++; waiting.lateSum += p.amount; } }
    }
    for (const c of cares) {
      if ((c.sale.currency ?? 'USD') !== cur || !mine(pathOf(lead, c.sale))) continue;
      for (const b of c.care.back ?? []) if (b.on) { const m = at(b.on); if (m) { m.back += b.amount; put(pathOf(lead, c.sale), -b.amount); } }
      const state = stateOf(c, today), amount = careAmount(c.sale, Math.max(0, monthNow(c, today))) ?? 0;
      if (['on', 'starts'].includes(state)) repeats.push({ c, amount }); else if (state === 'ending') repeats.push({ c, amount, until: c.care.stop!.last }); else if (state === 'paused') paused.push({ c, amount });
    }
  }
  for (const m of months) { m.care = cents(m.care); m.other = cents(m.other); m.back = cents(m.back); }
  const sum = (list: Repeats[]) => cents(list.reduce((n, r) => n + r.amount, 0)), stay = repeats.filter((r) => !r.until);
  const sides = [...(Object.keys(PATHWAYS) as Pathway[]), undefined].map((path): IncomeSide => ({ ...(path && { path }), name: path ? SIDE_NAMES[path] : SIDE_NAMES.none, sum: cents(got.get(path) ?? 0), monthly: sum(stay.filter((r) => pathOf(r.c.lead, r.c.sale) === path)) }));
  return { cur, sides, months, repeats: repeats.sort((a, b) => Number(Boolean(a.until)) - Number(Boolean(b.until)) || b.amount - a.amount), monthly: sum(stay), ending: sum(repeats.filter((r) => r.until)), paused, waiting: { ...waiting, sum: cents(waiting.sum), lateSum: cents(waiting.lateSum) } };
}
/** How far the aim is, in the prices of the list, whatever currency each client pays in. */
export function aimOf(leads: Lead[], now = Date.now()): { sum: number; clients: number } {
  const today = lagosDay(now), list = leads.flatMap(caresOf).filter((c) => ['on', 'starts'].includes(stateOf(c, today)));
  return { sum: cents(list.reduce((n, c) => n + (c.sale.price ?? 0), 0)), clients: list.length };
}
/** The next day a care invoice is due, for the list of what repeats. */
export const nextBill = (c: CareClient, today: string) => monthOf(c, Math.max(-1, monthNow(c, today)) + 1)?.from;
