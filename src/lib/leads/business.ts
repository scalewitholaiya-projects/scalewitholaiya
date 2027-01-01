// Module 8: hours, costs, views and links, and every number on the numbers page. No secrets and no internet here,
// so the practice pages work it all out the same way. Dollars and naira are kept apart. Only a line marked "about" puts them together.
import { randomUUID } from './id.ts';
import { AIMS, BUILDS_AT_ONCE, BY_HAND, CARE_GUESS, CLIENT_WEEK, COSTS, EVERY, FOUR_WEEKS, GUESS, NEARLY, PLACES, REAL_AFTER, WATCHED, WORK, isPlace, type CostKind, type Every, type Place, type WorkKey } from '../../content/business.ts';
import type { WhyKey } from '../../content/care.ts';
import { POTS, type Pot } from '../../content/ways.ts';
import { STAGES_OF, type Build } from '../../content/papers.ts';
import { isBuild, nameFor } from '../../content/sales.ts';
import { caresOf, stateOf } from './care-plan.ts';
import { add, mondayOf, nextMonth, weekdayOf } from './days.ts';
import { Refused, counts, isDay, monthOf as salesIn, money, priceOf, saleName } from './deal.ts';
import { incomeOf } from './income.ts';
import { BOTH, ON_SIDE, SIDE_NAMES, isPathway, type Pathway } from '../../content/pathways.ts';
import { wordsFor } from './check.ts';
import { pathOf } from './pathway.ts';
import { isSale, sidesOf, type Side } from './sides.ts';
import { HEADLINES, check, type Headline } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import { DAY, lagosDay } from './score.ts';
import { TOOL_NAMES, type Lead, type Money, type OneSale, type Payment, type Tool } from './types.ts';
import { CONTENT_ACTIONS, contentOf, toTakeDown, type Content } from './content-plan.ts';
import { PROSPECT_ACTIONS, dueProspects, prospectSums, prospectsOf, unsortedProspects, type Prospects } from './prospects.ts';
import { WAY_ACTIONS, reviewWeek, waysOf, type Ways } from './ways.ts';
import { nameOf, planOfWork, projectsOf } from './work-plan.ts';

export { mondayOf, nextMonth };

// ---------- what is kept ----------

/** Time spent. "card" and "sale" say which client's work it was, and "work" says what else it was. */
export interface Hour { id: string; on: string; min: number; card?: string; sale?: number; work?: WorkKey; what?: string }
export interface Cost { id: string; what: string; amount: number; cur: Money; kind: CostKind; every: Every; from: string; /** The last day it still counts, for one that was stopped. */ until?: string; /** For an advert. */ place?: Place; /** For an advert or an event: which side it was meant to win. */ side?: Pathway; /** The most an AI tool may cost in a month. */ limit?: number }
export interface Job { /** The day the work was finished, for work without a project page. */ done?: string; /** His own guess for this job. */ hours?: number }
export interface Records {
  hours: Hour[]; costs: Cost[]; jobs: Record<string, Job>;
  /** By the Monday of each week: how often something was watched, and how often a link was opened. */
  views: Record<string, Partial<Record<Place, number>>>; taps: Record<string, Partial<Record<Place, number>>>;
  /** By the same Mondays: how many people saw each headline of the Lost Patient Check ("a_seen"), started it and reached their number. */
  checks: Record<string, Record<string, number>>;
  copy?: { at: string; records: number };
  /** How each job is done, the Friday reviews, the decisions and the checks. */
  ways: Ways;
  /** Thirteen weeks of posts, and who said yes to being filmed. */
  content: Content;
  /** Businesses he has found but not spoken to yet. */
  prospects: Prospects;
}
export type Docs = Record<string, Record<string, any>>;
/** The records as the database keeps them, put together. Hours sit in one record for each month, and links in one for each week. */
export function recordsOf(docs: Docs): Records {
  const of = (start: string) => Object.entries(docs).filter(([name]) => name.startsWith(start));
  return {
    hours: of('hours-').flatMap(([, d]) => (d.list ?? []) as Hour[]).sort((a, b) => b.on.localeCompare(a.on)), costs: docs.costs?.list ?? [], jobs: docs.jobs ?? {},
    views: docs.views ?? {}, taps: Object.fromEntries(of('taps-').map(([name, d]) => [name.slice(5), d])), checks: Object.fromEntries(of('check-').map(([name, d]) => [name.slice(6), d as Record<string, number>])), ...(docs.copy?.at && { copy: docs.copy as Records['copy'] }), ways: waysOf(docs), prospects: prospectsOf(docs.prospects), content: contentOf(docs),
  };
}

const cents = (n: number) => Math.round(n * 100) / 100;
export const jobKey = (card: string, sale: number) => `${card}_${sale}`;
export const hoursText = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h && m ? `${h} h ${m} min` : h ? `${h} ${h === 1 ? 'hour' : 'hours'}` : `${m} min`; };

// ---------- what Ismail can press ----------

