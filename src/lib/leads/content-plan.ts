// Module 2: the content list, and who said yes to being filmed. What he can press, and what is kept. No secrets and no internet here.
import { randomUUID } from './id.ts';
import { DOWN_DAYS, KINDS, SHOWS, STAGES, START_HERE, TOOL_WORDS, WEEKS, type Kind, type Planned, type Shows, type Stage, type Week } from '../../content/calendar.ts';
import { isPublic, openTool, type ToolId } from '../../content/tool-state.ts';
import { add, mondayOf } from './days.ts';
import { Refused, isDay } from './deal.ts';
import { lagosDay } from './score.ts';
import type { Lead } from './types.ts';

/** What he changed on one post. Everything he didn't touch follows the plan. */
interface Change { title?: string; words?: string; on?: string; stage?: Stage; /** The day it went out. */ out?: string; /** Whose interview it is. */ who?: string; gone?: boolean }
export interface Post { id: string; week: string; on: string; kind: Kind; title: string; words: string; stage: Stage; out?: string; who?: string; mine: boolean }
export interface PostWeek { monday: string; tool?: ToolId; /** He chose it, because the plan leaves this week open. */ chosen: boolean; about?: string; film?: string; min?: number; /** Some of the plan's own posts were removed, and can come back. */ gone: boolean; posts: Post[] }
/** Someone who said yes to being filmed. "seen": the day they saw the finished video and were happy. "ask": the day they asked for it to come down. */
export interface Filmed { id: string; name: string; business?: string; on: string; shows: Shows[]; seen?: string; ask?: string; down?: string }
export interface Content { weeks: PostWeek[]; filmed: Filmed[] }
type Docs = Record<string, Record<string, any>>;

const isTool = (v: unknown): v is ToolId => typeof v === 'string' && Object.hasOwn(TOOL_WORDS, v);
const idOf = (monday: string, i: number) => `${monday}_${i + 1}`;
const wordsOf = (p: Planned, tool?: ToolId) => (p.words === 'start' ? START_HERE : p.words && tool ? TOOL_WORDS[tool][p.words] : '');
/** A made-up post of his own, kept whole. */
interface Own { id: string; week: string; on: string; kind: Kind; title: string }

export function contentOf(docs: Docs): Content {
  const changes = (docs.content?.posts ?? {}) as Record<string, Change>, tools = (docs.content?.tools ?? {}) as Record<string, ToolId>, own = (docs.content?.own ?? []) as Own[];
  const planned = new Map(WEEKS.map((w) => [w.monday, w])), mondays = [...new Set([...planned.keys(), ...own.map((o) => o.week)])].sort();
  const post = (id: string, week: string, on: string, kind: Kind, title: string, words: string, mine: boolean): Post | undefined => {
    const c = changes[id] ?? {};
    return c.gone ? undefined : { id, week, on: c.on ?? on, kind, title: c.title ?? title, words: c.words ?? words, stage: c.stage ?? 'todo', ...(c.out && { out: c.out }), ...(c.who && { who: c.who }), mine };
  };
  return {
    weeks: mondays.map((monday): PostWeek => {
      const w: Week | undefined = planned.get(monday), chosen = !w?.tool && isTool(tools[monday]), tool = w?.tool ?? (chosen ? tools[monday] : undefined);
      const posts = [...(w?.posts ?? []).map((p, i) => post(idOf(monday, i), monday, add(monday, p.day), p.kind, p.title, wordsOf(p, tool), false)), ...own.filter((o) => o.week === monday).map((o) => post(o.id, monday, o.on, o.kind, o.title, '', true))];
      return { monday, ...(tool && { tool }), chosen, ...(w?.about && { about: w.about }), ...(w && { film: w.film, min: w.min }), gone: (w?.posts ?? []).some((_, i) => changes[idOf(monday, i)]?.gone), posts: posts.filter((p): p is Post => Boolean(p)).sort((a, b) => a.on.localeCompare(b.on)) };
    }),
    filmed: [...((docs.filmed?.list ?? []) as Filmed[])].sort((a, b) => b.on.localeCompare(a.on)),
  };
}

