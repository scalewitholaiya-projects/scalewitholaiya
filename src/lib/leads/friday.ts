// Module 8: the Friday numbers, at the top of Ismail's own morning email. It only ever goes to the address in his settings.
import { POTS } from '../../content/ways.ts';
import { numbersOf, potsOf, type Records, type Sum } from './business.ts';
import { SITE } from './config.ts';
import { prospectSums } from './prospects.ts';
import { BOTH, SHORT_NAMES } from '../../content/pathways.ts';
import { emptySide, isSale, sidesOf, type Side } from './sides.ts';
import { add, nextMonth, weekdayOf } from './days.ts';
import { counts, money } from './deal.ts';
import { lagosDay } from './score.ts';
import type { Lead, Money } from './types.ts';

const cents = (n: number) => Math.round(n * 100) / 100;
const one = (n: number, cur: Money) => (n < 0 ? `minus ${money(-n, cur)}` : money(n, cur));
const both = (s: Sum) => [s.usd && one(s.usd, 'USD'), s.ngn && one(s.ngn, 'NGN')].filter(Boolean).join(' and ') || '$0';
const count = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const nameOfMonth = (m: string) => new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(`${m}-15T12:00:00Z`));
const longDay = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));

export const isFriday = (now = Date.now()) => weekdayOf(lagosDay(now)) === 5;

/** What the last seven days brought, today not counted, because it has only begun. */
export function lastSeven(leads: Lead[], now = Date.now()): { leads: number; hot: number; calls: number; won: number; received: Sum; sides: Side[] } {
  const today = lagosDay(now), from = add(today, -7), inside = (at?: string) => { if (!at) return false; const d = lagosDay(at); return d >= from && d < today; };
  const fresh = leads.filter((l) => !l.imported && inside(l.createdAt)), payments = leads.flatMap((l) => l.deal?.payments ?? []).filter((p) => counts(p) && inside(p.paid!.at)), sum = (cur: Money) => cents(payments.filter((p) => p.currency === cur).reduce((n, p) => n + p.paid!.amount, 0));
  return {
    leads: fresh.length, hot: fresh.filter((l) => l.hotAt || l.group === 'hot').length, calls: leads.reduce((n, l) => n + l.history.filter((h) => h.kind === 'call' && h.text === 'The Growth Call took place' && inside(h.at)).length, 0),
    won: leads.flatMap((l) => (l.deal ? [l.deal, ...l.deal.past] : [])).filter((s) => isSale(s) && inside(s.wonAt)).length, received: { usd: sum('USD'), ngn: sum('NGN') }, sides: sidesOf(leads, (d) => d >= from && d < today),
  };
}

/** One line for each pathway, so the two never hide each other. */
export const sideLines = (sides: Side[]) => sides.filter((s) => s.path || !emptySide(s)).map((s) => `${s.name}: ${[count(s.leads, 'lead'), count(s.calls, 'call'), count(s.audits, 'paid audit'), ...(s.free ? [count(s.free, 'free audit')] : []), count(s.won, 'sale')].join(', ')}, ${both(s.received)}${s.every?.usd || s.every?.ngn ? `, and ${both(s.every)} every month` : ''}`);

export interface Friday { subject: string; lines: string[] }
export function fridayNote(leads: Lead[], r: Records, now = Date.now(), rate?: number): Friday {
  const today = lagosDay(now), first = Number(today.slice(8)) <= 7, here = today.slice(0, 7), month = first ? nextMonth(here, -1) : here, n = numbersOf(leads, r, { month, now, rate }), week = lastSeven(leads, now), top = n.places.find((p) => p.place && p.leads), met = prospectSums(r.prospects, add(today, -7), today);
  const lines = [
    '**The last seven days**', `Received: ${both(week.received)}`, `New leads: ${week.leads}${week.leads ? `, and ${week.hot} hot` : ''}`, `Calls and sales: ${count(week.calls, 'call')} and ${count(week.won, 'sale')}`, ...sideLines(week.sides),
    ...(r.prospects.list.length || met.met || met.answered ? [`New businesses: you contacted ${met.met}, and ${met.answered} answered`, ...BOTH.map((p) => { const x = prospectSums(r.prospects, add(today, -7), today, p); return `${SHORT_NAMES[p]}: ${x.met} contacted, ${x.answered} answered`; })] : []), '',
    `**${nameOfMonth(month)}${first ? ', the whole month' : ' so far'}**`, `Received: ${both(n.received)}`, `Kept, after costs: ${both(n.kept)}`, `Comes in every month: ${both(n.repeats)}`, `New leads: ${n.leads.count}${top ? `, and most came from ${top.name}` : ''}`, `Calls and sales: ${count(n.calls, 'call')} and ${count(n.won, 'sale')}`, ...sideLines(n.sides),
    `Client work booked: ${Math.round(n.room.booked)} of ${n.room.of} hours. First free start: ${longDay(n.room.free)}`, '',
  ];
  if (first) {
    const pots = potsOf(n.earned, r.ways.shares), any = n.earned.usd > 0 || n.earned.ngn > 0;
    lines.push('**Your money hour, once a month**', any ? `You earned ${both(n.earned)} in ${nameOfMonth(month)}. That leaves out money for work you haven’t finished. Split it like this:` : `Nothing to split from ${nameOfMonth(month)}. ${n.unearned.usd || n.unearned.ngn ? `${both(n.unearned)} is for work you haven’t finished, so don’t spend it yet.` : 'Nobody’s finished work was paid for.'}`);
    if (any) lines.push(...pots.map((p) => `${POTS[p.key].name}, ${p.share}%: ${both(p.sum)}`));
    lines.push('');
  }
  const needs = n.needs.filter((x) => !x.go.endsWith('tab=friday')); // The review has its own line below.
  lines.push('**What needs you**', ...(needs.length ? needs.map((x, i) => `${i + 1}. ${x.text}`) : ['Nothing in your numbers this week.']), '', `**Your review, 9 to 11:** [open the Friday list](${SITE}/admin-olaiya/ways?tab=friday). If you have only 20 minutes, do the money, the clients and the copy.`, '');
  return { subject: `Your Friday numbers, ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${today}T12:00:00Z`))}`, lines };
}