type Body = Record<string, any>;
const text = (v: unknown, most = 120) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, most) : '');
const number = (v: unknown, most: number, why: string) => { const n = typeof v === 'string' ? Number(v.replace(/[,\s]/g, '')) : Number(v); if (v === '' || v === null || v === undefined || !Number.isFinite(n) || n < 0 || n > most) throw new Refused(why); return n; };
const past = (v: unknown, today: string, why: string) => { if (!isDay(v)) throw new Refused(why); if (v > today) throw new Refused('That day has not come yet.'); return v; };
/** Which record a step changes, and how. The website and the practice page both run these. */
export interface Step { doc: string; change: (doc: Record<string, any>) => void }
const list = (d: Record<string, any>) => (d.list ??= []) as any[];

export const BUSINESS_ACTIONS: Record<string, (b: Body, now: number) => Step> = {
  hourAdd(b, now) {
    const on = past(b.on, lagosDay(now), 'Please choose the day.'), min = Math.round(number(b.min, 960, 'Please check how long it took. One entry holds up to 16 hours.'));
    if (min < 5) throw new Refused('Write at least 5 minutes.');
    const client = text(b.card, 80), work = b.work as WorkKey;
    if (!client && !Object.hasOwn(WORK, work ?? '')) throw new Refused('Choose what the time was for.');
    const e: Hour = { id: randomUUID(), on, min, ...(client ? { card: client, sale: Math.max(1, Math.round(Number(b.sale)) || 1) } : { work }), ...(text(b.what) && { what: text(b.what) }) };
    return { doc: `hours-${on.slice(0, 7)}`, change: (d) => { list(d).push(e); } };
  },
  hourDrop(b) {
    if (!isDay(b.on)) throw new Refused('That entry is gone already.');
    return { doc: `hours-${b.on.slice(0, 7)}`, change: (d) => { d.list = list(d).filter((e) => e.id !== b.id); } };
  },
  costAdd(b, now) {
    const what = text(b.what), amount = number(b.amount, 1e10, 'Please check the amount.'), kind = b.kind as CostKind, every = b.every as Every, cur = b.cur as Money;
    if (!what) throw new Refused('Write what it was for.');
    if (!amount) throw new Refused('Write how much it was.');
    if (!Object.hasOwn(COSTS, kind ?? '') || !Object.hasOwn(EVERY, every ?? '') || !['USD', 'NGN'].includes(cur)) throw new Refused('Please choose from the lists.');
    if (kind === 'back' && every !== 'once') throw new Refused('Money given back is one time. Add each one by itself.');
    if (!isDay(b.from)) throw new Refused('Please choose the day.');
    if (every === 'once' && b.from > lagosDay(now)) throw new Refused('That day has not come yet. Add it once you’ve paid.');
    const limit = kind === 'ai' && b.limit ? number(b.limit, 1e9, 'Please check the limit.') : 0;
    const c: Cost = { id: randomUUID(), what, amount: cur === 'NGN' ? Math.round(amount) : cents(amount), cur, kind, every, from: b.from, ...(kind === 'winning' && isPlace(b.place) && { place: b.place }), ...(kind === 'winning' && isPathway(b.side) && { side: b.side }), ...(limit > 0 && { limit }) };
    return { doc: 'costs', change: (d) => { if (list(d).length >= 3000) throw new Refused('The list of costs is full.'); list(d).push(c); } };
  },
  /** A tool he cancelled. What it cost before that day stays. */
  costStop(b) {
    if (!isDay(b.until)) throw new Refused('Please choose the last day.');
    return { doc: 'costs', change: (d) => { const c = list(d).find((x) => x.id === b.id) as Cost | undefined; if (!c || c.every === 'once') throw new Refused('That cost isn’t on the list any more.'); if (b.until < c.from) throw new Refused('That is before it began. If it was a mistake, delete it instead.'); c.until = b.until; } };
  },
  costGo(b) { return { doc: 'costs', change: (d) => { const c = list(d).find((x) => x.id === b.id) as Cost | undefined; if (c) delete c.until; } }; },
  costDrop(b) { return { doc: 'costs', change: (d) => { d.list = list(d).filter((c) => c.id !== b.id); } }; },
  weekViews(b, now) {
    if (!isDay(b.week) || mondayOf(b.week) !== b.week || b.week > lagosDay(now)) throw new Refused('Please choose a week.');
    const views: Partial<Record<Place, number>> = {};
    for (const p of WATCHED) if (b.views?.[p] !== undefined && b.views[p] !== '') views[p] = Math.round(number(b.views[p], 1e10, `Please check the number for ${PLACES[p]}.`));
    return { doc: 'views', change: (d) => { if (Object.keys(views).length) d[b.week] = views; else delete d[b.week]; } };
  },
  jobSet(b, now) {
    const key = jobKey(text(b.card, 80), Math.max(1, Math.round(Number(b.sale)) || 1)), done = b.done ? past(b.done, lagosDay(now), 'Please choose the day it was finished.') : undefined;
    const hours = b.hours === undefined || b.hours === '' ? undefined : number(b.hours, 2000, 'Please check the hours.');
    if (!text(b.card, 80)) throw new Refused('Choose the work first.');
    return { doc: 'jobs', change: (d) => { const j: Job = d[key] ?? {}; if ('done' in b) { if (done) j.done = done; else delete j.done; } if ('hours' in b) { if (hours) j.hours = hours; else delete j.hours; } if (Object.keys(j).length) d[key] = j; else delete d[key]; } };
  },
  copyMade(b, now) { const records = Math.round(number(b.records, 1e9, 'That isn’t a copy.')); return { doc: 'copy', change: (d) => { d.at = new Date(now).toISOString(); d.records = records; } }; },
  ...WAY_ACTIONS,
  ...CONTENT_ACTIONS,
  ...PROSPECT_ACTIONS,
};
export function businessStep(action: string, b: Body, now = Date.now()): Step {
  if (!Object.hasOwn(BUSINESS_ACTIONS, action)) throw new Refused('That is not something this page can do.');
  return BUSINESS_ACTIONS[action](b, now);
}

