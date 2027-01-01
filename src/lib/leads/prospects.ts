// Module 3: businesses he has found but not spoken to yet. They aren't leads: a business becomes a lead card only once
// someone there has answered. No secrets and no internet here, so the practice page takes the same steps.
//
// Only what a business shows in public belongs in this list. Phone numbers and email addresses are turned away until the person gives one.
import { randomUUID } from './id.ts';
import { ON_SIDE, isPathway, type Pathway } from '../../content/pathways.ts';
import { LIMITS, isReach, type Reach, type Step } from '../../content/prospects.ts';
import { add } from './days.ts';
import { Refused, dateText, isDay } from './deal.ts';
import { lagosDay } from './score.ts';
import type { Lead } from './types.ts';

export interface Prospect {
  id: string;
  /** Which side it is on. One from before Jan 1, 2027 has none until he chooses. */
  path?: Pathway;
  name: string; trade?: string; area?: string;
  /** The public page it was found on, or where he saw it. */
  page?: string;
  /** One true thing he saw there. */
  saw?: string;
  checked: string; stage: Step;
  reach?: Reach; /** Who introduces him, or which event. */ by?: string;
  /** The day he will do the next thing. */
  next?: string;
  met?: { on: string; how: Reach }; /** The one reminder. */ again?: string;
  /** The last day anything changed. It is cleared some time after that. */
  touched: string;
}
export interface Prospects { list: Prospect[]; /** By day: how many businesses he contacted, and how many answered. Kept after a business is cleared. */ days: Record<string, Tally> }
/** One day's counts: all together, and each side by itself. Days from before Jan 1, 2027 have no sides. */
export type Tally = Partial<Record<'met' | 'answered' | `${Pathway}_met` | `${Pathway}_answered`, number>>;
type Doc = Record<string, any>;
type Body = Record<string, any>;

export const prospectsOf = (doc?: Doc): Prospects => ({ list: (doc?.list ?? []) as Prospect[], days: doc?.days ?? {} });

// ---------- is it here already ----------

const plain = (v = '') => v.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
/** A web address as something to open, or nothing when it's only words. */
export function linkOf(page = ''): string | undefined {
  const v = page.trim();
  if (!v || /\s/.test(v)) return undefined;
  try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return /^https?:$/.test(u.protocol) && /^[^.]+(\.[^.]+)+$/.test(u.hostname) && !u.username ? u.href : undefined; } catch { return undefined; }
}
const pageKey = (page?: string) => { const link = linkOf(page); if (!link) return ''; const u = new URL(link); return `${u.hostname.replace(/^(www|m)\./, '')}${u.pathname.replace(/\/+$/, '')}`.toLowerCase(); };
/** A business that is known already, from this list or from the lead cards. */
export interface Known { name?: string; page?: string; person?: string; stop?: boolean }
export const cardsOf = (leads: Pick<Lead, 'name' | 'business' | 'stage'>[]): Known[] => leads.filter((l) => l.business?.name || l.business?.website).map((l) => ({ name: l.business.name, page: l.business.website, person: l.name, stop: l.stage === 'stop' }));
export const isSame = (a: { name?: string; page?: string }, b: { name?: string; page?: string }) => Boolean((plain(a.name) && plain(a.name) === plain(b.name)) || (pageKey(a.page) && pageKey(a.page) === pageKey(b.page)));
/** Why a business can't be added again, or nothing. */
export function knownAs(row: { name?: string; page?: string }, list: Prospect[], cards: Known[], side?: Pathway): string | undefined {
  const card = cards.find((c) => isSame(row, c));
  if (card) return card.stop ? `${row.name} asked you to stop, so leave them out.` : `${row.name} is under Leads already, on ${card.person}’s card.`;
  const here = list.find((p) => isSame(row, p));
  return here && (here.stage === 'stop' ? `${row.name} asked you to stop, so leave them out.` : `${row.name} is ${here.path && side && here.path !== side ? `under Prospects already, ${ON_SIDE[here.path]}` : 'on this list already'}.`);
}

// ---------- what he types ----------

const text = (v: unknown, most: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, most) : '');
const PRIVATE = /(?:\+|\b)\d(?:[\s().-]*\d){8,}|[^\s@]+@[^\s@]+\.[^\s@]{2,}/;
const PERSONAL = /^(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me)$/;
function read(b: Body): Pick<Prospect, 'name' | 'trade' | 'area' | 'page' | 'saw'> {
  const p = { name: text(b.name, 100), trade: text(b.trade, 60), area: text(b.area, 80), page: text(b.page, 300), saw: text(b.saw, 300) };
  if (!p.name) throw new Refused('Write the name of the business.');
  const link = linkOf(p.page);
  if ([p.name, p.trade, p.area, p.saw, ...(link ? [] : [p.page])].some((v) => PRIVATE.test(v)) || (link && PERSONAL.test(new URL(link).hostname))) throw new Refused('Leave out phone numbers and email addresses. They go on a lead card, once the person has given them to you.');
  return p;
}
const set = (p: Prospect, c: Record<string, unknown>) => { for (const [k, v] of Object.entries(c)) if (v === '' || v === undefined) delete (p as any)[k]; else (p as any)[k] = v; };
export const COLUMNS = ['name', 'trade', 'area', 'page', 'saw'] as const;
/** Lines like "Business | Trade | Area | Page | One true thing you saw". */
export const linesOf = (many: string): Body[] => many.split('\n').filter((l) => l.replace(/[|\s]/g, '')).map((l) => { const [name, trade, area, page, ...saw] = l.split('|').map((x) => x.trim()); return { name, trade, area, page, saw: saw.join(' ') }; });