/** The free tool that stands first on the website this week. A week about a tool on hold leads to the one that takes its place. Nothing means the usual order. */
export function toolOfWeek(docs: Docs, now = Date.now()): ToolId | undefined {
  const monday = mondayOf(lagosDay(now)), w = WEEKS.find((x) => x.monday === monday), chosen = docs.content?.tools?.[monday];
  const tool = w?.tool ?? (isTool(chosen) ? chosen : undefined);
  return tool && openTool(tool);
}
/** The week to open first: this one, or the next one that has a plan. */
export const weekToShow = (c: Content, now = Date.now()) => { const monday = mondayOf(lagosDay(now)); return (c.weeks.find((w) => w.monday >= monday) ?? c.weeks.at(-1))?.monday ?? monday; };
/** People whose interview may go out: they signed, they've seen it, and they haven't asked for it to come down. */
export const mayGoOut = (filmed: Filmed[]) => filmed.filter((f) => f.seen && !f.ask);
/** How many people opened a tool in a week, and how many finished. From the lead cards, without the older list. */
export function peopleIn(leads: Lead[], tool: ToolId, monday: string) {
  const till = add(monday, 7), inWeek = (t?: string) => { if (!t) return false; const d = lagosDay(t); return d >= monday && d < till; }, used = leads.filter((l) => !l.imported && l.tools?.[tool]);
  return { started: used.filter((l) => inWeek(l.tools[tool]!.startedAt)).length, finished: used.filter((l) => inWeek(l.tools[tool]!.finishedAt)).length };
}
/** Videos someone asked to have taken down, with the last day he promised. */
export const toTakeDown = (filmed: Filmed[]) => filmed.filter((f) => f.ask && !f.down).map((f) => ({ ...f, by: add(f.ask!, DOWN_DAYS) })).sort((a, b) => a.by.localeCompare(b.by));

type Body = Record<string, any>;
interface Step { doc: string; change: (doc: Record<string, any>) => void }
const text = (v: unknown, most: number) => (typeof v === 'string' ? v.trim().replace(/[ \t]+/g, ' ').slice(0, most) : '');
const list = (d: Record<string, any>) => (d.list ??= []) as any[];
const knownPost = (b: Body) => { const id = text(b.id, 80); if (!/^[\w-]+$/.test(id)) throw new Refused('Open the page again, please.'); return id; };
const day = (v: unknown, now: number, why: string) => { if (!isDay(v)) throw new Refused(why); if (v > lagosDay(now)) throw new Refused('That day has not come yet.'); return v; };
const one = (d: Record<string, any>, id: unknown): Filmed => { const f = list(d).find((x) => x.id === id); if (!f) throw new Refused('That person isn’t on the list any more.'); return f; };

