// Whether someone fits the audit, from what the card already knows. It follows their pathway, and an answer nobody gave stays open: it never counts as a no.
import { BARS, CALLS } from '../../content/growth-call.ts';
import { checkOf } from './check.ts';
import { money, valueCheck } from './deal.ts';
import { inDollars } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import type { Lead } from './types.ts';

export interface Fit { text: string; says: string; ok?: boolean }
const num = (n: number) => n.toLocaleString('en-US');
/** The call sheet first, then their own check. Nothing until the card says which pathway they are on. */
export function barOf(lead: Lead): Fit[] | undefined {
  if (!lead.pathway) return undefined;
  const bar = BARS[lead.pathway], who = CALLS[lead.pathway], s = lead.deal?.sheet ?? {}, c = checkOf(lead), naira = lead.deal?.currency === 'NGN';
  const asked = s.enquiries ?? c?.a.asked, worth = s.worth !== undefined ? (naira ? undefined : s.worth) : c?.a.worth ? inDollars(c.a.worth, c.a.currency) : undefined;
  const v = valueCheck(s), lost = v ? (naira ? undefined : Math.round(v.month)) : c?.r.usd, decides = lead.answers.decides ?? c?.a.decides, yes = decides === 'me' || decides === 'together';
  const known = (ok: boolean | undefined, says: string): Omit<Fit, 'text'> => (ok === undefined ? { says: 'Ask on the call' } : { ok, says });
  return [
    { text: `${bar.asked} or more people ask in a month`, ...known(asked === undefined ? undefined : asked >= bar.asked, `They said ${num(asked ?? 0)}`) },
    { text: 'They make the decision, alone or with a partner', ...known(decides && decides !== 'private' ? yes : undefined, decides === 'me' ? 'They do' : yes ? 'With a partner' : 'Someone else does') },
    ...(bar.worth ? [{ text: `One ${who.one} is worth ${money(bar.worth, 'USD')} or more`, ...known(worth === undefined ? undefined : worth >= bar.worth, `About ${money(Math.round(worth ?? 0), 'USD')}`) }] : []),
    { text: `At least ${money(bar.lost, 'USD')} a month slips away, by their own numbers`, ...known(lost === undefined ? undefined : lost >= bar.lost, `About ${money(Math.round(lost ?? 0), 'USD')}`) },
  ];
}