// ---------- costs ----------

/** The day a cost falls in a month, or nothing. The 31st falls on the last day of a shorter month. */
export function costOn(c: Cost, month: string): string | undefined {
  const start = c.from.slice(0, 7);
  if (month < start || (c.every === 'once' && month !== start) || (c.every === 'year' && month.slice(5) !== start.slice(5))) return undefined;
  const [y, m] = month.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), on = `${month}-${String(Math.min(last, Number(c.from.slice(8)))).padStart(2, '0')}`;
  return c.until && on > c.until ? undefined : on;
}
/** The next day a repeating cost is taken, from today on. */
export function renews(c: Cost, today: string): string | undefined {
  if (c.every === 'once') return undefined;
  for (let i = 0; i <= 12; i++) { const month = nextMonth(today.slice(0, 7) > c.from.slice(0, 7) ? today.slice(0, 7) : c.from.slice(0, 7), i), on = costOn(c, month); if (on && on >= today) return on; }
  return undefined;
}
const costsIn = (costs: Cost[], month: string, cur: Money, which: (c: Cost) => boolean = (c) => c.kind !== 'back') => cents(costs.filter((c) => c.cur === cur && which(c) && costOn(c, month)).reduce((n, c) => n + c.amount, 0));

// ---------- where people come from ----------

/** What the link they came through says, or what he picked by hand. Nothing means nobody knows. */
export const placeOf = (lead: Pick<Lead, 'source'>): Place | undefined => (isPlace(lead.source.place) ? lead.source.place : BY_HAND[lead.source.first.toLowerCase()]);

// ---------- the work itself ----------

type Sale = OneSale & { sale: number };
const salesOf = (lead: Lead): Sale[] => (lead.deal ? [lead.deal, ...lead.deal.past] : []);
const paidFor = (lead: Lead, sale: number): Payment[] => (lead.deal?.payments ?? []).filter((p) => p.sale === sale && counts(p));
export interface OpenJob { lead: Lead; sale: Sale; key: string; name: string; build: boolean; guess: number; spent: number; left: number; done?: string }
/** Work someone said yes to, or paid for. Monthly Care has its own hours each month, so it isn't here. */
export function jobsOf(leads: Lead[], r: Records, now = Date.now()): OpenJob[] {
  const spent = new Map<string, number>(), today = lagosDay(now);
  for (const h of r.hours) if (h.card) { const k = jobKey(h.card, h.sale ?? 1); spent.set(k, (spent.get(k) ?? 0) + h.min / 60); }
  const all = leads.flatMap((lead) => salesOf(lead).filter((s) => s.service && s.service !== 'care' && !s.lost && (s.agreedAt || s.signedAt || paidFor(lead, s.sale).length)).map((sale) => {
    const key = jobKey(lead.id, sale.sale), project = projectsOf(lead).find((p) => p.sale.sale === sale.sale), done = project ? project.work.dates.handover?.done : r.jobs[key]?.done;
    return { lead, sale, key, name: saleName(sale), build: isBuild(sale.service), done: done && done <= today ? done : undefined, spent: cents(spent.get(key) ?? 0) };
  }));
  const guess = guesses(all);
  return all.map((j) => { const g = r.jobs[j.key]?.hours ?? (j.sale.service === 'small' ? j.sale.plan?.hours : undefined) ?? guess(j.sale.service!); return { ...j, guess: g, left: j.done ? 0 : cents(Math.max(g - j.spent, Math.min(1, g))) }; });
}
/** His guess for a kind of work, until three finished ones have real hours. Then it is their average. */
function guesses(jobs: { sale: Sale; done?: string; spent: number }[]) {
  return (service: string) => { const real = jobs.filter((j) => j.sale.service === service && j.done && j.spent); return real.length >= REAL_AFTER ? cents(real.reduce((n, j) => n + j.spent, 0) / real.length) : GUESS[service] ?? 0; };
}
export interface Room { jobs: OpenJob[]; /** Hours each week for clients on Monthly Care. */ care: number; /** Hours already promised, for the next four weeks. */ booked: number; of: number; /** The first Monday with room for new work. */ free: string; builds: number }
export function roomOf(leads: Lead[], r: Records, now = Date.now()): Room {
  const today = lagosDay(now), jobs = jobsOf(leads, r, now).filter((j) => !j.done), left = jobs.reduce((n, j) => n + j.left, 0);
  const care = leads.flatMap(caresOf).filter((c) => ['on', 'starts', 'ending'].includes(stateOf(c, today))).reduce((n, c) => n + CARE_GUESS[c.plan], 0) / 4;
  const week = Math.max(1, CLIENT_WEEK - care), weeks = Math.floor(left / week), builds = jobs.filter((j) => j.build);
  let free = add(mondayOf(add(today, 6)), weeks * 7);
  // With two builds open, the next one waits until the first of them is handed over.
  if (builds.length >= BUILDS_AT_ONCE) {
    const ends = builds.map((j) => { const p = projectsOf(j.lead).find((x) => x.sale.sale === j.sale.sale); return p && planOfWork(p.work, p.service).find((s) => s.key === 'handover')?.planned; }).filter((d): d is string => Boolean(d)).sort();
    const first = ends[builds.length - BUILDS_AT_ONCE];
    if (first) { const monday = mondayOf(add(first, 7)); if (monday > free) free = monday; }
  }
  return { jobs, care: cents(care), booked: cents(Math.min(left, FOUR_WEEKS * 4) + care * 4), of: FOUR_WEEKS, free, builds: builds.length };
}

