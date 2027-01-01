// After the work, Module 7: whose year is up, what each client lets him show, their stories and who sent whom.
// Nothing here changes a card, and there are no secrets or internet, so the practice page and the morning email work it out the same way.
import type { Block } from '../../content/papers.ts';
import { HONEST, THANKS, POINTS, WAS_FREE, askMessage, yearMessage } from '../../content/results.ts';
import { FREE_AUDIT, isFree } from '../../content/sales.ts';
import { caresOf } from './care-plan.ts';
import { dateText, saleName } from './deal.ts';
import { plusMonths } from './invoice.ts';
import { DAY, lagosDay } from './score.ts';
import type { Lead, Proof, SentBy, YearReview } from './types.ts';
import { nameOf, onCare, projectsOf, type Project } from './work-plan.ts';

const add = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const apart = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
const lines = (t?: string) => (t ?? '').split('\n').map((x) => x.replace(/^[-•]\s*/, '').trim()).filter(Boolean);
export const firstOf = (name: string) => name.split(/\s+/)[0];

// ---------- the year in review ----------

/** It can be written this many days before the year is up. */
const EARLY = 14;
export interface Year { lead: Lead; project: Project; k: number; from: string; due: string; own: Partial<YearReview>; care: boolean; what: string; before?: number; now?: number; changed: string[]; mine: boolean }
/** The year that is nearly up or already up on each finished build. One that was sent stays until the next one comes near. */
export function yearsOf(lead: Lead, today: string): Year[] {
  return projectsOf(lead).flatMap((project) => {
    const from = project.work.dates.handover?.done;
    if (!from || (lead.stage === 'stop')) return [];
    let k = 1;
    while (k < 50 && add(plusMonths(from, 12 * (k + 1)), -EARLY) <= today) k++;
    const own: Partial<YearReview> = lead.years?.find((y) => y.sale === project.sale.sale && y.k === k) ?? {}, due = plusMonths(from, 12 * k), start = plusMonths(from, 12 * (k - 1));
    const log = caresOf(lead).flatMap((c) => c.care.log).filter((e) => e.kind === 'improve' && e.on >= start && e.on <= due).sort((a, b) => b.on.localeCompare(a.on)).slice(0, 3).reverse().map((e) => e.what);
    // The newest count there is: what he typed here, then the last monthly report, then what the project had after 30 days.
    const count = caresOf(lead).flatMap((c) => c.care.months).filter((x) => x.number !== undefined).sort((a, b) => b.k - a.k)[0]?.number, n = project.work.number;
    const now = own.now ?? count ?? n.now, changed = own.changed !== undefined ? lines(own.changed) : log;
    return [{ lead, project, k, from: start, due, own, care: onCare(lead), what: n.what || 'Your number', ...(n.before !== undefined && { before: n.before }), ...(now !== undefined && { now }), changed, mine: own.changed !== undefined }];
  });
}
export const YEAR_STATES = { sent: 'Sent', due: 'Due now', soon: 'Coming up', later: 'Not yet' } as const;
export const yearState = (y: Year, today: string): keyof typeof YEAR_STATES => (y.own.sent ? 'sent' : y.due <= today ? 'due' : add(y.due, -EARLY) <= today ? 'soon' : 'later');
export const yearMissing = (y: Year): string[] => [...(y.before === undefined ? ['their first number, in the project'] : []), ...(y.now === undefined ? ['their number today'] : []), ...(!y.changed.length ? ['what changed'] : []), ...(!y.own.didnt ? ['what didn’t work'] : []), ...(y.care && !y.own.next ? ['one thing for next year'] : [])];
const n = (v?: number) => (v === undefined ? 'Not counted' : v.toLocaleString('en-US'));
export const yearWords = (y: Year) => yearMessage({ first: firstOf(y.lead.name), ...(y.before !== undefined && { before: n(y.before) }), ...(y.now !== undefined && { now: n(y.now) }), changed: y.changed, ...(y.own.didnt && { didnt: y.own.didnt }), page: y.care });
/** One page, in the same pieces as every other paper. An empty part says so, and nothing is guessed. */
export function yearBlocks(y: Year): Block[] {
  const h = (text: string): Block => ({ t: 'h2', text }), p = (text: string): Block => ({ t: 'p', text });
  return [
    h('Your number'), { t: 'table', cols: [7.2, 4.8, 4.8], head: true, rows: [['What we count', 'When we began', 'Today'], [y.what, n(y.before), n(y.now)]] },
    h('What changed this year'), ...(y.changed.length ? [{ t: 'ul', items: y.changed } as Block] : [p('Still to write.')]),
    h('What didn’t work'), p(y.own.didnt || 'Still to write.'),
    h('One thing for next year'), p(y.own.next || 'Still to write.'),
    h('Thank you'), p(THANKS), p('Ismail'),
  ];
}

