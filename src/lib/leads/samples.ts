import * as emails from '../../content/lead-emails.ts';
import { otherSide, type Pathway } from '../../content/pathways.ts';
import { isOnHold } from '../../content/tool-state.ts';
import { iso, whenText } from './card.ts';
import { DAY } from './score.ts';
import { TOOL_NAMES } from './types.ts';

/** The emails only one side gets, by the start of their name. Everyone else's are shared, and the general side gets them without the lines for dentists. */
const ONLY: Record<Pathway, RegExp> = { dental: /(^|-)(lost-patient-check|win-back-dental|dental-\d+)$/, general: /(^|-)(lost-customer-check|win-back-general|general-\d+)$/ };
/** What someone on this side can get, exactly as they would get it. */
export const samplesFor = (side: Pathway) => samples().filter((s) => !ONLY[otherSide(side)].test(s.key)).map((s) => (side === 'general' ? { ...s, mail: emails.forGeneral(s.mail) } : s));

/** Every automatic email, filled in with a made-up person. Used for the list in the admin and for samples. */
export function samples(): { key: string; group: string; name: string; mail: emails.Mail }[] {
  const tracks = Object.keys(emails.PROBLEM) as (keyof typeof emails.PROBLEM)[];
  const T: Record<string, string> = { enquiries: 'Getting enquiries', replies: 'Replying faster', followup: 'Following up', closing: 'Closing sales', time: 'Saving time' };
  const start = iso(Date.now() + DAY);
  const call = { when: whenText(start), join: 'https://meet.google.com/', reschedule: 'https://calendly.com/', cancel: 'https://calendly.com/' };
  const tools = Object.entries(TOOL_NAMES) as [keyof typeof TOOL_NAMES, string][];
  return [
    ...tools.filter(([t]) => !isOnHold(t)).map(([t, n]) => ({ key: `unfinished-${t}`, group: 'Unfinished tool, after 24 hours', name: n, mail: emails.unfinished(t, n) })),
    ...tools.map(([t, n]) => ({ key: `check-in-${t}`, group: 'Tool check-in, day 2', name: n, mail: emails.checkIn(t, n) })),
    { key: 'invite', group: 'After the seven questions', name: 'Warm: personal invitation', mail: emails.invite('followup') },
    ...(Object.keys(emails.ONE_QUESTION) as (keyof typeof emails.ONE_QUESTION)[]).map((q) => ({ key: `one-${q}`, group: 'After the seven questions', name: `Not known yet: asks about ${{ timing: 'timing', often: 'how often', help: 'the help they want', decides: 'who decides' }[q]}`, mail: emails.oneQuestion(q) })),
    ...tools.map(([t, n]) => ({ key: `series-1-${t}`, group: '14-day series, day 1', name: n, mail: emails.DAY_1[t] })),
    ...tracks.map((t) => ({ key: `series-3-${t}`, group: '14-day series, day 3', name: T[t], mail: emails.DAY_3[t] })),
    ...tracks.map((t) => ({ key: `series-5-${t}`, group: '14-day series, day 5', name: T[t], mail: emails.DAY_5[t] })),
    { key: 'series-7', group: '14-day series, day 7', name: 'Hasn’t answered the questions', mail: emails.DAY_7 },
    { key: 'series-7-answered', group: '14-day series, day 7', name: 'Has answered them', mail: emails.DAY_7_ANSWERED },
    ...tracks.map((t) => ({ key: `series-10-${t}`, group: '14-day series, day 10', name: T[t], mail: emails.DAY_10[t] })),
    { key: 'series-14', group: '14-day series, day 14', name: 'Invitation to a Growth Call', mail: emails.day14('followup') },
    { key: 'win-back-dental', group: 'After the Lost Patient Check', name: 'Day 1, for someone who isn’t offered the call', mail: emails.WIN_BACK.dental.mail },
    ...([3, 5, 7, 10, 14] as const).map((d) => ({ key: `dental-${d}`, group: 'After the Lost Patient Check', name: `Day ${d}`, mail: emails.DENTAL[d] })),
    { key: 'win-back-general', group: 'After the Lost Customer Check', name: 'Day 1, for someone who isn’t offered the call', mail: emails.WIN_BACK.general.mail },
    ...([3, 5, 7, 10, 14] as const).map((d) => ({ key: `general-${d}`, group: 'After the Lost Customer Check', name: `Day ${d}`, mail: emails.GENERAL[d] })),
    { key: 'call-day', group: 'Growth Call', name: '24 hours before', mail: emails.dayBefore(call) },
    { key: 'call-hour', group: 'Growth Call', name: '1 hour before', mail: emails.hourBefore(call) },
    { key: 'call-missed', group: 'Growth Call', name: 'Missed call, same day', mail: emails.missed('followup') },
    { key: 'quiet', group: 'Quiet for 90 days', name: 'Last message', mail: emails.quiet },
  ];
}