/** How much of what a client has paid is still for unfinished work, as things stood at "now". Under the refund rule it could go back. */
export function unearned(leads: Lead[], r: Records, cur: Money, now = Date.now()): number {
  let sum = 0;
  const today = lagosDay(now), jobs = new Map(jobsOf(leads, r, now).map((j) => [j.key, j]));
  for (const lead of leads) for (const s of salesOf(lead)) {
    if ((s.currency ?? 'USD') !== cur || s.lost) continue;
    const got = paidFor(lead, s.sale).filter((p) => p.currency === cur && lagosDay(p.paid!.at) <= today);
    if (s.service === 'care') { sum += got.filter((p) => p.from && p.from > today).reduce((n, p) => n + p.paid!.amount, 0); continue; }
    const job = jobs.get(jobKey(lead.id, s.sale)), paid = got.reduce((n, p) => n + p.paid!.amount, 0);
    if (!job || job.done || !paid) continue;
    const price = priceOf(s) ?? 0, work = s.work, stages = isBuild(s.service) ? STAGES_OF[s.service as Build] : undefined, keys = ['one', 'two', 'three', 'handover'] as const;
    const share = work && stages ? stages.reduce((n, x, i) => n + ((work.dates[keys[i]]?.told ?? '9') <= today ? x[3] : 0), 0) / 100 : 0;
    sum += Math.max(0, paid - share * price);
  }
  return cents(sum);
}
/** Money that is his to use: what arrived in a month, less what is for work not done yet, plus older money whose work was finished in it. */
export function earnedIn(received: Sum, leads: Lead[], r: Records, month: string, now = Date.now()): Sum {
  const end = Math.min(now, Date.parse(`${nextMonth(month, 1)}-01T00:00:00+01:00`) - 1), start = Date.parse(`${month}-01T00:00:00+01:00`) - 1;
  return both((cur) => cents(received[cur === 'USD' ? 'usd' : 'ngn'] - unearned(leads, r, cur, end) + unearned(leads, r, cur, start)));
}
/** The four pots. The shares always add up to the whole, to the cent. */
export function potsOf(earned: Sum, shares: Ways['shares']): { key: Pot; name: string; share: number; sum: Sum }[] {
  const keys = Object.keys(POTS) as Pot[], left = { usd: Math.max(0, earned.usd), ngn: Math.max(0, earned.ngn) }, all = { ...left };
  return keys.map((key, i) => {
    const part = (k: keyof Sum) => { const n = i === keys.length - 1 ? cents(left[k]) : k === 'ngn' ? Math.round((all.ngn * shares[key]) / 100) : cents((all.usd * shares[key]) / 100); left[k] = cents(left[k] - n); return n; };
    return { key, name: POTS[key].name, share: shares[key], sum: { usd: part('usd'), ngn: part('ngn') } };
  });
}

// ---------- the numbers ----------

export interface Sum { usd: number; ngn: number }
/** Both currencies in dollars, for a stage or an aim only. Without a rate there is no such number. */
export const about = (s: Sum, rate?: number): number | undefined => (!s.ngn ? s.usd : rate ? cents(s.usd + s.ngn / rate) : undefined);
export interface Offer { service: string; name: string; path?: Pathway; jobs: number; hours: number; hour?: number }
export interface PlaceLine { place?: Place; name: string; views?: number; taps?: number; leads: number; hot: number; calls: number; won: number; spent: Sum }
export interface Need { text: string; go: string; label: string }
export interface Numbers {
  month: string; over: boolean;
  received: Sum & { count: number; back: Sum }; unearned: Sum; /** What he may use, in this month. */ earned: Sum; spent: Sum; kept: Sum; keptAbout?: number; gotAbout?: number;
  before: { month: string; received: Sum; kept: Sum }[];
  repeats: Sum & { clients: number; ending: number; paused: number };
  /** The same six months, for each side by itself. */ sideMonths: Record<Pathway, { month: string; received: Sum }[]>;
  /** The two pathways, and whatever has none yet. */ sides: Side[];
  leads: { count: number; hot: number }; places: PlaceLine[]; known: number;
  calls: number; proposals: number; won: number; year: { calls: number; won: number };
  room: Room; hours: { client: number; work: Record<WorkKey, number> };
  retention: { on: number; stopped: number; why: WhyKey[] };
  lifetime: { clients: number; each?: number }; newClients: number; winning: Sum; ai: Sum & { limit: Sum };
  offers: Offer[]; needs: Need[];
}
const plus = (a: Sum, b: Sum): Sum => ({ usd: cents(a.usd + b.usd), ngn: cents(a.ngn + b.ngn) });
const less = (a: Sum, b: Sum): Sum => ({ usd: cents(a.usd - b.usd), ngn: cents(a.ngn - b.ngn) });
const both = (f: (cur: Money) => number): Sum => ({ usd: f('USD'), ngn: f('NGN') });
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const inMonth = (at: string | undefined, month: string) => Boolean(at) && lagosDay(at!).startsWith(month);
const shortDay = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));