// ---------- a written yes ----------

export type ProofState = 'draft' | 'asked' | 'yes' | 'no' | 'down' | 'gone';
export const PROOF_STATES: Record<ProofState, string> = { draft: 'Not asked yet', asked: 'Waiting for their yes', yes: 'They said yes', no: 'They said no', down: 'Take it down', gone: 'Taken down' };
export const proofState = (p: Proof): ProofState => (p.down ? (p.down.done ? 'gone' : 'down') : p.yes ? 'yes' : p.no ? 'no' : p.asked ? 'asked' : 'draft');
/** He gives himself a week to take something down. */
export const DOWN_DAYS = 7;
export const proofMissing = (p: Proof): string[] => [
  ...(!p.words ? [p.kind === 'story' ? 'two sentences from them' : 'their exact words'] : []), ...(!p.name ? ['the name they want shown'] : []), ...(!p.where.length ? ['where it may be shown'] : []), ...(!p.bought ? ['what they bought'] : []), ...(!p.year ? ['the year'] : []),
  ...(p.kind === 'story' ? POINTS.filter((x) => !p.story?.[x.key]).map((x) => x.name.charAt(0).toLowerCase() + x.name.slice(1)) : []),
];
/** "The Never-Closed Front Desk, 2027", so nobody thinks an old review is about something else. */
export const boughtText = (p: Pick<Proof, 'bought' | 'year'>) => [p.bought, p.year].filter(Boolean).join(', ');
/** It is about a free audit. Nobody can take that out of what visitors read. */
export const wasFree = (p: Pick<Proof, 'bought'>) => p.bought === FREE_AUDIT;
/** The line under their name on the website. A free extra is always said there. */
export const underName = (p: Proof) => [p.business, boughtText(p), wasFree(p) && WAS_FREE, p.got && `Also got from us: ${p.got.replace(/\.$/, '')}`].filter(Boolean).join('. ');
export const askWords = (lead: Lead, p: Proof) => askMessage({ first: firstOf(lead.name), words: p.words || '[their exact words]', name: p.name || '[name]', where: p.where, ...(p.business && { business: p.business }), ...(boughtText(p) && { bought: `${boughtText(p)}${wasFree(p) ? `. ${WAS_FREE}` : ''}` }), ...(p.picture && { picture: p.picture }) });
/** What they ticked in their signed agreement. An empty box means no, until they give a new yes. */
export function boxesOf(lead: Lead): { name: boolean; pictures: boolean; results: boolean; no: string; /** A free audit: its agreement asks for the results as numbers, and the video is their choice. */ free?: boolean; video?: boolean } | undefined {
  const signed = [...(lead.deal?.past ?? []), ...(lead.deal ? [lead.deal] : [])].flatMap((s) => s.papers ?? []).filter((r) => r.signed).at(-1);
  if (signed && 'video' in signed.signed!.ticks) return { name: Boolean(signed.signed!.ticks.name), pictures: false, results: true, video: Boolean(signed.signed!.ticks.video), free: true, no: signed.no };
  return signed && { name: Boolean(signed.signed!.ticks.name), pictures: Boolean(signed.signed!.ticks.pictures), results: Boolean(signed.signed!.ticks.results), no: signed.no };
}
/** Everything this client ever bought and paid for, newest first, for the box that says what a review is about. */
export const boughtList = (lead: Lead): string[] => [...new Set([...(lead.deal ? [lead.deal] : []), ...[...(lead.deal?.past ?? [])].reverse()].filter((s) => s.service && !s.lost && (s.wonAt || s.signedAt || s.agreedAt)).map((s) => saleName(s)))];
export function storyBlocks(p: Proof): Block[] {
  const s = p.story ?? {}, h = (text: string): Block => ({ t: 'h2', text }), t = (text?: string): Block => ({ t: 'p', text: text || 'Still to write.' });
  return [
    t(s.who), h('The problem'), t(s.problem), h('What we built'), ...(lines(s.built).length > 1 ? [{ t: 'ul', items: lines(s.built) } as Block] : [t(s.built)]),
    h('Their number'), { t: 'table', cols: [2.6, 7.4, 6.8], head: true, rows: [['', 'The number', 'How it was counted'], ['Before', s.before || 'Still to write', s.beforeHow || 'Still to write'], ['After', s.after || 'Still to write', s.afterHow || 'Still to write']] },
    h('What didn’t change'), t(s.same), { t: 'box', title: 'In their words', lines: [`“${p.words || 'Still to write.'}”`, [p.name, p.business].filter(Boolean).join(', ') || 'Name to add'] },
    ...(wasFree(p) ? [{ t: 'p', text: `**${WAS_FREE}.**` } as Block] : []), ...(p.got ? [{ t: 'p', text: `They also got this from us, beyond what they paid for: ${p.got}` } as Block] : []), { t: 'p', text: `**${HONEST}**` },
  ];
}
/** Free audits whose report day has passed, with no review written down yet. "late": the seven days in the agreement are over. */
export const reviewsDue = (leads: Lead[], now = Date.now()) => { const today = lagosDay(now); return leads.flatMap((lead) => (lead.stage === 'stop' ? [] : [...(lead.deal ? [lead.deal] : []), ...(lead.deal?.past ?? [])].filter((s) => isFree(s.service) && s.signedAt && !s.lost).filter(() => !(lead.proofs ?? []).some((p) => p.kind === 'review' && wasFree(p))).flatMap((s) => { const on = s.plan?.ready; return on && /^\d{4}-\d\d-\d\d$/.test(on) && on <= today ? [{ lead, on, late: add(on, 7) <= today }] : []; }))); };

