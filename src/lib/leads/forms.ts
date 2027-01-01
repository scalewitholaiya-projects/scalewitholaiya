// Checks what the website's own forms and Calendly send in, before any of it reaches a card.
import { NOTICE_VERSIONS, cleanAnswers, type Answers } from '../../../tools/free-tools/src/questions/data.v1.ts';
import { isPlace } from '../../content/business.ts';
import { isPathway } from '../../content/pathways.ts';
import { cleanPhone, validEmail } from './guard.ts';
import { TOOL_NAMES, isTool, type Tool } from './types.ts';
import type { Booking, Checked, Found, Given } from './run.ts';
import { HEADLINES, readAnswers } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import { CHECKS, type CheckId } from '../website-check/read.ts';
import { readAddress } from '../website-check/open.ts';

const text = (v: unknown, most: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, most) : '');

export type Form = { kind: 'finished'; email: string; tool: Tool; found?: Found } | { kind: 'answers'; given: Given } | { kind: 'check'; given: Checked } | null;

/** Only a real-looking address and our own list of checks get through. */
function readFound(b: Record<string, unknown>): { found: Found } | undefined {
  const website = readAddress(text(b.website, 253))?.hostname;
  return website ? { found: { website, missing: CHECKS.filter((id: CheckId) => Array.isArray(b.missing) && b.missing.includes(id)) } } : undefined;
}

export function readForm(body: unknown): Form {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const email = text(b.email, 255).toLowerCase();
  if (!validEmail(email)) return null;
  if (b.kind === 'finished') return isTool(b.tool) ? { kind: 'finished', email, tool: b.tool, ...(b.tool === 'website-check' && readFound(b)) } : null;
  const name = text(b.name, 80);
  if (b.kind === 'check') {
    const answers = readAnswers(b.answers), phone = cleanPhone(b.phone), headline = HEADLINES.find((x) => x === b.headline);
    // Nobody asks for the messages without a name and a number, and a check that doesn't add up is never kept.
    return name && answers && phone ? { kind: 'check', given: { name, email, phone, answers, whatsapp: b.whatsapp === true, ...(headline && { headline }), ...(isPlace(b.place) && { place: b.place }) } } : null;
  }
  // Without a clear yes, nothing is kept. The form itself doesn't send a "no" at all.
  if (b.kind !== 'answers' || !name || (b.contact !== 'talk' && b.contact !== 'email')) return null;
  const phone = cleanPhone(b.phone);
  return { kind: 'answers', given: { name, email, from: isTool(b.tool) ? TOOL_NAMES[b.tool] : 'Questions page', answers: cleanAnswers(b.answers), contact: b.contact, ...(isPathway(b.pathway) && { pathway: b.pathway }), ...(NOTICE_VERSIONS.includes(b.notice as string) && { notice: b.notice as string }), ...(phone && { phone }), whatsapp: Boolean(phone) && b.whatsapp === true, ...(isPlace(b.place) && { place: b.place }) } };
}

const PROBLEMS: [RegExp, string][] = [[/enquir|lead/i, 'enquiries'], [/repl/i, 'replies'], [/follow/i, 'followup'], [/clos|sales/i, 'closing'], [/time/i, 'time']];

export type CalendlyNews = { kind: 'booked'; booking: Booking } | { kind: 'cancelled'; email: string; event: string; moved: boolean } | null;
export function readCalendly(message: unknown): CalendlyNews {
  const m = message as { event?: string; created_at?: string; payload?: Record<string, any> } | null;
  const p = m?.payload;
  const s = p?.scheduled_event;
  const email = text(p?.email, 254).toLowerCase();
  if (!p || typeof s?.uri !== 'string' || !validEmail(email)) return null;
  if (m!.event === 'invitee.canceled') return { kind: 'cancelled', email, event: s.uri, moved: p.rescheduled === true };
  if (m!.event !== 'invitee.created' || Number.isNaN(Date.parse(s.start_time)) || Number.isNaN(Date.parse(s.end_time))) return null;

  const answers: Answers = {};
  let phone = cleanPhone(p.text_reminder_number);
  for (const qa of Array.isArray(p.questions_and_answers) ? p.questions_and_answers : []) {
    const question = text(qa?.question, 300), answer = text(qa?.answer, 300);
    if (!answer) continue;
    if (/what does your business do/i.test(question)) answers.what = answer;
    else if (/help with/i.test(question)) answers.problem = PROBLEMS.find(([r]) => r.test(answer))?.[1];
    else if (/whatsapp|phone/i.test(question)) phone ??= cleanPhone(answer);
  }
  if (!answers.problem) delete answers.problem;
  // Calendly passes on the place that our link to it carried.
  const place = text(p.tracking?.utm_source, 40).toLowerCase();
  const link = (v: unknown) => (typeof v === 'string' && /^https:\/\/[^\s"<>()]+$/.test(v) ? v : undefined);
  return { kind: 'booked', booking: {
    event: s.uri, name: text(p.name, 80) || email.split('@')[0], email, start: new Date(s.start_time).toISOString(), end: new Date(s.end_time).toISOString(),
    join: link(s.location?.join_url), reschedule: link(p.reschedule_url), cancel: link(p.cancel_url), answers, phone,
    zone: text(p.timezone, 60) || undefined, bookedAt: new Date(p.created_at ?? m!.created_at ?? Date.now()).toISOString(), ...(isPlace(place) && { place }),
  } };
}