/** All together, or one side by itself. A link counts for a side when its page belongs to one. Views come from content, which brings every other business, so the dental side has none. */
export function placesIn(everyone: Lead[], r: Records, inside: (day: string) => boolean, weeks: (monday: string) => boolean, spentIn: (c: Cost) => number, side?: Pathway): PlaceLine[] {
  const leads = side ? everyone.filter((l) => l.pathway === side) : everyone, mark = side ? `${side}_` : '';
  const make = (place?: Place): PlaceLine => {
    const from = leads.filter((l) => placeOf(l) === place && !l.imported), here = (at?: string) => Boolean(at) && inside(lagosDay(at!));
    const total = (map: Records['views'], start = '') => { const key = `${start}${place}` as Place, list = Object.entries(map).filter(([w, v]) => weeks(w) && place && v[key] !== undefined); return list.length ? list.reduce((n, [, v]) => n + v[key]!, 0) : undefined; };
    const fresh = from.filter((l) => here(l.createdAt));
    return {
      ...(place && { place }), name: place ? PLACES[place] : 'Not known', views: side === 'dental' ? undefined : total(r.views), taps: total(r.taps, mark), leads: fresh.length, hot: fresh.filter((l) => l.hotAt || l.group === 'hot').length,
      calls: from.reduce((n, l) => n + l.history.filter((h) => h.kind === 'call' && h.text === 'The Growth Call took place' && here(h.at)).length, 0), won: from.flatMap(salesOf).filter((s) => isSale(s) && here(s.wonAt)).length,
      spent: both((cur) => cents(r.costs.filter((c) => place && c.place === place && c.cur === cur && (!side || c.side === side)).reduce((n, c) => n + spentIn(c), 0))),
    };
  };
  const lines = [...(Object.keys(PLACES) as Place[]).map(make), make()];
  return lines.filter((l) => l.views || l.taps || l.leads || l.calls || l.won || l.spent.usd || l.spent.ngn).sort((a, b) => Number(!a.place) - Number(!b.place) || b.leads - a.leads || (b.taps ?? 0) - (a.taps ?? 0));
}

// ---------- what each free tool brings, Module 3 ----------

export interface ToolLine { tool: Tool; name: string; opened: number; finished: number; answered: number; calls: number; won: number; from?: string }
/** From the people who opened a tool in these days. Someone who used two tools counts in both, and only for what came after each one. */
export function toolsIn(leads: Lead[], inside: (day: string) => boolean): ToolLine[] {
  return (Object.keys(TOOL_NAMES) as Tool[]).map((tool) => {
    const mine = leads.filter((l) => l.tools[tool] && inside(lagosDay(l.tools[tool]!.startedAt))), many = (is: (l: Lead, since: string) => unknown) => mine.filter((l) => is(l, l.tools[tool]!.startedAt)).length;
    const places = new Map<Place, number>(); for (const l of mine) { const p = placeOf(l); if (p) places.set(p, (places.get(p) ?? 0) + 1); }
    const top = [...places].sort((a, b) => b[1] - a[1])[0];
    return {
      tool, name: TOOL_NAMES[tool], opened: mine.length, finished: many((l) => l.tools[tool]!.finishedAt), answered: many((l, since) => l.answeredAt && l.answeredAt >= since),
      calls: many((l, since) => l.history.some((h) => h.kind === 'call' && h.at >= since && h.text.startsWith('Booked a Growth Call')) || (l.call?.bookedAt ?? '') >= since), won: many((l, since) => salesOf(l).some((s) => isSale(s) && s.wonAt! >= since)),
      ...(top && { from: PLACES[top[0]] }),
    };
  }).sort((a, b) => b.won - a.won || b.calls - a.calls || b.opened - a.opened);
}

// ---------- the two headlines of each check ----------