// ---------- who sent whom ----------

export interface Sent { lead: Lead; by: SentBy; sender?: Lead; bought: boolean }
export const sentOf = (leads: Lead[]): Sent[] => leads.filter((l) => l.sentBy).map((lead) => ({ lead, by: lead.sentBy!, ...(leads.find((x) => x.id === lead.sentBy!.card) && { sender: leads.find((x) => x.id === lead.sentBy!.card)! }), bought: [lead.deal, ...(lead.deal?.past ?? [])].some((s) => s?.wonAt) })).sort((a, b) => b.lead.createdAt.localeCompare(a.lead.createdAt));
/** They came from a referral, and nobody wrote down whose. */
export const unknownSender = (leads: Lead[]) => leads.filter((l) => !l.sentBy && l.stage !== 'stop' && /referr|recommend/i.test(`${l.source?.first} ${l.source?.latest}`));

// ---------- what waits for him ----------

export type ResultTab = 'year' | 'reviews' | 'stories' | 'referrals';
export interface ResultLook { id: string; name: string; text: string; tab: ResultTab; now?: boolean }
export function resultLooks(leads: Lead[], now = Date.now()): ResultLook[] {
  const today = lagosDay(now), out: ResultLook[] = [];
  for (const lead of leads) {
    const say = (tab: ResultTab, text: string, urgent = false) => out.push({ id: lead.id, name: nameOf(lead), tab, text, ...(urgent && { now: true }) });
    for (const y of yearsOf(lead, today)) { const s = yearState(y, today); if (s === 'due') say('year', `Their year was up on ${dateText(y.due)}. Send ${y.care ? 'the one-page review' : 'one message'}`, true); else if (s === 'soon') say('year', `Their year is up on ${dateText(y.due)}`); }
    for (const p of lead.proofs ?? []) if (proofState(p) === 'down') { const by = add(p.down!.on, DOWN_DAYS); say(p.kind === 'story' ? 'stories' : 'reviews', `They asked you to stop showing their ${p.kind === 'story' ? 'story' : 'words'}. Take it down everywhere by ${dateText(by)}`, true); }
    if (lead.sentBy && !lead.sentBy.thanked) say('referrals', `${lead.sentBy.name} sent them. Say thank you`, apart(lagosDay(Date.parse(lead.createdAt)), today) >= 2);
  }
  for (const r of reviewsDue(leads, now)) out.push({ id: r.lead.id, name: nameOf(r.lead), tab: 'reviews', text: `Their free audit was due on ${dateText(r.on)}. ${r.late ? 'The seven days for their honest review are over, so ask once more' : 'Once you’ve gone through it with them, ask for their honest review'}`, now: true });
  return out;
}
/** For the morning email. */
export const resultNews = (leads: Lead[], now = Date.now()) => resultLooks(leads, now).filter((l) => l.now).map(({ id, name, text }) => ({ id, name, text }));
