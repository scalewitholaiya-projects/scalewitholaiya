// The score, the group and the service to discuss. Fixed rules, no AI, so every number can be checked by hand.
// To change a point, change it here. Wait for about 20 scored calls first, because fewer can mislead.
import { labelOf } from '../../../tools/free-tools/src/questions/data.v1.ts';
import { KIT_PRICES } from '../../content/brand-kits.ts';
import type { Pathway } from '../../content/pathways.ts';
import { PROPOSAL_DAYS, SERVICES, auditCredit, isBuild, nameFor, isFree } from '../../content/sales.ts';
import { checkOf, checkPoints } from './check.ts';
import { workNext } from './work-plan.ts';
import { DEALS, type Group, type Lead, type NextStep, type Tool } from './types.ts';

export const DAY = 86_400_000;
export const POINTS = {
  often: { daily: 20, weekly: 15, sometimes: 5, unsure: 0 },
  timing: { '30days': 20, quarter: 12, exploring: 3, unsure: 0 },
  decides: { me: 15, together: 12, other: 5, private: 0 },
  help: { build: 15, teach: 10, unsure: 0, self: 0 },
  readiness: 5,
  action: { booked: 20, brand: 20, talk: 15, engaged: 8, oneTool: 4 },
} as const;
export const HOT = 70;
export const WARM = 40;
/** Old interest shouldn't look fresh. */
const SILENCE = 30 * DAY;

export interface Line { name: string; points: number; why: string }
export interface Scored { points: number; lines: Line[]; group: Group; byHand: boolean }

const of = (table: Record<string, number>, key?: string) => (key && Object.hasOwn(table, key) ? table[key] : 0);

function action(lead: Lead, now: number): Line {
  const quiet = now - Date.parse(lead.lastActivityAt) > SILENCE;
  const booked = lead.call && lead.call.status !== 'cancelled' && lead.call.status !== 'missed';
  const upcoming = lead.call?.status === 'booked' && Date.parse(lead.call.end) > now;
  if (quiet && !upcoming) return { name: 'Action', points: 0, why: 'Nothing for 30 days' };
  if (booked) return { name: 'Action', points: POINTS.action.booked, why: 'Booked a call' };
  if (lead.brands?.some((b) => b.doneAt)) return { name: 'Action', points: POINTS.action.brand, why: 'Answered the brand questions' };
  if (lead.brands?.length) return { name: 'Action', points: POINTS.action.talk, why: 'Registered a brand' };
  if (lead.contact === 'talk') return { name: 'Action', points: POINTS.action.talk, why: 'Asked to talk' };
  const tools = Object.keys(lead.tools).length;
  if (tools > 1 || lead.repliedAt) return { name: 'Action', points: POINTS.action.engaged, why: lead.repliedAt ? 'Replied' : `Used ${tools} tools` };
  return tools ? { name: 'Action', points: POINTS.action.oneTool, why: 'Used one tool' } : { name: 'Action', points: 0, why: 'Nothing yet' };
}

