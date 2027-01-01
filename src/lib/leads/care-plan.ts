// Monthly Care, Module 7: whose care is running, what is due, what has been used and how each client is doing.
// Nothing here changes a card, and there are no secrets or internet, so the practice page and the morning email work it out the same way.
import { CLOSING, LIMITS, NOTICE_DAYS, SIGNS, SIGN_DAYS, careMessages, type CareKind, type CareLimit, type CareWords, type Colour, type SignKey } from '../../content/care.ts';
import { CARE, type Block, type CareKey } from '../../content/papers.ts';
import { OLD_CARE_NAMES, careName } from '../../content/names.ts';
import { isBuild } from '../../content/sales.ts';
import { careAmount, counts, dateText, money, wentOut } from './deal.ts';
import { careFrom, plusMonths } from './invoice.ts';
import { DAY, lagosDay } from './score.ts';
import type { Care, CareEntry, CareMonth, CarePage, Deal, Lead, Money, OneSale, Payment } from './types.ts';
import { count, nameOf, workingDays } from './work-plan.ts';

const add = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const apart = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
export const EMPTY = (): Care => ({ log: [], months: [], signs: {}, looks: [], prices: [], shifts: [], closing: {} });

export interface CareClient { lead: Lead; deal: Deal; sale: OneSale & { sale: number }; care: Care; plan: CareKey; limit: CareLimit; name: string; build?: OneSale & { sale: number } }
/** Every sale of Monthly Care that someone said yes to. */
export function caresOf(lead: Lead): CareClient[] {
  const deal = lead.deal;
  if (!deal) return [];
  return [deal, ...deal.past].filter((s) => s.service === 'care' && !s.lost && (s.agreedAt || s.signedAt || s.paperAt)).map((sale) => {
    const plan = (Object.hasOwn(LIMITS, sale.plan?.care ?? '') ? sale.plan!.care : 'essential') as CareKey;
    return { lead, deal, sale, care: { ...EMPTY(), ...sale.care }, plan, limit: LIMITS[plan], name: wentOut(sale) && !sale.called ? OLD_CARE_NAMES[plan] : careName(plan, sale.path), build: deal.past.filter((s) => isBuild(s.service) && s.signedAt).at(-1) };
  });
}
export const findCare = (lead: Lead, sale?: number) => caresOf(lead).find((c) => sale === undefined || c.sale.sale === sale);

// ---------- months ----------