export const CONTENT_ACTIONS: Record<string, (b: Body, now: number) => Step> = {
  /** A title, the words or the day. An empty box goes back to the plan's own. */
  postSave(b) {
    const id = knownPost(b), title = text(b.title, 160), words = typeof b.words === 'string' ? b.words.trim().slice(0, 3000) : undefined;
    if (b.on !== undefined && !isDay(b.on)) throw new Refused('Please choose the day.');
    return { doc: 'content', change: (d) => { const c: Change = ((d.posts ??= {})[id] ??= {}); if (b.title !== undefined) { if (title) c.title = title; else delete c.title; } if (words !== undefined) { if (words) c.words = words; else delete c.words; } if (b.on !== undefined) c.on = b.on; } };
  },
  /** A street interview goes out only with the person it belongs to. The page offers only people who signed and have seen it. */
  postStage(b, now) {
    const id = knownPost(b), stage = b.stage as Stage, out = b.out ? day(b.out, now, 'Please choose the day it went out.') : lagosDay(now), who = text(b.who, 80);
    if (!Object.hasOwn(STAGES, stage ?? '')) throw new Refused('Please choose from the list.');
    return { doc: 'content', change: (d) => {
      const c: Change = ((d.posts ??= {})[id] ??= {}); if (who) c.who = who;
      const kind = contentOf({ content: d }).weeks.flatMap((w) => w.posts).find((p) => p.id === id)?.kind;
      if (!kind) throw new Refused('That post isn’t on the list any more.');
      if (stage === 'posted' && kind === 'street' && !c.who) throw new Refused('Choose whose interview it is first. Record their written yes under Interviews.');
      c.stage = stage; if (stage === 'posted') c.out = out; else delete c.out;
    } };
  },
  postAdd(b) {
    const kind = b.kind as Kind, title = text(b.title, 160);
    if (!title) throw new Refused('Write what the post is about.');
    if (!Object.hasOwn(KINDS, kind ?? '') || !isDay(b.on)) throw new Refused('Please choose the kind and the day.');
    const o: Own = { id: `own-${randomUUID()}`, week: mondayOf(b.on), on: b.on, kind, title };
    return { doc: 'content', change: (d) => { const own = (d.own ??= []) as Own[]; if (own.length >= 1000) throw new Refused('The list is full. Delete some old posts first.'); own.push(o); } };
  },
  /** One from the plan can come back with postBack. One of his own is gone. */
  postDrop(b) { const id = knownPost(b); return { doc: 'content', change: (d) => { if (id.startsWith('own-')) { d.own = (d.own ?? []).filter((o: Own) => o.id !== id); if (d.posts) delete d.posts[id]; } else ((d.posts ??= {})[id] ??= {}).gone = true; } }; },
  postBack(b) { const monday = b.week; if (!isDay(monday)) throw new Refused('Please choose a week.'); return { doc: 'content', change: (d) => { for (const [id, c] of Object.entries((d.posts ?? {}) as Record<string, Change>)) if (id.startsWith(`${monday}_`)) delete c.gone; } }; },
  /** The tool for a week the plan leaves open. It also stands first on the website that week. */
  weekTool(b) {
    const monday = b.week, tool = b.tool;
    if (!isDay(monday) || mondayOf(monday) !== monday) throw new Refused('Please choose a week.');
    if (WEEKS.find((w) => w.monday === monday)?.tool) throw new Refused('This week already has its tool.');
    if (tool && !(isTool(tool) && isPublic(tool))) throw new Refused('Please choose from the list.');
    return { doc: 'content', change: (d) => { const t = (d.tools ??= {}); if (tool) t[monday] = tool; else delete t[monday]; } };
  },

  /** Only after they signed the form. The form itself stays with him, on paper or as a picture in his own Drive. */
  filmedAdd(b, now) {
    const name = text(b.name, 80), business = text(b.business, 120), on = day(b.on, now, 'Please choose the day they signed.'), shows = (Object.keys(SHOWS) as Shows[]).filter((k) => Array.isArray(b.shows) && b.shows.includes(k));
    if (!name) throw new Refused('Write their name.');
    if (!b.signed) throw new Refused('Tick that they signed the form. Without it, the video can’t go out.');
    const f: Filmed = { id: randomUUID(), name, ...(business && { business }), on, shows };
    return { doc: 'filmed', change: (d) => { if (list(d).length >= 1000) throw new Refused('The list is full.'); list(d).push(f); } };
  },
  filmedSeen(b, now) { return { doc: 'filmed', change: (d) => { const f = one(d, b.id); if (f.seen) delete f.seen; else f.seen = lagosDay(now); } }; },
  /** They changed their mind. He has a week, as the form promises. */
  filmedAsk(b, now) { return { doc: 'filmed', change: (d) => { const f = one(d, b.id); if (f.ask) { delete f.ask; delete f.down; } else f.ask = lagosDay(now); } }; },
  filmedDown(b, now) { return { doc: 'filmed', change: (d) => { const f = one(d, b.id); if (!f.ask) throw new Refused('They haven’t asked for that.'); f.down = lagosDay(now); } }; },
  filmedDrop(b) { return { doc: 'filmed', change: (d) => { d.list = list(d).filter((x) => x.id !== b.id); } }; },
};