export function score(lead: Lead, now = Date.now()): Scored {
  // Registering a brand is asking us to build something, whatever they said about AI before.
  const wantsBrand = Boolean(lead.brands?.length);
  const a = wantsBrand ? { ...lead.answers, help: 'build' } : lead.answers;
  const c = wantsBrand ? undefined : checkOf(lead);
  if (c) {
    const lines: Line[] = [...checkPoints(c.a, c.r), action(lead, now)], fits = c.r.next === 'call';
    // The three rules on the check decide the group, so the card says the same as the owner's screen. Points only put people in order.
    const all = lines.reduce((sum, l) => sum + l.points, 0), points = fits ? Math.max(all, HOT) : Math.min(all, HOT - 1);
    return { points, lines, group: lead.manual?.group ?? (fits ? 'hot' : 'learning'), byHand: Boolean(lead.manual) };
  }
  const said = (id: 'often' | 'timing' | 'decides' | 'help') => (a[id] ? labelOf(id, a[id]) : 'Not answered');
  const ready = Number(!!lead.readiness.enquiries) + Number(!!lead.readiness.owner);
  const lines: Line[] = [
    { name: 'Problem', points: of(POINTS.often, a.often), why: said('often') },
    { name: 'Timing', points: of(POINTS.timing, a.timing), why: said('timing') },
    { name: 'Decision', points: of(POINTS.decides, a.decides), why: said('decides') },
    { name: 'Money', points: of(POINTS.help, a.help), why: wantsBrand ? 'Asked us to build a brand' : said('help') },
    { name: 'Readiness', points: ready * POINTS.readiness, why: ready ? [lead.readiness.enquiries && 'Customers already enquire', lead.readiness.owner && 'Someone can look after it'].filter(Boolean).join('. ') : 'Learned on the call' },
    action(lead, now),
  ];
  const points = lines.reduce((sum, l) => sum + l.points, 0);
  // A blank is never read as a no. "Prefer not to say" is a blank too.
  const blanks = [a.often, a.timing, a.decides === 'private' ? undefined : a.decides, a.help].filter((v) => !v).length;
  const wantsHelp = Boolean(lead.contact || lead.call || wantsBrand) && a.help !== 'self';
  const group: Group = lead.manual?.group ?? (blanks >= 2 ? 'unknown' : points >= HOT && wantsHelp ? 'hot' : points >= WARM ? 'warm' : 'learning');
  return { points, lines, group, byHand: Boolean(lead.manual) };
}

/** Where the conversation could start, in the names of their pathway. Ismail still diagnoses before he recommends. */
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const offersFor = (path?: Pathway) => {
  const name = (k: string) => nameFor(k, path)!, short = (k: string) => name(k).replace(/, online$/, ''), from = (k: string) => `from ${usd(SERVICES[k].price)}`;
  return {
    audit: `${name('audit')}, $${auditCredit}`, workshop: `${short('workshop-online')}, ${from('workshop-online')}`, session: `${short('session-online')}, ${usd(SERVICES['session-online'].price)} online`,
    page: `${name('site-page')}, ${usd(SERVICES['site-page'].price)}`, site: `${name('site-full')}, ${usd(SERVICES['site-full'].price)}`, build: (k: 'starter' | 'accelerator' | 'transformation') => `${name(k)}, ${from(k)}`,
  };
};
type Offers = ReturnType<typeof offersFor>;
/** Where each free tool leads, for someone who skipped the questions. From the Module 3 plan. */
const AFTER: Record<Tool, (o: Offers, alone: boolean) => string> = {
  'lost-patient-check': (o) => o.audit, 'lost-customer-check': (o) => o.audit,
  offer: (o) => `${o.session}, or ${o.page}`, diagnostic: (o) => o.audit, assessment: (o) => o.audit, calculator: (o) => `${o.audit}, then ${o.build('starter')}`,
  'website-check': (o) => `${o.page}, or ${o.site}`, prompts: (o, alone) => (alone ? o.session : o.workshop), checklist: (o, alone) => (alone ? o.session : o.workshop),
};
const newestTool = (lead: Lead) => (Object.entries(lead.tools) as [Tool, { startedAt: string }][]).sort((a, b) => b[1].startedAt.localeCompare(a[1].startedAt))[0]?.[0];
/** The audit comes before a build, because it shows which one they need and its price comes off. */
export function service(lead: Lead): string {
  const { help, team, problem } = lead.answers, tool = newestTool(lead), o = offersFor(lead.pathway);
  if (lead.brands?.length) return `Brand kit, $${KIT_PRICES.small} or $${KIT_PRICES.full}`;
  const c = checkOf(lead);
  if (c) return c.r.next === 'call' ? `${o.audit}, then ${o.build('starter')}` : c.r.next === 'keep' ? `Nothing to sell yet: their check found less than $${auditCredit}` : o.session;
  if (help === 'self') return 'Free tools and the newsletter';
  if (help === 'teach') return !team || team === '1' ? o.session : o.workshop;
  if (help === 'build') return `${o.audit}, then ${o.build(team === '50+' ? 'transformation' : problem === 'enquiries' || problem === 'closing' ? 'accelerator' : 'starter')}`;
  return help === 'unsure' ? o.audit : tool ? AFTER[tool](o, team === '1') : 'Not known yet';
}

