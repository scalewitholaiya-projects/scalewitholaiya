// Module 8: the two pathways side by side. Leads, calls, audits, sales and money, each counted once, under the pathway it belongs to.
import { PATHWAYS, SIDE_NAMES, type Pathway } from '../../content/pathways.ts';
import { isFree } from '../../content/sales.ts';
import { counts } from './deal.ts';
import { pathOf } from './pathway.ts';
import { lagosDay } from './score.ts';
import type { Lead, Money, OneSale } from './types.ts';

export interface Side { /** None: nobody has said which one it is. */ path?: Pathway; name: string; leads: number; hot: number; calls: number; audits: number; free: number; won: number; received: { usd: number; ngn: number };
  /** What repeats each month now, and the new businesses he contacted in these days. */ every?: { usd: number; ngn: number }; met?: number; answered?: number }
const cents = (n: number) => Math.round(n * 100) / 100;
/** The pathway of a payment: its own sale's, so one client can never count twice. */
export const pathOfSale = (lead: Lead, sale: number): Pathway | undefined => pathOf(lead, lead.deal && (lead.deal.sale === sale ? lead.deal : lead.deal.past.find((s) => s.sale === sale)));
/** A free audit is work they said yes to, and never a sale. */
export const isSale = (s: OneSale) => Boolean(s.wonAt) && !isFree(s.service);

/** What came in on the days that are "inside". Money is what arrived, before anything that went back. */
export function sidesOf(leads: Lead[], inside: (day: string) => boolean): Side[] {
  const here = (at?: string) => Boolean(at) && inside(lagosDay(at!)), sales = leads.flatMap((lead) => (lead.deal ? [lead.deal, ...lead.deal.past] : []).map((s) => ({ s, path: pathOf(lead, s) })));
  const paid = leads.flatMap((lead) => (lead.deal?.payments ?? []).filter((p) => counts(p) && here(p.paid!.at)).map((p) => ({ p, path: pathOfSale(lead, p.sale) })));
  return [...(Object.keys(PATHWAYS) as Pathway[]), undefined].map((path): Side => {
    const mine = leads.filter((l) => l.pathway === path), fresh = mine.filter((l) => !l.imported && here(l.createdAt)), sold = sales.filter((x) => x.path === path && here(x.s.wonAt)).map((x) => x.s);
    const sum = (cur: Money) => cents(paid.filter((x) => x.path === path && x.p.currency === cur).reduce((n, x) => n + x.p.paid!.amount, 0));
    return {
      ...(path && { path }), name: path ? SIDE_NAMES[path] : SIDE_NAMES.none, leads: fresh.length, hot: fresh.filter((l) => l.hotAt || l.group === 'hot').length,
      calls: mine.reduce((n, l) => n + l.history.filter((h) => h.kind === 'call' && h.text === 'The Growth Call took place' && here(h.at)).length, 0),
      audits: sold.filter((s) => s.service === 'audit').length, free: sold.filter((s) => isFree(s.service)).length, won: sold.filter(isSale).length, received: { usd: sum('USD'), ngn: sum('NGN') },
    };
  });
}
export const emptySide = (s: Side) => !(s.leads || s.calls || s.won || s.free || s.received.usd || s.received.ngn || s.every?.usd || s.every?.ngn || s.met);
/** Both sides, and whatever isn't sorted yet, as one line. */
export function together(sides: Side[]): Side {
  const add = (f: (s: Side) => number | undefined) => cents(sides.reduce((n, s) => n + (f(s) ?? 0), 0)), sum = (f: (s: Side) => { usd: number; ngn: number } | undefined) => ({ usd: add((s) => f(s)?.usd), ngn: add((s) => f(s)?.ngn) });
  return { name: 'Together', leads: add((s) => s.leads), hot: add((s) => s.hot), calls: add((s) => s.calls), audits: add((s) => s.audits), free: add((s) => s.free), won: add((s) => s.won), received: sum((s) => s.received), every: sum((s) => s.every), met: add((s) => s.met), answered: add((s) => s.answered) };
}
