// Decides which one email, if any, a person should get next. It sends nothing itself, so it can be
// tested on made-up leads. Rules it keeps: one sequence at a time, never the same email twice, a reply
// or a booking stops the invitations, and nothing goes to anyone who didn't agree to that kind of email.
import { DAY_1, DAY_10, DAY_3, DAY_5, DAY_7, DAY_7_ANSWERED, DENTAL, GENERAL, WIN_BACK, checkIn, day14, forSide, invite, oneQuestion, quiet, unfinished, type Mail } from '../../content/lead-emails.ts';
import { isOnHold } from '../../content/tool-state.ts';
import { checkOf, pathwayOf } from './check.ts';
import { DAY, score, track } from './score.ts';
import { RESTING, SALES, TOOL_NAMES, type Lead, type Tool } from './types.ts';

export interface Due { key: string; label: string; mail: Mail; marketing: boolean }

const at = (time?: string) => (time ? Date.parse(time) : NaN);
/** The email run is once a day, a little earlier or later each time, so "a day" allows some slack. */
const SLACK = DAY / 8;
const passed = (since: number, days: number, now: number) => now - since >= days * DAY - SLACK;

const SERIES = [1, 3, 5, 7, 10, 14];
export const LAST_IN_SERIES = 'series-14';

export function lastSent(lead: Lead): number {
  return Math.max(0, ...Object.values(lead.sent).map(Date.parse));
}
const mayTips = (lead: Lead) => Boolean(lead.may.tips && !lead.may.tips.stoppedAt);
const mayContact = (lead: Lead) => Boolean(lead.may.contact && !lead.may.contact.stoppedAt);

/** The next email, in the words of their own side. */
export function dueEmail(lead: Lead, now = Date.now()): Due | null {
  const due = nextEmail(lead, now), c = checkOf(lead);
  return due && { ...due, mail: forSide(due.mail, c ? pathwayOf(c.a) : lead.pathway) };
}
function nextEmail(lead: Lead, now: number): Due | null {
  // Nobody in a resting list, nobody from the older list, and nobody who has written back or booked.
  if (!lead.email || lead.imported || RESTING.includes(lead.stage)) return null;
  // Moving a card to Nurturing by hand starts its emails again.
  if (lead.repliedAt || (lead.call && lead.stage !== 'nurturing') || ['held', 'ready'].includes(lead.stage) || SALES.includes(lead.stage)) return null;
  if (now - lastSent(lead) < 2 * DAY - SLACK) return null; // Never two in two days.

  const { group } = score(lead, now);
  // Hot leads hear from Ismail himself.
  if (group === 'hot') return null;

  // They answered the questions: one personal email comes before anything else.
  if (lead.answeredAt && mayContact(lead) && now - at(lead.answeredAt) < 14 * DAY) {
    if (group === 'unknown') {
      const missing = (['timing', 'often', 'help', 'decides'] as const).find((q) => !lead.answers[q]);
      if (missing && !lead.sent['one-question'] && passed(at(lead.answeredAt), 0.5, now)) return { key: 'one-question', label: 'One question', mail: oneQuestion(missing), marketing: false };
    } else if (group === 'warm' && !lead.sent.invite && passed(at(lead.answeredAt), 0.5, now)) {
      return { key: 'invite', label: 'Personal invitation', mail: invite(track(lead)), marketing: false };
    }
  }

  const tools = Object.entries(lead.tools).map(([tool, t]) => ({ tool: tool as Tool, start: at(t.startedAt), end: at(t.finishedAt) })).sort((a, b) => b.start - a.start);
  const finished = tools.filter((t) => t.end).sort((a, b) => a.end - b.end);

  // 2. Started, never finished anything: once, after a day. Not if it is already a week old.
  const open = tools[0];
  if (open && !finished.length && !lead.answeredAt) {
    // A tool on hold can't be started again, so there is nothing to remind them of.
    if (!lead.sent.unfinished && !isOnHold(open.tool) && passed(open.start, 1, now) && now - open.start < 7 * DAY) return { key: 'unfinished', label: 'Unfinished tool', mail: unfinished(open.tool, TOOL_NAMES[open.tool]), marketing: false };
    if (!passed(open.start, 3, now)) return null;
  }

  // 3. Finished, didn't ask for tips: once, on day 2, about that tool only.
  const last = finished.at(-1);
  if (!mayTips(lead)) {
    if (last && !lead.answeredAt && !lead.sent['check-in'] && passed(last.end, 2, now) && now - last.end < 9 * DAY) return { key: 'check-in', label: 'Tool check-in', mail: afterTool(lead, last.tool), marketing: false };
    return null;
  }

  // 4. The 14-day series. It counts from the first finished tool, or from the tick if there is none.
  const start = finished.length ? Math.max(finished[0].end, at(lead.may.tips!.at)) : at(lead.may.tips!.at);
  const begun = SERIES.some((d) => lead.sent[`series-${d}`]);
  if (begun || now - start < 21 * DAY) {
    for (const day of SERIES) {
      const key = `series-${day}`;
      if (lead.sent[key]) continue;
      if (day === 1 && !finished.length) continue; // Day 1 is about a result they don't have.
      if (!passed(start, day, now)) return null;
      return { key, label: `14-day series, day ${day}`, mail: seriesMail(lead, day, finished[0]?.tool), marketing: true };
    }
  }

  // 7. Tips, and nothing at all for 90 days: one message. The card closes a week later (see run.ts).
  if (!lead.sent.quiet && now - Math.max(at(lead.lastActivityAt), at(lead.sent[LAST_IN_SERIES]) || 0) > 90 * DAY) return { key: 'quiet', label: 'Quiet lead', mail: quiet, marketing: true };
  return null;
}

/** The one question on day 2. Someone who isn't offered the call gets the link to the three win-back messages with it. */
function afterTool(lead: Lead, tool: Tool): Mail {
  const c = checkOf(lead), pathway = c && pathwayOf(c.a);
  const same = pathway && tool === (pathway === 'general' ? 'lost-customer-check' : 'lost-patient-check');
  return checkIn(tool, TOOL_NAMES[tool], same && c.r.next === 'plan' && c.r.open ? WIN_BACK[pathway].line : undefined);
}

function seriesMail(lead: Lead, day: number, first?: Tool): Mail {
  const t = track(lead);
  // Someone who did the Lost Patient Check runs a dental practice, so every email after it is about one. The Lost Customer Check has its own.
  const c = checkOf(lead);
  if (c) {
    const pathway = pathwayOf(c.a);
    // Someone who isn't offered the call gets the three win-back messages first.
    if (day === 1) return c.r.next === 'plan' && c.r.open ? WIN_BACK[pathway].mail : DAY_1[pathway === 'general' ? 'lost-customer-check' : 'lost-patient-check'];
    return (pathway === 'general' ? GENERAL : DENTAL)[day as keyof typeof DENTAL];
  }
  if (day === 1 && first) return DAY_1[first];
  // A dental practice that came another way gets the dental examples too, apart from the two emails that speak about a finished check.
  if (lead.pathway === 'dental' && (day === 3 || day === 5 || day === 10)) return DENTAL[day];
  if (day === 3) return DAY_3[t];
  if (day === 5) return DAY_5[t];
  if (day === 7) return lead.answeredAt ? DAY_7_ANSWERED : DAY_7;
  if (day === 10) return DAY_10[t];
  return day14(t);
}