/** Lagos is one hour ahead of UTC all year. */
export const LAGOS = 3_600_000;
export const lagosDay = (time: number | string) => new Date((typeof time === 'string' ? Date.parse(time) : time) + LAGOS).toISOString().slice(0, 10);
/** Ismail's own working hours, for his follow-up dates only: Monday to Thursday until 6 PM, Friday until 11 AM, Lagos time. Visitors see “Open 24 hours”. */
const closes = (d: Date) => (d.getUTCDay() === 5 ? 11 : 18);
/** The end of a working day, so many working days from now. */
export function workingDay(now: number, days: number): string {
  const d = new Date(now + LAGOS);
  const next = () => d.setUTCDate(d.getUTCDate() + 1);
  const rest = () => d.getUTCDay() === 0 || d.getUTCDay() === 6;
  if (!rest() && d.getUTCHours() >= closes(d)) next(); // Today is over.
  while (rest()) next();
  for (let left = days; left > 0;) { next(); if (!rest()) left--; }
  return `${d.toISOString().slice(0, 10)}T${closes(d) - 1}:00:00.000Z`;
}

/** Personal follow-ups to a hot lead who hasn't booked: the same day, then days 1, 3, 7, 14 and 30. */
export const FOLLOW_UP_DAYS = [0, 1, 3, 7, 14, 30];

/** Which news about a brand still waits for Ismail. Nothing once he has written to them about the newest one. */
export function brandWaiting(lead: Lead): 'finished' | 'started' | undefined {
  const newest = lead.brands?.reduce((a, b) => ((b.doneAt ?? b.at) > (a.doneAt ?? a.at) ? b : a));
  if (!newest || lead.history.some((h) => h.kind === 'message' && h.at > (newest.doneAt ?? newest.at))) return undefined;
  return newest.doneAt ? 'finished' : 'started';
}

/** The next step in a sale, from the promise of a proposal to the handover. */
function saleStep(lead: Lead, now: number): NextStep | undefined {
  const who = 'Ismail', d = lead.deal;
  const by = (from: string | undefined, days: number) => workingDay((from ? Date.parse(from) : now) + days * DAY, 0);
  if (lead.stage === 'scoping') return { what: 'Send the proposal you promised', who, due: d?.promised ?? workingDay(Date.parse(lead.stageAt), 2) };
  if (lead.stage === 'later') return { what: 'Write to them today, as you agreed', who, due: d?.later ? `${d.later.on}T08:00:00.000Z` : workingDay(now, 5) };
  if (lead.repliedAt) return { what: 'Read their reply and answer it the same working day', who, due: workingDay(Date.parse(lead.repliedAt), 0) };
  if (lead.stage === 'proposal') {
    const n = d?.followUps ?? 0;
    if (n >= PROPOSAL_DAYS.length) return { what: 'No answer after five messages. Move the card to Lost, with the reason “No reply”', who, due: workingDay(now, 1) };
    return { what: n === 0 ? (isFree(d?.service) ? 'Ask if the agreement opened, and answer their questions' : 'Ask if the proposal opened, and fix the 15-minute walk-through') : `${isFree(d?.service) ? 'Free audit' : 'Proposal'} follow-up ${n + 1} of ${PROPOSAL_DAYS.length}`, who, due: by(d?.sentAt, PROPOSAL_DAYS[n]) };
  }
  if (lead.stage === 'deciding') return { what: 'Answer their doubt, then ask what they’ve decided', who, due: workingDay(Date.parse(lead.stageAt), 0) };
  if (lead.stage === 'agreed' && d?.paperAt && !d.signedAt) return { what: 'Check that the agreement has come back signed', who, due: workingDay(Date.parse(d.paperAt), 2) };
  if (lead.stage === 'agreed') return d?.signedAt ? { what: 'Check that the first payment has arrived', who, due: workingDay(Date.parse(d.signedAt), 1) } : { what: 'Send the agreement and the first invoice today', who, due: workingDay(Date.parse(lead.stageAt), 0) };
  // Won: the project first, then its next date or what is still owed, whichever comes sooner.
  if (!d?.handedOver) return { what: isBuild(d?.service) ? 'Start their project, and confirm the start date with them' : 'Copy the note for delivery, and confirm the start date with them', who, due: workingDay(Date.parse(lead.stageAt), 0) };
  const owed = d.payments.filter((p) => p.status === 'open' && p.due).sort((a, b) => a.due!.localeCompare(b.due!))[0];
  const money = owed && { what: `${owed.what}: check that it arrived`, who, due: `${owed.due}T17:00:00.000Z` };
  const work = workNext(lead), build = work && { what: work.what, who, due: work.due };
  return money && build ? (money.due <= build.due ? money : build) : money ?? build;
}