const listOf = (d: Doc) => (d.list ??= []) as Prospect[];
const find = (d: Doc, id: unknown) => { const p = listOf(d).find((x) => x.id === id); if (!p) throw new Refused('That business isn’t on the list any more.'); return p; };
const count = (d: Doc, on: string, what: 'met' | 'answered', n: number, path?: Pathway) => { const all = (d.days ??= {}), day = (all[on] ??= {}) as Tally; for (const k of [what, ...(path ? [`${path}_${what}` as const] : [])]) { day[k] = Math.max(0, (day[k] ?? 0) + n); if (!day[k]) delete day[k]; } if (!Object.keys(day).length) delete all[on]; };
const past = (v: unknown, today: string) => { const on = v ?? today; if (!isDay(on)) throw new Refused('Please choose the day.'); if (on > today) throw new Refused('That day has not come yet.'); return on; };
const future = (v: unknown, today: string) => { if (!isDay(v) || v < today) throw new Refused('Choose the day you’ll do it, so it isn’t forgotten.'); return v; };

export const PROSPECT_ACTIONS: Record<string, (b: Body, now: number) => { doc: string; change: (doc: Doc) => void }> = {
  /** One business, or several pasted at once. "cards": the lead cards' businesses, which the website adds itself. */
  prospectAdd(b, now) {
    const today = lagosDay(now), several = typeof b.many === 'string' && Boolean(b.many.trim()), rows = several ? linesOf(b.many) : [b], cards = (Array.isArray(b.cards) ? b.cards : []) as Known[], path = isPathway(b.path) ? b.path : undefined;
    if (rows.length > LIMITS.paste) throw new Refused(`That’s more than ${LIMITS.paste}. Paste them in two parts.`);
    const made = rows.map((r, i) => { try { return read(r); } catch (e) { throw several && e instanceof Refused ? new Refused(`Line ${i + 1}: ${e.message}`) : e; } });
    return { doc: 'prospects', change: (d) => {
      const list = listOf(d);
      let added = 0, why = '';
      for (const row of made) {
        const known = knownAs(row, list, cards, path);
        if (known) { why ||= known; continue; }
        if (list.filter((p) => p.path === path).length >= LIMITS.list) throw new Refused(`The list holds ${LIMITS.list}. Delete some you won’t contact.`);
        const p = { id: randomUUID(), ...(path && { path }), checked: today, stage: 'check', touched: today } as Prospect;
        set(p, row); list.push(p); added++;
      }
      if (!added) throw new Refused(several && made.length > 1 ? 'Every one of these is known already.' : why || 'There was nothing to add.');
    } };
  },
  prospectEdit(b, now) {
    const row = read(b), cards = (Array.isArray(b.cards) ? b.cards : []) as Known[];
    return { doc: 'prospects', change: (d) => { const p = find(d, b.id), known = knownAs(row, listOf(d).filter((x) => x !== p), cards); if (p.stage === 'stop') throw new Refused('They asked you to stop, so this stays as it is.'); if (known) throw new Refused(known); set(p, { ...row, touched: lagosDay(now) }); } };
  },
  /** Which side they are on: for older ones that have none, and for one that was added on the wrong side. */
  prospectSide(b) {
    const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).slice(0, LIMITS.list);
    if (!isPathway(b.path)) throw new Refused('Choose dental, or every other business.');
    return { doc: 'prospects', change: (d) => { let moved = 0; for (const p of listOf(d)) if (ids.includes(p.id)) { p.path = b.path; moved++; } if (!moved) throw new Refused('That business isn’t on the list any more.'); } };
  },
  /** He decided it fits, how he'll meet them, and when. */
  prospectChoose(b, now) {
    const today = lagosDay(now), next = future(b.next, today), by = text(b.by, 80);
    if (!isReach(b.reach)) throw new Refused('Choose how you’ll reach them.');
    if (PRIVATE.test(by)) throw new Refused('Write only a name here, without a number or an address.');
    return { doc: 'prospects', change: (d) => { const p = find(d, b.id); if (p.stage === 'stop') throw new Refused('They asked you to stop. Don’t contact them again.'); if (p.stage === 'contacted') throw new Refused('You’ve contacted them already.'); set(p, { stage: 'chosen', reach: b.reach, by, next, touched: today }); } };
  },
  /** He spoke to them. The next thing is their answer. */
  prospectMet(b, now) {
    const today = lagosDay(now), on = past(b.on, today);
    if (!isReach(b.how)) throw new Refused('Choose how you met them.');
    return { doc: 'prospects', change: (d) => { const p = find(d, b.id); if (p.stage === 'stop') throw new Refused('They asked you to stop. Don’t contact them again.'); if (p.met) throw new Refused('You’ve recorded that already.'); count(d, on, 'met', 1, p.path); set(p, { stage: 'contacted', met: { on, how: b.how }, reach: b.how, next: add(today, LIMITS.wait), touched: today }); } };
  },
  /** The one reminder. There is never a second. */
  prospectAgain(b, now) {
    const today = lagosDay(now);
    return { doc: 'prospects', change: (d) => { const p = find(d, b.id); if (p.stage !== 'contacted') throw new Refused('Record the first contact before a reminder.'); if (p.again) throw new Refused('You’ve reminded them once. Leave it there.'); set(p, { again: today, next: add(today, LIMITS.wait), touched: today }); } };
  },
  /** Pressed by mistake: back to where it was before he had contacted them. */
  prospectBack(b, now) {
    const today = lagosDay(now);
    return { doc: 'prospects', change: (d) => { const p = find(d, b.id); if (p.stage === 'contacted' && p.met) { count(d, p.met.on, 'met', -1, p.path); delete p.met; delete p.again; set(p, { stage: 'chosen', next: today, touched: today }); } else if (p.stage === 'chosen') { delete p.reach; delete p.by; delete p.next; set(p, { stage: 'check', touched: today }); } } };
  },
  /** They asked him to stop. Only the name and page stay, so nobody adds them again. */
  prospectStop(b, now) {
    return { doc: 'prospects', change: (d) => { const p = find(d, b.id); d.list = listOf(d).map((x) => (x === p ? { id: p.id, ...(p.path && { path: p.path }), name: p.name, ...(p.page && { page: p.page }), checked: p.checked, stage: 'stop', touched: lagosDay(now) } : x)); } };
  },
  prospectDrop(b) { return { doc: 'prospects', change: (d) => { d.list = listOf(d).filter((x) => x.id !== b.id); } }; },
};