export interface HeadlineLine { headline: Headline; seen: number; started: number; number: number; left: number; fits: number; calls: number }
/** How many people have to see each one before the difference means anything. */
export const FAIR = 300;
export function headlinesIn(leads: Lead[], r: Records, inside: (day: string) => boolean, weeks: (monday: string) => boolean, pathway: Pathway = 'dental'): { lines: HeadlineLine[]; says: string; best?: Headline } {
  const tool = wordsFor(pathway).TOOL, mark = pathway === 'general' ? 'general_' : '', since = (l: Lead) => l.tools[tool]?.startedAt ?? l.check!.at;
  const total = (field: string) => Object.entries(r.checks).filter(([w]) => weeks(w)).reduce((n, [, v]) => n + (Number(v[field]) || 0), 0);
  const lines = HEADLINES.map((headline): HeadlineLine => {
    const mine = leads.filter((l) => l.check?.headline === headline && (l.check.pathway ?? 'dental') === pathway && inside(lagosDay(since(l))));
    return {
      headline, seen: total(`${mark}${headline}_seen`), started: total(`${mark}${headline}_started`), number: total(`${mark}${headline}_number`), left: mine.length,
      fits: mine.filter((l) => check(l.check!.answers).next === 'call').length,
      calls: mine.filter((l) => l.history.some((h) => h.kind === 'call' && h.at >= since(l) && h.text.startsWith('Booked a Growth Call'))).length,
    };
  });
  const [a, b] = lines, least = Math.min(a.seen, b.seen);
  if (least < FAIR) return { lines, says: `Too early to choose. Wait until about ${FAIR} people have seen each headline${least ? `. The smaller one is at ${least}` : ''}.` };
  // How far apart the two shares are, against how far chance alone would put them. Past 1.96, chance does that once in twenty tests.
  const all = Math.min(1, (a.left + b.left) / (a.seen + b.seen)), spread = Math.sqrt(all * (1 - all) * (1 / a.seen + 1 / b.seen)), apart = spread ? (a.left / a.seen - b.left / b.seen) / spread : 0;
  if (Math.abs(apart) < 1.96) return { lines, says: 'The two are too close to call. Keep both running, or keep the one you like better.' };
  const best = apart > 0 ? 'a' as const : 'b' as const;
  return { lines, best, says: `Headline ${best.toUpperCase()} brings more people who leave their details, and chance is unlikely to explain it. Look at how many of them fit before you switch the other one off.` };
}