/** Someone he added himself, whom the website never writes to. Without a step of his own they would be forgotten. */
export const needsDate = (lead: Lead) => !lead.imported && !lead.call && !lead.brands?.length && lead.stage !== 'nurturing' && !Object.keys(lead.tools).length && !Object.values(lead.may).some((p) => p && !p.stoppedAt);

/** The next step a card gets by itself. Ismail can change it at any time. */
export function nextStep(lead: Lead, group: Group, now = Date.now()): NextStep | undefined {
  const who = 'Ismail';
  if (lead.stage === 'booked' && lead.call) return { what: 'Prepare for the call: fill in the research note', who, due: lead.call.start };
  if (lead.stage === 'held') return { what: 'Write your call notes and tick the four checks', who, due: workingDay(now, 0) };
  if (lead.stage === 'ready') return { what: 'Copy the handover note and prepare the proposal', who, due: workingDay(now, 2) };
  const brand = lead.repliedAt ? undefined : brandWaiting(lead);
  // A client who sends a new brand is news. Any other sale in progress keeps its own next step.
  if (brand === 'finished' && (lead.stage === 'won' || !DEALS.includes(lead.stage))) return { what: 'Read their brand answers and reply', who, due: workingDay(now, 0) };
  if (DEALS.includes(lead.stage) || lead.stage === 'later') return saleStep(lead, now);
  if (brand === 'started') return { what: 'They registered a brand but haven’t finished. Offer to help', who, due: workingDay(now, 1) };
  if (group === 'hot') {
    const step = lead.followUps;
    if (step >= FOLLOW_UP_DAYS.length) return { what: 'No answer after six messages. Move to Nurturing or Closed', who, due: workingDay(now, 1) };
    const from = Date.parse(lead.answeredHotAt ?? new Date(now).toISOString());
    return { what: step === 0 ? 'Send a personal message with the booking link' : `Personal follow-up ${step + 1} of ${FOLLOW_UP_DAYS.length}`, who, due: step === 0 ? workingDay(now, 0) : workingDay(from + FOLLOW_UP_DAYS[step] * DAY, 0) };
  }
  if (lead.repliedAt) return { what: 'Read their reply and answer it', who, due: workingDay(now, 0) };
  if (lead.answeredAt && group === 'unknown') return { what: 'Ask the one thing still missing', who, due: workingDay(now, 2) };
  if (group === 'warm' && lead.contact) return { what: 'Check whether they answered the personal invitation', who: 'Website, then Ismail', due: workingDay(now, 5) };
  if (needsDate(lead)) return { what: 'Choose the next step with them, and its date', who, due: workingDay(now, 1) };
  return { what: 'Nothing for you to do. The website follows up if they agreed to it', who: 'Website', due: new Date(now + 90 * DAY).toISOString() };
}

/** Which of the five tracks someone's emails follow: what they told us, or else the tool they used. */
export type Track = 'enquiries' | 'replies' | 'followup' | 'closing' | 'time';
export function track(lead: Lead): Track {
  const c = checkOf(lead);
  if (c) return c.r.mistake === 'late' ? 'replies' : 'followup';
  if (lead.answers.problem) return lead.answers.problem as Track;
  const last = newestTool(lead);
  return ({ offer: 'enquiries', 'website-check': 'enquiries', diagnostic: 'enquiries', prompts: 'replies', calculator: 'followup', assessment: 'followup', checklist: 'time' } as Record<string, Track>)[last ?? ''] ?? 'followup';
}
