// The Lost Patient Check, or the Lost Customer Check, on a lead card, in plain words. It holds no secrets and no sums of its own: every number comes from the
// same file the owner's screen used (tools/free-tools/src/lost-patient-check).
import { GENERAL_NAMES, SESSION_NAME } from '../../content/names.ts';
import type { Pathway } from '../../content/pathways.ts';
import { TRADE_NAMES, general } from '../../../tools/free-tools/src/lost-customer-check/data.v1.ts';
import { MISTAKES, cash, dental, num, speedWords } from '../../../tools/free-tools/src/lost-patient-check/data.v1.ts';
import { AUDIT, FIT, GENERAL_FIT, check, inDollars, isTrade, pathwayOf, tidy, type Answers, type Result, type Sells } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import type { Lead } from './types.ts';

export type { Answers, Result };
export { pathwayOf };
/** Every word the owner saw, for the check they did. */
export const wordsFor = (p: Pathway) => (p === 'general' ? general : dental);
/** What their check came to, unless they have answered the seven questions since. The newest one is what counts. */
export function checkOf(lead: Pick<Lead, 'check' | 'answeredAt'>): { a: Answers; r: Result } | undefined {
  if (!lead.check || (lead.answeredAt && lead.answeredAt > lead.check.at)) return undefined;
  return { a: lead.check.answers, r: check(lead.check.answers) };
}

const people = (n: number) => `${num(n)} ${n === 1 ? 'person' : 'people'}`;
const both = (amount: number, a: Answers) => `${cash(tidy(amount), a.currency)}${a.currency === 'USD' ? '' : ` (${cash(tidy(inDollars(amount, a.currency)), 'USD')})`}`;
/** The number they saw, in one short sentence. */
export function came(a: Answers, r: Result): string {
  if (r.kind === 'none') return 'Nobody asked last month';
  if (r.kind === 'nobooking') return `${people(r.lost)} never got a second message, and nobody ${isTrade(a.sells) ? 'bought' : 'booked'}, so there is no sum`;
  if (r.kind === 'unknown') return `Up to ${both(r.most!, a)}. They keep no list, so nobody knows`;
  if (r.kind === 'clear') return 'Nothing. Everyone heard back';
  return `About ${both(r.amount!, a)} last month`;
}
const SELLS: Record<Sells, string> = { braces: 'Braces', aligners: 'Aligners', implants: 'Implants', all: 'Braces, aligners and implants', other: 'Other treatment' };
const DECIDES = { me: 'They do', together: 'They do, with a partner', other: 'Someone else' };
export const NEXT = { call: 'The Growth Call, then the audit', keep: `They fit, but the check found less than $${AUDIT}. They were told to keep their money`, plan: (a: Answers, r: Result) => `${r.open ? 'The three win-back messages, free, and then ' : ''}${isTrade(a.sells) ? GENERAL_NAMES.session : SESSION_NAME}` };

/** Everything they told us, as rows for the card, the alert and the handover note. */
export function checkRows(a: Answers, r: Result): [string, string][] {
  const other = isTrade(a.sells), booked = other ? 'bought' : 'booked';
  return [
    ['What slipped away', came(a, r)],
    ['Fix first', r.mistake === 'none' ? 'None of the three mistakes' : MISTAKES[r.mistake]],
    isTrade(a.sells) ? ['Kind of business', TRADE_NAMES[a.sells]] : ['Wants more', SELLS[a.sells]], ['Who decides', DECIDES[a.decides]],
    ['Last month', a.asked ? `${num(a.asked)} asked, ${num(a.booked)} ${booked}${r.open ? `, ${a.second === 'unknown' ? 'and they can’t say who heard back' : `${num(r.lost)} never got a second message`}` : ''}` : 'Nobody asked'],
    ...(a.worth ? [[`One ${other ? 'customer' : 'patient'} is worth`, both(a.worth, a)] as [string, string]] : []),
    ...(a.speed ? [['Replies', speedWords[a.speed]] as [string, string]] : []),
    ['They were offered', r.next === 'plan' ? NEXT.plan(a, r) : NEXT[r.next]],
  ];
}
export const checkSummary = (a: Answers, r: Result) => checkRows(a, r).map(([k, v]) => `${k}: ${v}`).join('\n');

/** The score, from the check alone. Someone who fits always reaches "hot", and someone who doesn't never does by points. */
export function checkPoints(a: Answers, r: Result) {
  const other = isTrade(a.sells), usd = inDollars(a.worth, a.currency), enough = other ? (r.usd ?? 0) >= AUDIT || (r.kind === 'nobooking' && r.reason !== 'worth') : usd >= FIT.worth, much = r.kind === 'nobooking' || (r.usd ?? 0) >= AUDIT;
  return [
    { name: 'Problem', points: much ? 30 : r.lost ? 10 : 0, why: came(a, r) },
    { name: 'Enquiries', points: a.asked >= (other ? GENERAL_FIT : FIT).asked ? 20 : a.asked ? 8 : 0, why: `${num(a.asked)} last month` },
    { name: 'Decision', points: { me: 15, together: 12, other: 0 }[a.decides], why: DECIDES[a.decides] },
    { name: 'Money', points: enough ? 15 : a.worth ? 5 : 0, why: a.worth ? `One ${other ? 'customer' : 'patient'} is worth ${both(a.worth, a)}` : 'Not known' },
  ];
}