export function numbersOf(leads: Lead[], r: Records, o: { month?: string; now?: number; rate?: number } = {}): Numbers {
  const now = o.now ?? Date.now(), today = lagosDay(now), this_ = today.slice(0, 7), month = o.month ?? this_, rate = o.rate;
  const income = { USD: incomeOf(leads, 'USD', now, 18), NGN: incomeOf(leads, 'NGN', now, 18) };
  const back = (m: string) => both((cur) => costsIn(r.costs, m, cur, (c) => c.kind === 'back')), sent = (m: string) => plus(back(m), both((cur) => income[cur].months.find((x) => x.month === m)?.back ?? 0));
  const received = (m: string) => less(both((cur) => { const x = income[cur].months.find((y) => y.month === m); return x ? x.care + x.other : 0; }), sent(m));
  const spent = (m: string) => both((cur) => costsIn(r.costs, m, cur)), kept = (m: string) => less(received(m), spent(m));
  const got = received(month), out = spent(month), keep = less(got, out);
  const payments = leads.flatMap((l) => l.deal?.payments ?? []).filter((p) => counts(p) && inMonth(p.paid!.at, month));
  const months = Array.from({ length: 6 }, (_, i) => nextMonth(month, i - 5)).map((m) => ({ month: m, received: received(m), kept: kept(m) }));

  const real = leads.filter((l) => !l.imported), fresh = real.filter((l) => inMonth(l.createdAt, month));
  const places = placesIn(leads, r, (d) => d.startsWith(month), (w) => w.startsWith(month), (c) => (costOn(c, month) ? c.amount : 0));
  const sales = salesIn(leads, month), year = Array.from({ length: 12 }, (_, i) => salesIn(leads, nextMonth(this_, -i))).reduce((n, m) => ({ calls: n.calls + m.held, won: n.won + m.won }), { calls: 0, won: 0 });
  const room = roomOf(leads, r, now), jobs = jobsOf(leads, r, now), mine = r.hours.filter((h) => h.on.startsWith(month));

  const cares = leads.flatMap(caresOf), repeats = both((cur) => income[cur].monthly), started = cares.filter((c) => !['waiting'].includes(stateOf(c, today)));
  const stopped = started.filter((c) => c.care.stop && today > c.care.stop.last);
  const paidBy = (l: Lead, inside: (d: string) => boolean = () => true) => both((cur) => cents((l.deal?.payments ?? []).filter((p) => counts(p) && p.currency === cur && inside(lagosDay(p.paid!.at))).reduce((n, p) => n + p.paid!.amount, 0)));
  const clients = leads.filter((l) => l.deal?.payments.some(counts)), each = clients.map((l) => about(paidBy(l), rate)), first = (l: Lead) => (l.deal?.payments ?? []).filter(counts).map((p) => lagosDay(p.paid!.at)).sort()[0];

  // The same work is sold on both sides, so each side has its own line.
  const sold = (j: OpenJob) => `${pathOf(j.lead, j.sale) ?? ''}|${nameFor(j.sale.service, pathOf(j.lead, j.sale)) || j.sale.service!}`;
  const offers = [...new Set(jobs.filter((j) => j.done && j.spent && j.sale.service !== 'audit-free').map(sold))].map((key): Offer => {
    const [side, name] = key.split('|'), done = jobs.filter((j) => sold(j) === key && j.done && j.spent), service = done[0].sale.service!, hours = cents(done.reduce((n, j) => n + j.spent, 0));
    const sum = done.reduce((s, j) => plus(s, both((cur) => paidFor(j.lead, j.sale.sale).filter((p) => p.currency === cur).reduce((n, p) => n + p.paid!.amount, 0))), { usd: 0, ngn: 0 }), all = about(sum, rate);
    return { service, name, ...(isPathway(side) && { path: side }), jobs: done.length, hours, ...(all !== undefined && hours > 0 && { hour: cents(all / hours) }) };
  }).sort((a, b) => (b.hour ?? 0) - (a.hour ?? 0));

  const ai = (c: Cost) => c.kind === 'ai';
  const bySide = Object.fromEntries(BOTH.map((p) => [p, { USD: incomeOf(leads, 'USD', now, 18, p), NGN: incomeOf(leads, 'NGN', now, 18, p) }])) as Record<Pathway, Record<Money, ReturnType<typeof incomeOf>>>;
  const everyOf = (path?: Pathway): Sum => both((cur) => income[cur].sides.find((s) => s.path === path)?.monthly ?? 0), lastDay = `${nextMonth(month, 1)}-01`;
  const metBy = (path?: Pathway) => { if (path) return prospectSums(r.prospects, `${month}-01`, lastDay, path); const all = prospectSums(r.prospects, `${month}-01`, lastDay), known = BOTH.map((p) => prospectSums(r.prospects, `${month}-01`, lastDay, p)); return { met: all.met - known.reduce((n, x) => n + x.met, 0), answered: all.answered - known.reduce((n, x) => n + x.answered, 0) }; };
  const result: Numbers = {
    month, over: month < this_, received: { ...got, count: payments.length, back: sent(month) }, unearned: both((cur) => unearned(leads, r, cur, now)), earned: earnedIn(got, leads, r, month, now), spent: out, kept: keep, keptAbout: about(keep, rate), gotAbout: about(got, rate), before: months,
    repeats: { ...repeats, clients: income.USD.repeats.filter((x) => !x.until).length + income.NGN.repeats.filter((x) => !x.until).length, ending: income.USD.repeats.filter((x) => x.until).length + income.NGN.repeats.filter((x) => x.until).length, paused: income.USD.paused.length + income.NGN.paused.length },
    sideMonths: Object.fromEntries(BOTH.map((p) => [p, months.map(({ month: m }) => ({ month: m, received: both((cur) => { const x = bySide[p][cur].months.find((y) => y.month === m); return x ? cents(x.care + x.other - x.back) : 0; }) }))])) as Numbers['sideMonths'],
    sides: sidesOf(leads, (d) => d.startsWith(month)).map((s) => ({ ...s, every: everyOf(s.path), ...metBy(s.path) })), leads: { count: fresh.length, hot: fresh.filter((l) => l.hotAt || l.group === 'hot').length }, places, known: fresh.filter((l) => placeOf(l)).length,
    calls: sales.held, proposals: sales.proposals, won: sales.won, year, room,
    hours: { client: mine.filter((h) => h.card).reduce((n, h) => n + h.min, 0), work: Object.fromEntries((Object.keys(WORK) as WorkKey[]).map((k) => [k, mine.filter((h) => h.work === k).reduce((n, h) => n + h.min, 0)])) as Record<WorkKey, number> },
    retention: { on: started.length - stopped.length, stopped: stopped.length, why: stopped.map((c) => c.care.stop!.why).filter((w): w is NonNullable<typeof w> => Boolean(w)) },
    lifetime: { clients: clients.length, ...(clients.length && each.every((x) => x !== undefined) && { each: cents((each as number[]).reduce((n, x) => n + x, 0) / clients.length) }) }, newClients: clients.filter((l) => first(l)!.startsWith(month)).length,
    winning: both((cur) => costsIn(r.costs, month, cur, (c) => c.kind === 'winning')), ai: { ...both((cur) => costsIn(r.costs, month, cur, ai)), limit: both((cur) => cents(r.costs.filter((c) => ai(c) && c.cur === cur && c.limit && (!c.until || c.until >= today)).reduce((n, c) => n + c.limit!, 0))) },
    offers, needs: [],
  };

  // ---------- what needs him this week. Always about today, whichever month is shown ----------
  const base = '/admin-olaiya', need = (text: string, go: string, label: string) => { result.needs.push({ text, go: `${base}/${go}`, label }); };
  const late = (x: Record<Money, ReturnType<typeof incomeOf>>) => ({ n: x.USD.waiting.late + x.NGN.waiting.late, sum: [x.USD.waiting.lateSum && money(x.USD.waiting.lateSum, 'USD'), x.NGN.waiting.lateSum && money(x.NGN.waiting.lateSum, 'NGN')].filter(Boolean).join(' and ') });
  for (const p of [...BOTH, 'none'] as const) { const x = late(p === 'none' ? { USD: incomeOf(leads, 'USD', now, 1, p), NGN: incomeOf(leads, 'NGN', now, 1, p) } : bySide[p]); if (x.n) need(`${SIDE_NAMES[p]}: ${count(x.n, 'invoice is', 'invoices are')} late, ${x.sum}. Send the reminder.`, p === 'none' ? 'sort' : `invoices?side=${p}`, p === 'none' ? 'Sort them' : 'Open invoices'); }
  const age = r.copy && Math.floor((now - Date.parse(r.copy.at)) / DAY);
  if (age === undefined) need('There’s no full copy of your records yet. Make the first one today.', 'copy', 'Make a copy');
  else if (age >= AIMS.copyDays) need(`Your newest full copy is ${count(age, 'day')} old. Make a new one.`, 'copy', 'Make a copy');
  for (const c of r.costs) { const on = renews(c, today); if (on && on <= add(today, AIMS.renewDays) && c.from < on) need(`${c.what} renews on ${shortDay(on)} for ${money(c.amount, c.cur)}. Keep it, or stop it?`, 'hours?tab=costs', 'Open costs'); }
  for (const c of r.costs.filter((x) => ai(x) && x.limit && costOn(x, this_))) { const used = r.costs.filter((x) => ai(x) && x.what === c.what && x.cur === c.cur && costOn(x, this_)).reduce((n, x) => n + x.amount, 0); if (used >= c.limit! * 0.8 && !result.needs.some((n) => n.text.startsWith(`${c.what} has`))) need(`${c.what} has cost ${money(cents(used), c.cur)} this month, and its limit is ${money(c.limit!, c.cur)}.`, 'hours?tab=costs', 'Open costs'); }
  if (room.booked >= room.of) need(`You have ${Math.round(room.booked)} hours of work, and room for ${room.of} in four weeks. Don’t start a new build before ${shortDay(room.free)}.`, 'hours', 'Open your work');
  else if (room.booked >= NEARLY) need(`You’re nearly full: ${Math.round(room.booked)} of ${room.of} hours. Offer new clients ${shortDay(room.free)}.`, 'hours', 'Open your work');
  const lastWeek = mondayOf(add(today, -7)), day = weekdayOf(today), week = day === 5 || day === 6 || day === 0 ? mondayOf(today) : lastWeek;
  if (Object.keys(r.views).length && !r.views[week]) need(`Type the views for the week of ${shortDay(week).replace(/^\w+ /, '')}.`, 'links', 'Type them');
  if (room.jobs.length && !r.hours.some((h) => h.on >= add(today, -4))) need('No hours are recorded for the last few days. Your prices and dates depend on them.', 'hours', 'Add hours');
  // Once he has done one review, a missed one shows from Friday until it's done or the next Friday comes.
  if (Object.keys(r.ways.reviews).length && !r.ways.reviews[reviewWeek(r.ways, now)]?.at && (day === 5 || day === 6 || day === 0 || reviewWeek(r.ways, now) === lastWeek)) need(day === 5 ? 'It’s Friday. Do your review, or the 20-minute one.' : 'Friday’s review isn’t done yet. The short one takes 20 minutes.', 'ways?tab=friday', 'Open the review');
  for (const f of toTakeDown(r.content.filmed)) need(f.by < today ? `Take ${f.name}’s interview down today. You promised it by ${shortDay(f.by)}.` : `${f.name} asked you to take their interview down. Do it by ${shortDay(f.by)}.`, 'content?tab=interviews', 'Open interviews');
  const open = leads.filter((l) => !l.pathway && l.stage !== 'stop').length, found = unsortedProspects(r.prospects.list).length;
  if (open || found) need(`${[open && count(open, 'person', 'people'), found && count(found, 'business', 'businesses')].filter(Boolean).join(' and ')} ${open + found === 1 ? 'isn’t' : 'aren’t'} on either side yet. Say dental, or every other business.`, 'sort', 'Sort them');
  const meet = dueProspects(r.prospects.list, now);
  for (const p of BOTH) { const n = meet.filter((x) => x.path === p).length; if (n) need(`${SIDE_NAMES[p]}: ${count(n, 'business is', 'businesses are')} due for a message, a visit or a look today.`, `prospects?side=${p}`, 'Open prospects'); }
  for (const d of r.ways.decisions) if (d.again && d.again <= today && !d.over) need(`You said you’d look at this again: ${d.chose}`, 'ways?tab=decisions', 'Open decisions');
  const done = [3, 2, 1].map((i) => nextMonth(this_, -i)).map((m) => about(kept(m), rate));
  if (done.every((x) => x !== undefined) && done[0]! > 0 && done[1]! < done[0]! && done[2]! < done[1]!) need('You kept less money two months in a row. Stop one tool first, then look at your prices.', 'hours?tab=costs', 'Open costs');
  const since = add(today, -90), recent = clients.map((l) => ({ l, sum: about(paidBy(l, (d) => d >= since), rate) ?? 0 })).filter((x) => x.sum > 0), all = recent.reduce((n, x) => n + x.sum, 0), big = recent.sort((a, b) => b.sum - a.sum)[0];
  if (recent.length > 1 && big.sum / all > AIMS.client / 100) need(`More than half of your money in the last 90 days came from ${nameOf(big.l)}. Find the next client before anything else.`, 'leads', 'Open leads');
  const month30 = add(today, -30), many = real.filter((l) => lagosDay(l.createdAt) >= month30).length, talked = leads.reduce((n, l) => n + l.history.filter((h) => h.kind === 'call' && h.text === 'The Growth Call took place' && lagosDay(h.at) >= month30).length, 0);
  if (many >= 20 && talked <= many / 20) need(`${many} new leads in 30 days, and ${count(talked, 'call')}. Look at your invitation, and how fast you reply.`, 'leads', 'Open leads');
  if (year.calls >= 20 && year.won * AIMS.calls < year.calls) need(`${count(year.won, 'sale')} from ${year.calls} calls this year, and your aim is 1 in ${AIMS.calls}. Look at who you invite first, then at the offer.`, 'leads', 'Open leads');
  for (const x of offers) if (x.jobs >= 2 && x.hour !== undefined && x.hour < AIMS.hour) need(`${x.name} pays you about ${money(Math.round(x.hour), 'USD')} an hour. Raise its price, make it smaller, or stop selling it.`, 'hours', 'Open your work');
  return result;
}
