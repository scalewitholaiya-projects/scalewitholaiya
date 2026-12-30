// Module 8: the pages on how each job is done, the Friday reviews, the decisions, the four pots and the second checks. What he can press, and what is kept.
import { randomUUID } from './id.ts';
import { JOBS, MONEY_HOUR, PIECES, POTS, REVIEW, SECOND, type JobPage, type Piece, type Pot } from '../../content/ways.ts';
import { add, mondayOf, weekdayOf } from './days.ts';
import { Refused, isDay } from './deal.ts';
import { lagosDay } from './score.ts';

export interface WayPage extends JobPage { /** Who last did the job from this page, and when. */ by?: string; on?: string; changed?: string }
export interface Decision { id: string; on: string; chose: string; why: string; /** The day to look at it again. */ again?: string; over?: string }
export interface Review { ticks: string[]; jobs: string[]; learned: string; at?: string }
export interface Checked { id: string; what: string; piece: Piece; at: string; ready: boolean; /** What the rules found, as a count. The words themselves are never kept. */ found: number; fix?: string }
export interface Ways { pages: Record<string, WayPage>; decisions: Decision[]; /** By the Monday of each week. */ reviews: Record<string, Review>; checks: Checked[]; shares: Record<Pot, number> }
type Docs = Record<string, Record<string, any>>;

/** The pages he wrote or changed, on top of the seven that came with it. */
export function waysOf(docs: Docs): Ways {
  const own = (docs.pages ?? {}) as Record<string, WayPage & { gone?: boolean }>, pages: Ways['pages'] = {};
  for (const [key, page] of Object.entries(JOBS)) if (!own[key]?.gone) pages[key] = { ...page, ...own[key] };
  for (const [key, page] of Object.entries(own).sort(([, a], [, b]) => (a.changed ?? '').localeCompare(b.changed ?? ''))) if (!(key in JOBS) && !page.gone) pages[key] = page;
  return {
    pages, decisions: [...((docs.decisions?.list ?? []) as Decision[])].sort((a, b) => b.on.localeCompare(a.on)), reviews: docs.reviews ?? {}, checks: [...((docs.checks?.list ?? []) as Checked[])].sort((a, b) => b.at.localeCompare(a.at)),
    shares: Object.fromEntries((Object.keys(POTS) as Pot[]).map((k) => [k, docs.pots?.[k] ?? POTS[k].share])) as Record<Pot, number>,
  };
}

type Body = Record<string, any>;
const text = (v: unknown, most: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, most) : '');
const list = (d: Record<string, any>) => (d.list ??= []) as any[];
const page = (b: Body): JobPage => {
  const steps = (Array.isArray(b.steps) ? b.steps : String(b.steps ?? '').split('\n')).map((s: unknown) => text(s, 300).replace(/^\d{1,2}[.)]\s+/, '')).filter(Boolean);
  const p = { name: text(b.name, 100), starts: text(b.starts, 300), steps, done: text(b.done, 300), ask: text(b.ask, 400) };
  if (!p.name) throw new Refused('Give the job a name.');
  if (!steps.length) throw new Refused('Write at least one step.');
  if (steps.length > 15) throw new Refused('That’s more than 15 steps. Make it two jobs.');
  if (!p.done) throw new Refused('Write what finished looks like, so someone else can check it.');
  return p;
};
const key = (b: Body) => { const k = text(b.key, 60); if (!/^[\w-]+$/.test(k)) throw new Refused('Open the page again, please.'); return k; };
const TICKS = [...REVIEW, ...MONEY_HOUR].map((x) => x.key);

