// Small pieces of a lead card's life that need no secrets, so the admin page can use them too.
import { labelOf } from '../../../tools/free-tools/src/questions/data.v1.ts';
import { checkOf, checkSummary } from './check.ts';
import { followPath } from './pathway.ts';
import { lagosDay, nextStep, score, service } from './score.ts';
import { RESTING, SALES, STAGES, type Entry, type Lead, type Stage } from './types.ts';

export const iso = (time = Date.now()) => new Date(time).toISOString();

export const log = (lead: Lead, kind: Entry['kind'], text: string, now = iso()) => { lead.history.push({ at: now, kind, text }); };
/** Moves a card. The first three stages only move forward by themselves. */
export function move(lead: Lead, stage: Stage, now = iso()): void {
  if (lead.stage === stage) return;
  log(lead, 'change', `Moved from ${STAGES[lead.stage]} to ${STAGES[stage]}`, now);
  lead.stage = stage;
  lead.stageAt = now;
}

/** Scores the card again and sets its next step. Returns true when it has just turned hot. */
export function refresh(lead: Lead, now = Date.now()): boolean {
  followPath(lead);
  const { points, group } = score(lead, now);
  Object.assign(lead, { score: points, group, scoredAt: iso(now) });
  const justHot = group === 'hot' && !lead.hotAt && lead.stage !== 'stop' && !SALES.includes(lead.stage);
  if (justHot) lead.hotAt = iso(now);
  if (group === 'hot' && ['new', 'qualifying', 'nurturing', 'quiet'].includes(lead.stage)) move(lead, 'qualified', iso(now));
  const next = RESTING.includes(lead.stage) ? undefined : nextStep(lead, group, now);
  // Ismail's own next step stays, and so does the date of one that hasn't changed.
  if (!next) delete lead.next;
  else if (!lead.next?.own && lead.next?.what !== next.what) lead.next = next;
  return justHot;
}

const answersText = (lead: Lead) => (['what', 'team', 'problem', 'often', 'timing', 'decides', 'help'] as const)
  .map((q) => `${{ what: 'Business', team: 'Team', problem: 'Wants help with', often: 'How often', timing: 'When', decides: 'Who decides', help: 'Help wanted' }[q]}: ${lead.answers[q] ? labelOf(q, lead.answers[q]) : 'not answered'}`).join('\n');

/** What they told us: the check, or the seven questions, whichever came last. */
export const summary = (lead: Lead) => { const c = checkOf(lead); return c ? checkSummary(c.a, c.r) : answersText(lead); };

export const whenText = (start: string, zone = 'Africa/Lagos') => {
  let tz = zone;
  try { new Intl.DateTimeFormat('en-GB', { timeZone: tz }); } catch { tz = 'Africa/Lagos'; }
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(new Date(start));
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date(start));
  return `${day} at ${time} (${tz === 'Africa/Lagos' ? 'Lagos' : tz.split('/').pop()!.replace(/_/g, ' ')} time)`;
};

export interface Section { title: string; items: { id: string; name: string; text: string }[] }
/** What needs Ismail today: hot leads waiting, today's calls, and anything overdue. */
export function morningList(leads: Lead[], now = Date.now()): Section[] {
  const today = lagosDay(now);
  const open = leads.filter((l) => !RESTING.includes(l.stage));
  const calls = open.filter((l) => l.call?.status === 'booked' && lagosDay(l.call.start) === today).sort((a, b) => a.call!.start.localeCompare(b.call!.start));
  const unmarked = open.filter((l) => l.call?.status === 'booked' && Date.parse(l.call.end) < now && lagosDay(l.call.start) !== today);
  const seen = new Set([...calls, ...unmarked].map((l) => l.id));
  const hot = open.filter((l) => !seen.has(l.id) && score(l, now).group === 'hot' && !l.answeredHotAt && ['new', 'qualifying', 'qualified', 'nurturing'].includes(l.stage)).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  hot.forEach((l) => seen.add(l.id));
  const due = open.filter((l) => !seen.has(l.id) && l.next && !l.next.who.startsWith('Website') && lagosDay(l.next.due) <= today).sort((a, b) => a.next!.due.localeCompare(b.next!.due));
  const clock = (t: string) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' }).format(new Date(t));
  return [
    { title: 'Hot leads waiting for you', items: hot.map((l) => ({ id: l.id, name: l.name, text: `${score(l, now).points} points. ${l.next?.what ?? 'Send a personal message'}` })) },
    { title: 'Calls today', items: calls.map((l) => ({ id: l.id, name: l.name, text: `${clock(l.call!.start)}. ${service(l)}` })) },
    { title: 'Did these calls happen?', items: unmarked.map((l) => ({ id: l.id, name: l.name, text: `${whenText(l.call!.start)}. Mark it as held or missed` })) },
    { title: 'Due today or late', items: due.map((l) => ({ id: l.id, name: l.name, text: `${l.next!.what}${lagosDay(l.next!.due) < today ? ` (was due ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' }).format(new Date(l.next!.due))})` : ''}` })) },
  ].filter((s) => s.items.length);
}