export interface Month { k: number; from: string; to: string; pay?: Payment; paid: boolean }
export const monthName = (m: Pick<Month, 'from' | 'to'>) => (m.from.endsWith('-01') ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m.from}T12:00:00Z`)) : `${dateText(m.from).replace(m.from.slice(0, 4) === m.to.slice(0, 4) ? / \d{4}$/ : /$^/, '')} to ${dateText(m.to)}`);
export function monthOf(c: CareClient, k: number): Month | undefined {
  const from = careFrom(c.sale, k), next = careFrom(c.sale, k + 1);
  if (!from || !next || k < 0) return undefined;
  const pay = c.deal.payments.filter((p) => p.sale === c.sale.sale && p.part === k && p.status !== 'cancelled').at(-1);
  // After a pause the next month starts later, so this one still ends a month after it began.
  const end = plusMonths(from, 1) < next ? plusMonths(from, 1) : next;
  return { k, from, to: add(end, -1), ...(pay && { pay }), paid: Boolean(pay && counts(pay)) };
}
/** Which month today is in. -1 before the first one starts. */
export function monthNow(c: CareClient, today: string): number {
  if (!c.sale.startOn) return -1;
  let k = -1;
  while (k < 600 && (careFrom(c.sale, k + 1) ?? '9') <= today) k++;
  return k;
}
/** Every month they have paid for, oldest first. */
export const paidMonths = (c: CareClient): Month[] => c.deal.payments.filter((p) => p.sale === c.sale.sale && p.part !== undefined && counts(p)).map((p) => monthOf(c, p.part!)).filter((m): m is Month => Boolean(m)).sort((a, b) => a.k - b.k);

export const STATES = { waiting: 'Not started', starts: 'Starts soon', on: 'Under care', paused: 'Paused', ending: 'Ending', closing: 'To close', ended: 'Ended' } as const;
export type CareState = keyof typeof STATES;
/** Work stops the day after a month begins without its payment, and starts again when the money comes. */
export function stateOf(c: CareClient, today: string): CareState {
  if (c.care.ended) return 'ended';
  if (c.care.stop && today > c.care.stop.last) return 'closing';
  const k = monthNow(c, today);
  if (k < 0) return c.care.stop ? 'ending' : monthOf(c, 0)?.paid ? 'starts' : 'waiting';
  const m = monthOf(c, k)!;
  if (!m.paid && today > m.from) return 'paused';
  // Between a pause and the day it starts again, nothing runs.
  if (today > m.to && !c.care.stop) return 'starts';
  return c.care.stop ? 'ending' : 'on';
}

// ---------- what was done ----------

const inside = (m: Pick<Month, 'from' | 'to'>) => (e: { on: string }) => e.on >= m.from && e.on <= m.to;
export const openFixes = (c: CareClient) => c.care.log.filter((e) => e.kind === 'fix' && !e.fixed);
export interface Used { kind: CareKind; name: string; used: number; most: number; unit?: string }
/** What a month has used of what they pay for. */
export function usedIn(c: CareClient, m: Pick<Month, 'from' | 'to'>): Used[] {
  const list = c.care.log.filter(inside(m)), of = (k: CareKind) => list.filter((e) => e.kind === k), sum = (k: CareKind) => of(k).reduce((n, e) => n + (e.n ?? 0), 0), l = c.limit;
  return [
    { kind: 'answers' as const, name: 'Answers changed', used: sum('answers'), most: l.answers }, { kind: 'help' as const, name: 'Help by message', used: sum('help'), most: l.help, unit: 'minutes' },
    { kind: 'improve' as const, name: 'Improvements', used: of('improve').length, most: l.improve }, { kind: 'tidy' as const, name: 'Enquiries counted', used: of('tidy').length, most: l.tidy }, { kind: 'call' as const, name: 'Calls', used: of('call').length, most: l.call },
  ].filter((u) => u.most || u.used);
}
const lastCheck = (c: CareClient, upTo = '9') => c.care.log.filter((e) => e.kind === 'check' && e.on <= upTo).sort((a, b) => a.on.localeCompare(b.on));
/** The day the next check is due. The Monthly Check-Up has one a month, in its first week. */
export function checkDue(c: CareClient, today: string): string | undefined {
  const m = monthOf(c, monthNow(c, today));
  if (!m) return undefined;
  const last = lastCheck(c, today).at(-1)?.on;
  if (c.limit.every === 'month') return last && last >= m.from ? monthOf(c, m.k + 1)!.from : add(m.from, 6);
  return !last ? add(careFrom(c.sale, 0)!, 6) : add(last, 7);
}
/** The last finished month with no report or note sent yet. Only a month they paid for has one. */
export function reportDue(c: CareClient, today: string): Month | undefined {
  const m = paidMonths(c).filter((x) => x.to < today && (!c.care.stop || x.from <= c.care.stop.last)).at(-1);
  return m && !c.care.months.find((x) => x.k === m.k)?.sent && apart(m.to, today) <= 45 ? m : undefined;
}
/** Three months after the start, and three months after each one. */
export const lookDue = (c: CareClient): string | undefined => { const last = c.care.looks.at(-1)?.on ?? careFrom(c.sale, 0); return last && plusMonths(last, 3); };
export const priceDue = (c: CareClient): string | undefined => { const p = c.care.prices.at(-1), last = [careFrom(c.sale, 0), c.care.priceLook, p && careFrom(c.sale, p.k)].filter(Boolean).sort().at(-1); return last && plusMonths(last, 6); };

// ---------- how they are doing ----------

export interface Sign { key: SignKey; ask: string; is?: Colour; says: string; old?: boolean }
export function signsOf(c: CareClient, today: string): Sign[] {
  const checks = lastCheck(c, today), bad = checks.slice(-2).filter((e) => e.ok === false).length;
  const works: Colour | undefined = checks.length > 1 && bad === 2 ? 'red' : checks.at(-1)?.ok === false || openFixes(c).length ? 'amber' : checks.length ? 'green' : undefined;
  const late = paidMonths(c).slice(-3).some((m) => lagosDay(Date.parse(m.pay!.paid!.at)) > m.from), pays: Colour | undefined = stateOf(c, today) === 'paused' ? 'red' : late ? 'amber' : paidMonths(c).length ? 'green' : undefined;
  return (Object.keys(SIGNS) as SignKey[]).map((key) => {
    const s = SIGNS[key], mine = c.care.signs[key], is = key === 'works' ? works : key === 'pays' ? pays : mine?.is;
    return { key, ask: s.ask, ...(is && { is }), says: is ? s[is] : s.own ? 'Not looked at yet' : key === 'works' ? 'No check yet' : 'No payment yet', ...(s.own && mine && apart(mine.on, today) > SIGN_DAYS && { old: true }) };
  });
}
/** One red or two ambers means a call the same week. */
export function healthOf(c: CareClient, today: string): { is?: Colour; why: string } {
  const s = signsOf(c, today), red = s.filter((x) => x.is === 'red'), amber = s.filter((x) => x.is === 'amber');
  if (red.length) return { is: 'red', why: red[0].says };
  if (amber.length > 1) return { is: 'red', why: `${amber[0].says}, and ${amber[1].says.charAt(0).toLowerCase()}${amber[1].says.slice(1)}` };
  return amber.length ? { is: 'amber', why: amber[0].says } : s.some((x) => x.is) ? { is: 'green', why: 'Nothing worries you' } : { why: 'Not looked at yet' };
}
export const HEALTH: Record<Colour, string> = { green: 'Well', amber: 'Watch', red: 'Call them this week' };

// ---------- their page, every morning ----------

/** What the page must have. A form that is there may still not send, so the weekly check sends a test enquiry through it. */
export function pageProblem(html: string, page: Pick<CarePage, 'form' | 'words'>): string | undefined {
  if (page.form && !/<form[\s>]/i.test(html)) return 'It opens, and its enquiry form is gone';
  const plain = (t: string) => t.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&(rsquo|#x27|#39|apos);/g, '’').replace(/'/g, '’').replace(/&nbsp;|\s+/g, ' ').toLowerCase();
  if (page.words && !plain(html).includes(plain(page.words).trim())) return `It opens, and the words “${page.words}” are gone`;
  return undefined;
}

// ---------- what waits for Ismail ----------

export type CareTab = 'month' | 'health' | 'report' | 'plan';
export interface CareLook { tab: CareTab; text: string; now?: boolean }
export function careLooks(c: CareClient, now = Date.now()): CareLook[] {
  const today = lagosDay(now), state = stateOf(c, today), out: CareLook[] = [], say = (tab: CareTab, text: string, urgent = false) => out.push({ tab, text, ...(urgent && { now: true }) });
  if (state === 'ended') return out;
  if (!c.sale.startOn) say('plan', 'Add the day their first month starts, on their card', true);
  const k = monthNow(c, today), m = monthOf(c, k);
  for (const b of c.care.back ?? []) if (!b.on) say('plan', `Send back ${money(b.amount, c.sale.currency ?? 'USD')} for a month that won’t happen, then record it`, true);
  if (state === 'closing') {
    const left = CLOSING.length - Object.keys(c.care.closing).length;
    say('plan', `Their care ended on ${dateText(c.care.stop!.last)}. ${left ? `${count(left, 'thing')} left on the closing list` : 'Press “Close their care”'}`, true);
  }
  if (state === 'paused' && m) say('plan', `${money(m.pay?.amount ?? careAmount(c.sale, m.k) ?? 0, c.sale.currency ?? 'USD')} for the month from ${dateText(m.from)} hasn’t arrived. Pause the work, and write to them`, true);
  if (state === 'on' && m && !m.paid) say('plan', 'A new month starts today, and its payment hasn’t arrived. If it doesn’t come today, pause the work tomorrow');
  const page = c.care.page;
  if (page?.down && state !== 'closing') say('month', `Their page has had a problem since ${dateText(lagosDay(Date.parse(page.down.since)))}. ${page.down.why}`, true);
  if (['on', 'ending'].includes(state) && k >= 0) {
    if (!page) say('month', 'Add the address of their page, and it’s opened every morning');
    for (const f of openFixes(c)) { const n = workingDays(f.on, today); if (!f.began) say('month', `A fix to start: ${f.what}. ${n >= c.limit.fixDays ? `You promised to start within ${count(c.limit.fixDays, 'working day')}` : `They told you ${n ? `${count(n, 'working day')} ago` : 'today'}`}`, n >= c.limit.fixDays); else say('month', `A fix to finish: ${f.what}`); }
    const due = checkDue(c, today);
    if (due && due <= today) say('month', due === today ? `The ${c.limit.every === 'week' ? 'weekly' : 'monthly'} check is due today` : `The ${c.limit.every === 'week' ? 'weekly' : 'monthly'} check was due on ${dateText(due)}`, true);
    for (const u of usedIn(c, m!)) if (u.used > u.most) say('month', `${u.name}: ${u.used} of ${u.most}${u.unit ? ` ${u.unit}` : ''}. More than this needs a price they’ve said yes to`);
    const health = healthOf(c, today);
    if (health.is === 'red') say('health', `Call them this week. ${health.why}`, true);
    const signs = signsOf(c, today).filter((s) => SIGNS[s.key].own && (!s.is || s.old)).length;
    if (signs) say('health', `${count(signs, 'question')} to answer about how they’re doing`);
    const look = lookDue(c), price = priceDue(c);
    if (!c.care.stop && look && look <= today) say('health', 'The three-month look back is due: 15 minutes with them', apart(look, today) >= 7);
    if (!c.care.stop && price && price <= today) say('plan', 'Look at their price once: is it still fair for the work you do?');
  }
  const report = reportDue(c, today);
  if (report) say('report', `Send their ${c.limit.report ? 'report' : 'note'} for ${monthName(report)}`, true);
  return out;
}
/** For the morning email. */
export const careNews = (leads: Lead[], now = Date.now()): { id: string; name: string; text: string }[] => leads.flatMap((lead) => caresOf(lead).flatMap((c) => careLooks(c, now).filter((l) => l.now).map((l) => ({ id: lead.id, name: nameOf(lead), text: l.text }))));
// ---------- ending, and changing the price ----------

export interface EndChoice { last: string; name: string; note: string; cancels: Payment[]; back: Payment[] }
/** The last days that make sense, with what each one does to their invoices. A month that has started isn't normally refunded. */
export function endChoices(c: CareClient, now = Date.now()): EndChoice[] {
  const today = lagosDay(now), k = monthNow(c, today), at = (n: number) => monthOf(c, n);
  if (!c.sale.startOn) return [];
  const after = (last: string) => c.deal.payments.filter((p) => p.sale === c.sale.sale && p.part !== undefined && (careFrom(c.sale, p.part) ?? '') > last);
  const make = (last: string, name: string, note: string): EndChoice => ({ last, name, note, cancels: after(last).filter((p) => p.status === 'open'), back: after(last).filter(counts) });
  const list: EndChoice[] = [];
  if (k < 0) return [make(add(careFrom(c.sale, 0)!, -1), 'Before it starts', 'Nothing has started, so they owe nothing.')];
  const now_ = at(k)!, before = at(k - 1);
  if (now_.paid) list.push(now_.to < today ? make(now_.to, `At the end of the last month they paid for, ${dateText(now_.to)}`, 'The new month hasn’t started, so they owe nothing for it.') : make(now_.to, `At the end of this month, ${dateText(now_.to)}`, 'They’ve paid for this month, so they get all of it.'));
  else list.push(make(before?.to ?? add(now_.from, -1), before ? `At the end of the last month they paid for, ${dateText(before.to)}` : 'Before the first month', 'This month isn’t paid, so its invoice is cancelled and they owe nothing.'), make(now_.to, `At the end of this month, ${dateText(now_.to)}`, 'They still pay for this month, and you finish it.'));
  const next = at(k + 1);
  if (next?.paid) list.push(make(next.to, `At the end of next month, ${dateText(next.to)}`, 'They’ve paid for next month already, and want to use it.'));
  return list;
}
export interface ClientEnd { last: string; name: string; words: string }
/** What a client can choose on their own invoice page. The same days as above, in words for them, and never a month they'd still have to pay for. */
export function clientEnds(c: CareClient, now = Date.now()): ClientEnd[] {
  const today = lagosDay(now), k = monthNow(c, today), begun = k >= 0, unpaid = begun && !monthOf(c, k)?.paid;
  return endChoices(c, now).slice(0, unpaid || !begun ? 1 : 2).map((x) => {
    const back = x.back.reduce((n, p) => n + p.paid!.amount, 0), cur = c.sale.currency ?? 'USD';
    return { last: x.last, name: !begun ? 'Before it starts' : x.last < today ? 'Now' : `On ${dateText(x.last)}`, words: [!begun ? 'Your first month hasn’t begun, so you owe nothing.' : unpaid ? 'This month isn’t paid, so you owe nothing for it.' : x.last < today ? 'Your new month hasn’t begun, so you owe nothing.' : 'That’s the last day you’ve paid for, and the care carries on until then.', ...(back ? [`We send back the ${money(back, cur)} you’ve paid for later.`] : [])].join(' ') };
  });
}
/** What an invoice for a month of care says about the month after it, and about stopping. */
export interface CareNote { plan: string; ends: ClientEnd[]; next?: { from: string; price: string }; stop?: { last: string; back?: string } }
export function careNote(lead: Lead, p: Payment, now = Date.now()): CareNote | undefined {
  const c = p.part !== undefined ? caresOf(lead).find((x) => x.sale.sale === p.sale) : undefined;
  if (!c || c.care.ended) return undefined;
  const { stop, back } = c.care, cur = c.sale.currency ?? 'USD';
  if (stop) return { plan: c.name, ends: [], stop: { last: stop.last, ...(back?.some((x) => !x.on) && { back: money(back.reduce((n, x) => n + (x.on ? 0 : x.amount), 0), cur) }) } };
  if (p.status === 'cancelled') return undefined;
  const from = careFrom(c.sale, p.part! + 1), price = careAmount(c.sale, p.part! + 1);
  return { plan: c.name, ends: clientEnds(c, now), ...(from && from > lagosDay(now) && price !== undefined && { next: { from, price: money(price, cur) } }) };
}
/** The first month a new price can begin: not billed yet, and at least 30 days after they were told. */
export function priceFrom(c: CareClient, told: string): Month | undefined {
  for (let k = Math.max(0, monthNow(c, told)); k < 600; k++) { const m = monthOf(c, k); if (!m) return undefined; if (!m.pay && apart(told, m.from) >= NOTICE_DAYS) return m; }
  return undefined;
}

// ---------- words to send ----------

/** "about": the month a report or note is for. Without one, the month that is due. */
export function wordsFor(c: CareClient, now = Date.now(), about?: Month): CareWords {
  const today = lagosDay(now), cur: Money = c.sale.currency ?? 'USD', k = monthNow(c, today), m = monthOf(c, k), report = about ?? reportDue(c, today) ?? m, own = c.care.months.find((x) => x.k === report?.k), done = report ? c.care.log.filter(inside(report)) : [];
  const price = careAmount(c.sale, Math.max(0, k)), rise = c.care.prices.filter((p) => p.k > k).at(-1);
  return {
    first: c.lead.name.split(/\s+/)[0], plan: c.name, ...(c.sale.startOn && { start: dateText(c.sale.startOn) }), fixDays: c.limit.fixDays, every: c.limit.every, ...(m && { from: dateText(m.from), to: dateText(m.to) }), ...(c.care.stop && { last: dateText(c.care.stop.last) }),
    ...(report && { month: monthName(report) }), ...(price !== undefined && { price: money(price, cur) }), ...(rise && { newPrice: money(rise.amount, cur), newFrom: dateText(careFrom(c.sale, rise.k)!) }),
    checks: done.filter((e) => e.kind === 'check').length, fixes: done.filter((e) => e.kind === 'fix' && e.fixed).map((e) => e.what), answers: done.filter((e) => e.kind === 'answers').reduce((n, e) => n + (e.n ?? 0), 0),
    ...(own?.came !== undefined && { came: own.came }), ...(own?.waiting !== undefined && { waiting: own.waiting }), ...(own?.suggest && { suggest: own.suggest }), ...(own?.words && { words: own.words }), open: openFixes(c).length, report: c.limit.report,
  };
}
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
export const messagesOf = (c: CareClient, now = Date.now(), about?: Month) => careMessages(wordsFor(c, now, about));

/** The monthly report, in the same pieces as every other paper, so it looks like one. Nothing in it is guessed: an empty box says so. */
export function reportBlocks(c: CareClient, m: Month): Block[] {
  const own: Partial<CareMonth> = c.care.months.find((x) => x.k === m.k) ?? {}, was: Partial<CareMonth> = c.care.months.find((x) => x.k === m.k - 1) ?? {}, list = c.care.log.filter(inside(m)).sort((a, b) => a.on.localeCompare(b.on)), number = c.build?.work?.number;
  const h = (text: string): Block => ({ t: 'h2', text }), p = (text: string): Block => ({ t: 'p', text }), day = (d: string) => dateText(d).replace(/ \d{4}$/, ''), n = (v?: number) => (v === undefined ? 'Not counted' : v.toLocaleString('en-US'));
  const rows = (kind: CareKind) => list.filter((e) => e.kind === kind), said = (e: CareEntry) => `${e.what.replace(/\.$/, '')}${e.kind === 'fix' ? (e.fixed ? `. Fixed on ${day(e.fixed)}` : '. Still being fixed') : ''}`, checks = rows('check'), passed = checks.filter((e) => e.ok !== false).length;
  // A fix that began in an earlier month and is still open belongs in this one too.
  const broke = [...c.care.log.filter((e) => e.kind === 'fix' && e.on < m.from && (!e.fixed || e.fixed >= m.from)), ...rows('fix')];
  const better = [...rows('improve'), ...rows('answers')].map((e) => (e.kind === 'answers' ? `${count(e.n ?? 0, 'answer')} changed: ${lowerFirst(e.what)}` : e.what));
  return [
    h('Your number'),
    ...(own.number !== undefined || number?.before !== undefined ? [{ t: 'table', cols: [6.6, 3.4, 3.4, 3.4], head: true, rows: [['What we count', 'Before we began', 'Last month', 'This month'], [number?.what ?? 'Your number', n(number?.before), n(was.number), n(own.number)]] } as Block] : [p('We haven’t agreed a number to follow yet. Let’s choose one on our next call.')]),
    h('What came in'), { t: 'table', cols: [6.6, 5.1, 5.1], head: true, rows: [['', 'Last month', 'This month'], ['New enquiries', n(was.came), n(own.came)], ['Bookings', n(was.booked), n(own.booked)], ['Enquiries that still wait for a person', n(was.waiting), n(own.waiting)]] }, ...rows('tidy').map((e) => p(`${said(e)}.`)),
    h('What broke, and what I did'), p(checks.length ? `I checked your system ${checks.length === 1 ? 'once' : `${checks.length} times`} this month. ${passed === checks.length ? 'Every check passed.' : `${passed} of ${checks.length} passed, and what I found is below.`}` : 'I didn’t check your system this month.'), ...(broke.length ? [{ t: 'ul', items: broke.map(said) } as Block] : [p('Nothing broke.')]),
    h('What improved'), ...(better.length ? [{ t: 'ul', items: better } as Block] : [p('Nothing new was added this month.')]),
    h('What you’ve used'), { t: 'table', cols: [8.4, 4.2, 4.2], head: true, rows: [['Included in your plan', 'Used', 'Your limit'], ...usedIn(c, m).map((u) => [u.name, `${u.used}${u.unit ? ` ${u.unit}` : ''}`, `${u.most}${u.unit ? ` ${u.unit}` : ''}`])] },
    h('What I suggest next'), p(own.suggest || 'Nothing new. Your system is doing its job.'),
    ...(own.words ? [h('In my own words'), p(own.words), p('Ismail')] : []),
  ];
}
/** What still has to be written before a report or a note can go. */
export function reportMissing(c: CareClient, m: Month): string[] {
  const own = c.care.months.find((x) => x.k === m.k);
  return [...(own?.came === undefined ? ['how many enquiries came in'] : []), ...(own?.waiting === undefined ? ['how many still wait'] : []), ...(c.limit.report && !own?.words ? ['two sentences of your own'] : [])];
}
/** What care brings in each month now, in each currency. Only clients whose care is running count. */
export const carePerMonth = (list: CareClient[], today: string) => (['USD', 'NGN'] as Money[]).map((cur) => ({ cur, sum: list.filter((c) => (c.sale.currency ?? 'USD') === cur && ['on', 'starts'].includes(stateOf(c, today))).reduce((n, c) => n + (careAmount(c.sale, Math.max(0, monthNow(c, today))) ?? 0), 0) })).filter((x) => x.sum);