export const WAY_ACTIONS: Record<string, (b: Body, now: number) => { doc: string; change: (doc: Record<string, any>) => void }> = {
  pageSave(b, now) { const p = page(b), k = b.key ? key(b) : randomUUID(); return { doc: 'pages', change: (d) => { if (!d[k] && Object.keys(d).length >= 200) throw new Refused('That’s 200 pages. Delete some you don’t use.'); const { gone: _, ...was } = d[k] ?? {}; d[k] = { ...was, ...p, changed: new Date(now).toISOString() }; } }; },
  /** Someone did the job from the page. */
  pageUsed(b, now) { const k = key(b), by = text(b.by, 60); if (!by) throw new Refused('Write who did it.'); return { doc: 'pages', change: (d) => { d[k] = { ...d[k], by, on: lagosDay(now) }; } }; },
  pageDrop(b) { const k = key(b); return { doc: 'pages', change: (d) => { if (k in JOBS) d[k] = { gone: true }; else delete d[k]; } }; },
  /** Goes back to the words that came with the page. */
  pageBack(b) { const k = key(b); return { doc: 'pages', change: (d) => { const { by, on } = d[k] ?? {}; if (by) d[k] = { by, on }; else delete d[k]; } }; },

  /** One decision, or several at once: a line for each, as "what | why | the day to look again". */
  decide(b, now) {
    const today = lagosDay(now), on = b.on ?? today;
    if (!isDay(on) || on > today) throw new Refused('Please check the day you decided.');
    const rows = (typeof b.many === 'string' && b.many.trim() ? b.many.split('\n').filter((l: string) => l.trim()).map((l: string) => l.split('|')) : [[b.chose, b.why, b.again]]).slice(0, 30);
    const made = rows.map(([c, w, a]: unknown[]): Decision => {
      const chose = text(c, 300), why = text(w, 400), again = text(a, 20);
      if (!chose) throw new Refused('Write what you chose.');
      if (!why) throw new Refused(rows.length > 1 ? `Write why, after a line like this |, for “${chose.slice(0, 40)}”.` : 'Write why. That’s what stops you deciding it twice.');
      if (again && !isDay(again)) throw new Refused(`Write the day to look again like this: ${add(today, 90)}.`);
      return { id: randomUUID(), on, chose, why, ...(again && { again }) };
    });
    return { doc: 'decisions', change: (d) => { if (list(d).length + made.length > 2000) throw new Refused('The list of decisions is full.'); list(d).push(...made); } };
  },
  /** He looked at it again: it stays, with a new day, or it's over. */
  decideAgain(b, now) {
    const again = b.again ? text(b.again, 20) : '', today = lagosDay(now);
    if (again && (!isDay(again) || again <= today)) throw new Refused('Please choose a day that’s still to come.');
    return { doc: 'decisions', change: (d) => { const x = list(d).find((y) => y.id === b.id) as Decision | undefined; if (!x) throw new Refused('That decision isn’t on the list any more.'); if (b.over) { x.over = today; delete x.again; } else if (again) x.again = again; else delete x.again; } };
  },
  decideDrop(b) { return { doc: 'decisions', change: (d) => { d.list = list(d).filter((x) => x.id !== b.id); } }; },

  review(b, now) {
    const today = lagosDay(now);
    if (!isDay(b.week) || mondayOf(b.week) !== b.week || b.week > today) throw new Refused('Please choose a week.');
    const r: Review = { ticks: TICKS.filter((k) => Array.isArray(b.ticks) && b.ticks.includes(k)), jobs: (Array.isArray(b.jobs) ? b.jobs : []).slice(0, 3).map((j: unknown) => text(j, 160)).filter(Boolean), learned: text(b.learned, 400) };
    if (b.done && !r.learned) throw new Refused('Write one line on what you learned, even a small thing.');
    if (b.done && !r.jobs.length) throw new Refused('Choose at least one job for next week.');
    return { doc: 'reviews', change: (d) => { d[b.week] = { ...r, ...(b.done ? { at: new Date(now).toISOString() } : d[b.week]?.at && { at: d[b.week].at }) }; } };
  },
  potsSet(b) {
    const keys = Object.keys(POTS) as Pot[], got = keys.map((k) => Number(b[k]));
    if (got.some((n) => !Number.isInteger(n) || n < 0 || n > 100)) throw new Refused('Use whole numbers from 0 to 100.');
    const sum = got.reduce((n, x) => n + x, 0);
    if (sum !== 100) throw new Refused(`The four shares add up to ${sum}. Make them 100.`);
    return { doc: 'pots', change: (d) => { keys.forEach((k, i) => { d[k] = got[i]; }); } };
  },

  /** Keeps that something was checked, never the words that were in it. */
  checkSave(b, now) {
    const what = text(b.what, 120), yes = SECOND.filter(([k]) => Array.isArray(b.yes) && b.yes.includes(k)), found = Math.max(0, Math.round(Number(b.found)) || 0), fix = text(b.fix, 300), ready = Boolean(b.ready);
    if (!what) throw new Refused('Give it a name first, such as “Proposal for Bright Rooms”.');
    if (!Object.hasOwn(PIECES, b.piece ?? '')) throw new Refused('Choose what kind of thing it is.');
    if (ready && yes.length < SECOND.length) throw new Refused('All seven need a yes before it’s ready.');
    if (ready && b.must) throw new Refused('Something still has to be fixed first.');
    const c: Checked = { id: randomUUID(), what, piece: b.piece, at: new Date(now).toISOString(), ready, found, ...(fix && { fix }) };
    return { doc: 'checks', change: (d) => { d.list = [...list(d), c].slice(-500); } };
  },
  checkDrop(b) { return { doc: 'checks', change: (d) => { d.list = list(d).filter((x) => x.id !== b.id); } }; },
};

/** The Friday this review belongs to: this week's from Friday on, and before that last week's, unless it's done. */
export function reviewWeek(w: Ways, now = Date.now()): string {
  const today = lagosDay(now), monday = mondayOf(today), day = weekdayOf(today);
  return day === 5 || day === 6 || day === 0 || w.reviews[add(monday, -7)]?.at || !Object.keys(w.reviews).length ? monday : add(monday, -7);
}
/** How many of the last Fridays had a review, out of those since the first one. At most the last eight. */
export function reviewsKept(w: Ways, now = Date.now()): { done: number; of: number } {
  const today = lagosDay(now), weeks = Object.entries(w.reviews).filter(([, r]) => r.at).map(([k]) => k).sort(), last = weekdayOf(today) >= 5 || weekdayOf(today) === 0 ? mondayOf(today) : add(mondayOf(today), -7);
  if (!weeks.length) return { done: 0, of: 0 };
  let of = 0, done = 0;
  for (let m = weeks.at(-1)! > last ? weeks.at(-1)! : last; m >= weeks[0] && of < 8; m = add(m, -7)) { of++; if (weeks.includes(m)) done++; }
  return { done, of };
}
/** The monthly money hour belongs to the first Friday of a month. */
export const isMoneyWeek = (monday: string) => Number(add(monday, 4).slice(8)) <= 7;
