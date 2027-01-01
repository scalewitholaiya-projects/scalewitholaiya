// The steps after the work, Module 7: a written yes, a year in review and who sent whom. None of them sends anything.
import { KINDS, PLACES, POINTS } from '../../content/results.ts';
import { FREE_AUDIT } from '../../content/sales.ts';
import { iso, log, refresh } from './card.ts';
import { Refused, dateText, isDay } from './deal.ts';
import { boughtList, boughtText, proofMissing, proofState, yearsOf } from './results-plan.ts';
import { lagosDay } from './score.ts';
import type { Lead, Place, Proof, SentBy, YearReview } from './types.ts';

type Body = Record<string, any>;
const text = (v: unknown, most = 400) => (typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, most) : '');
const past = (v: unknown, what: string, today: string) => { if (!isDay(v)) throw new Refused(`Please choose a date for ${what}.`); if (v > today) throw new Refused('That day has not come yet.'); return v; };
const find = (lead: Lead, id: unknown): Proof => { const p = lead.proofs?.find((x) => x.id === id); if (!p) throw new Refused('That record is no longer there.'); return p; };
const what = (p: Proof) => (p.kind === 'story' ? 'client story' : 'review');

/** Their only work with us was the free audit, so everything they say is about that one, and the page must say it was free. */
const onlyFree = (lead: Lead) => { const had = boughtList(lead); return had.length === 1 && had[0] === FREE_AUDIT; };
type Step = (lead: Lead, b: Body, now: number) => void;
export const RESULT_ACTIONS: Record<string, Step> = {
  proofNew(lead, b, now) {
    if (!['review', 'story'].includes(b.kind)) throw new Refused('Choose a review or a client story.');
    if ((lead.proofs ?? []).length >= 20) throw new Refused('This card holds 20 of these already.');
    (lead.proofs ??= []).push({ id: crypto.randomUUID().slice(0, 12), kind: b.kind, madeAt: iso(now), words: '', name: lead.name, ...(lead.business.name && { business: lead.business.name }), where: [], ...(onlyFree(lead) && { bought: FREE_AUDIT }), year: lagosDay(now).slice(0, 4) });
  },
  /** Their yes is for these exact words. A change after it needs a new yes. */
  proofSet(lead, b, now) {
    const p = find(lead, b.proof), state = proofState(p), set: Body = b.set ?? {}, was = JSON.stringify(p);
    if (['down', 'gone'].includes(state)) throw new Refused('They asked you to stop showing this, so it stays as it is.');
    const next: Proof = structuredClone(p), put = (o: Body, k: string, v: unknown) => { if (v) o[k] = v; else delete o[k]; };
    if ('words' in set) next.words = text(set.words, 2000);
    if ('name' in set) next.name = text(set.name, 80);
    for (const [k, most] of [['business', 120], ['picture', 200], ['bought', 120], ['got', 200]] as const) if (k in set) put(next, k, text(set[k], most));
    if (onlyFree(lead) && next.bought !== FREE_AUDIT) throw new Refused(`This practice had only the free audit, so what they bought stays “${FREE_AUDIT}”. Every visitor has to see that it was free.`);
    if ('year' in set) { if (set.year && !/^20\d\d$/.test(String(set.year))) throw new Refused('Write the year with four numbers.'); put(next, 'year', String(set.year || '')); }
    if ('where' in set) next.where = (Object.keys(PLACES) as Place[]).filter((k) => Array.isArray(set.where) && set.where.includes(k));
    if (set.story && p.kind === 'story') { const s: Body = { ...next.story }; for (const { key } of POINTS) if (key in set.story) put(s, key, text(set.story[key], 1200)); next.story = s; }
    if (JSON.stringify(next) === was) return;
    if ((p.yes || p.asked) && !b.sure) throw new Refused(p.yes ? 'They said yes to exactly what is here. Press “Change it, and ask again” first.' : 'You asked them about exactly these words. Press “Change it, and ask again” first.');
    if (p.shown) throw new Refused('This one is on your website. Take it off there first, then change it and ask again.');
    delete next.yes; delete next.asked; delete next.no;
    if (p.yes) log(lead, 'change', `Changed the ${what(p)} they had said yes to, so it needs a new yes`, iso(now));
    lead.proofs![lead.proofs!.indexOf(p)] = next;
  },
  proofAsked(lead, b, now) {
    const p = find(lead, b.proof);
    if (b.undo) { if (p.yes) throw new Refused('Their yes is on record.'); delete p.asked; return; }
    const missing = proofMissing(p);
    if (missing.length) throw new Refused(`Still to write: ${missing.join(', ')}.`);
    p.asked = past(b.on || lagosDay(now), 'the day you asked', lagosDay(now)); delete p.no;
    log(lead, 'message', `Asked if you may show their ${what(p)}`, iso(now));
  },
  /** Only a written yes counts, and only with a note of where it is kept. */
  proofYes(lead, b, now) {
    const p = find(lead, b.proof), missing = proofMissing(p), words = text(b.words, 500), kept = text(b.kept, 200);
    if (p.down) throw new Refused('They asked you to stop showing this.');
    if (missing.length) throw new Refused(`Still to write: ${missing.join(', ')}. Their yes is for all of it.`);
    if (!words) throw new Refused('Write what they said, word for word.');
    if (!kept) throw new Refused('Write where their yes is, so you can show it later. For example, your email of that day.');
    p.yes = { on: past(b.on, 'their yes', lagosDay(now)), words, kept }; p.asked ??= p.yes.on; delete p.no;
    log(lead, 'reply', `They said yes in writing to showing their ${what(p)}, about ${boughtText(p)}, on ${p.where.map((w) => PLACES[w].name.toLowerCase().replace('your ', 'the ')).join(' and ')}. Kept in: ${kept}`, iso(now));
  },
  proofNo(lead, b, now) {
    const p = find(lead, b.proof);
    if (p.yes) throw new Refused('Their yes is on record. If they changed their mind, press “They want it down”.');
    p.no = past(b.on || lagosDay(now), 'their answer', lagosDay(now));
    log(lead, 'reply', `They’d rather you didn’t show their ${what(p)}. Don’t ask again`, iso(now));
  },
  proofDown(lead, b, now) {
    const p = find(lead, b.proof), today = lagosDay(now);
    if (!p.yes) throw new Refused('There is no yes to take back.');
    if (b.done) { if (!p.down) throw new Refused('Write the day they asked first.'); if (p.shown) throw new Refused('It’s still on your website. Take it off there first.'); p.down.done = past(b.done, 'the day it was gone', today); log(lead, 'change', `Their ${what(p)} is gone from everywhere you showed it`, iso(now)); return; }
    p.down = { on: past(b.on || today, 'the day they asked', today) };
    log(lead, 'reply', `They changed their mind about their ${what(p)}. Take it down everywhere`, iso(now));
  },
  /** A record with a yes on it is proof, so it stays. */
  proofDrop(lead, b) {
    const p = find(lead, b.proof);
    if (p.yes || p.down) throw new Refused('This holds a written yes, so its record stays.');
    lead.proofs = lead.proofs!.filter((x) => x !== p);
  },
  /** It went on the website's review wall, or came off it. The page itself does that part. */
  proofShown(lead, b, now) {
    const p = find(lead, b.proof);
    if (!b.review) { delete p.shown; log(lead, 'change', 'Took their review off your website', iso(now)); return; }
    if (proofState(p) !== 'yes' || !p.where.includes('site')) throw new Refused('They haven’t said yes in writing to showing this on your website.');
    p.shown = text(b.review, 80);
    log(lead, 'change', 'Put their review on your website', iso(now));
  },

  year(lead, b, now) {
    const today = lagosDay(now), y = yearsOf(lead, today).find((x) => x.project.sale.sale === b.sale && x.k === b.k);
    if (!y) throw new Refused('That year isn’t on this card.');
    const old = lead.years?.find((x) => x.sale === b.sale && x.k === b.k), row: YearReview = { ...(old ?? { sale: b.sale, k: b.k }) }, set: Body = b.set ?? {};
    if ('now' in set) { if (set.now === '' || set.now === null) delete row.now; else { const v = Number(set.now); if (!Number.isFinite(v) || v < 0 || v > 1e9) throw new Refused('Please check that number.'); row.now = v; } }
    for (const k of ['changed', 'didnt', 'next'] as const) if (k in set) { const v = text(set[k], 1000); if (v) row[k] = v; else delete row[k]; }
    if ('sent' in b) { if (b.sent) { row.sent = past(b.sent, 'that', today); if (!old?.sent) log(lead, 'message', `Sent their year in review, for the year up to ${dateText(y.due)}`, iso(now)); } else delete row.sent; }
    if (old) lead.years![lead.years!.indexOf(old)] = row; else (lead.years ??= []).push(row);
  },

  /** Who sent this person. No fee and no discount is ever written here. */
  sentBy(lead, b, now) {
    if (b.drop) { if (lead.sentBy) log(lead, 'change', `Took out who sent them`, iso(now)); delete lead.sentBy; return; }
    const name = text(b.name, 80), old = lead.sentBy;
    if (!name) throw new Refused('Write who sent them.');
    if (!Object.hasOwn(KINDS, b.kind ?? '')) throw new Refused('Choose how you know that person.');
    if (b.card === lead.id) throw new Refused('Nobody sends themselves. Choose another card.');
    const row: SentBy = { name, kind: b.kind, ...(text(b.card, 80) && { card: text(b.card, 80) }), ...(b.named === true && { named: true }), ...(old?.name === name && old.thanked && { thanked: old.thanked }) };
    lead.sentBy = row;
    if (old?.name !== name) log(lead, 'change', `${name} sent them to you`, iso(now));
  },
  sentThanks(lead, b, now) {
    if (!lead.sentBy) throw new Refused('Write who sent them first.');
    if (b.undo) { delete lead.sentBy.thanked; return; }
    lead.sentBy.thanked = past(b.on || lagosDay(now), 'the day you thanked them', lagosDay(now));
    log(lead, 'change', `Thanked ${lead.sentBy.name} for sending them`, iso(now));
  },
  sentNamed(lead, b) {
    if (!lead.sentBy) throw new Refused('Write who sent them first.');
    if (b.named) lead.sentBy.named = true; else delete lead.sentBy.named;
  },
};
/** Runs one step on what comes after the work. It never sends anything. */
export function resultStep(lead: Lead, action: string, b: Body, now = Date.now()): void {
  RESULT_ACTIONS[action](lead, b, now);
  refresh(lead, now);
}