// ---------- someone answered ----------

/** They answered, so they have a lead card now and leave this list. */
export const prospectAnswered = (id: unknown, now = Date.now()) => (d: Doc) => {
  const p = listOf(d).find((x) => x.id === id), today = lagosDay(now);
  if (!p) return;
  // Someone who came to him first, or whom he met without writing it down, was still contacted.
  if (!p.met) count(d, today, 'met', 1, p.path);
  count(d, today, 'answered', 1, p.path);
  d.list = listOf(d).filter((x) => x !== p);
};
/** What the lead card says about where they came from. */
export const storyOf = (p: Prospect) => [`From Prospects: ${p.name}${p.met ? `. First contact on ${dateText(p.met.on)}: ${{ intro: 'an introduction', visit: 'a visit', event: 'an event', email: 'an email', message: 'a message', group: 'a group you’re both in', known: 'a message to someone you know' }[p.met.how]}${p.by ? ` (${p.by})` : ''}` : ''}`, p.saw && `What you saw: ${p.saw}`, p.page && `Where: ${p.page}`].filter(Boolean).join('\n');

// ---------- what is due ----------

export const isOld = (p: Prospect, today: string) => p.stage !== 'stop' && add(p.touched, LIMITS.clear) < today && !(p.next && p.next >= today);
/** Takes out everything that has waited too long. Returns how many. */
export function clearOld(d: Doc, now = Date.now()): number {
  const today = lagosDay(now), before = listOf(d).length;
  d.list = listOf(d).filter((p) => !isOld(p, today));
  return before - d.list.length;
}
export const whatNext = (p: Prospect): string => (p.stage === 'chosen'
  ? { intro: `Ask ${p.by || 'your contact'} for the introduction`, visit: 'Visit them', event: `Look for them at ${p.by || 'the event'}`, email: 'Email the practice', message: 'Send them your first message', group: `Talk with them in ${p.by || 'the group'}`, known: 'Message them' }[p.reach ?? 'visit']
  : p.stage === 'contacted' ? (p.again ? 'No answer after a reminder. Delete it, or leave it to clear' : 'See if they’ve answered. You can remind them once') : p.stage === 'stop' ? 'Don’t contact them' : 'Decide if it fits, and how you’ll reach them');
export const dueProspects = (list: Prospect[], now = Date.now()) => { const today = lagosDay(now); return list.filter((p) => (p.stage === 'chosen' || p.stage === 'contacted') && p.next && p.next <= today).sort((a, b) => a.next!.localeCompare(b.next!)); };
/** How many he contacted and how many answered, from one day up to another. The last day isn't counted. With a side, only that side. */
export const prospectSums = (p: Prospects, from: string, to: string, side?: Pathway) => { const k = side ? `${side}_` as const : ''; return Object.entries(p.days).filter(([d]) => d >= from && d < to).reduce((n, [, x]) => ({ met: n.met + (x[`${k}met`] ?? 0), answered: n.answered + (x[`${k}answered`] ?? 0) }), { met: 0, answered: 0 }); };
/** Businesses that wait for him to say which side they are on. */
export const unsortedProspects = (list: Prospect[]) => list.filter((p) => !p.path && p.stage !== 'stop');
