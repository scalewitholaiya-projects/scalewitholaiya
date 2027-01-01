import { callGuide } from '../../content/growth-call.ts';
import { PATHWAYS } from '../../content/pathways.ts';
import { labelOf } from '../../../tools/free-tools/src/questions/data.v1.ts';
import { summary, whenText } from './card.ts';
import { score, service } from './score.ts';
import { GROUPS, TOOL_NAMES, type Lead, type Tool } from './types.ts';

/** The note that goes with someone from Module 4 to Module 5. It fills in what the card knows; Ismail adds what he heard. */
export function handoverNote(lead: Lead, now = Date.now()): string {
  const { points, group } = score(lead, now);
  const c = lead.checks;
  const yes = (v: boolean) => (v ? 'Yes' : 'Not yet');
  const g = callGuide(lead.pathway).sheet;
  const notes = lead.history.filter((h) => h.kind === 'note' || h.kind === 'reply').slice(-4).map((h) => `- ${h.text}`);
  return `HANDOVER TO SALES: ${lead.name}${lead.business.name ? `, ${lead.business.name}` : ''}

In one line: ${service(lead).split(',')[0]}. ${lead.answers.problem ? `Needs help with ${labelOf('problem', lead.answers.problem).toLowerCase()}.` : '[main problem]'} ${{ me: 'Decides alone.', together: 'Someone else must agree.', other: 'Someone else decides.' }[lead.answers.decides ?? ''] ?? '[who decides]'}
Pathway: ${lead.pathway ? PATHWAYS[lead.pathway] : 'NOT SET. Choose it on the card before any paper goes'}

Contact
Email: ${lead.email || 'not given'}
WhatsApp: ${lead.phone ? `${lead.phone}${lead.may.whatsapp && !lead.may.whatsapp.stoppedAt ? '' : ' (no permission to message there yet)'}` : 'not given'}
Prefers: [email, WhatsApp or a call]
${lead.call ? `Growth Call: ${whenText(lead.call.start)}, ${lead.call.status}\n` : ''}
What they told us
${summary(lead)}
Free tools used: ${Object.keys(lead.tools).map((t) => TOOL_NAMES[t as Tool]).join(', ') || 'none'}
Score: ${points} of 100, ${GROUPS[group].toLowerCase()}

Learned on the call
${g.enquiries}: [number]
What happens after someone enquires: [in their words]
${g.worth}: [their number]
Who would look after a new system: [name and role]

The four checks
A problem that keeps coming back: ${yes(c.problem)}
A number to measure it by: ${yes(c.number)}
Someone who can decide is within reach: ${yes(c.decider)}
The change is realistic for them: ${yes(c.realistic)}

What I suggest we discuss: ${service(lead)}
Doubts they raised: [in their words]
What I promised, and by when: [promise and date]
Next step: ${lead.next?.what ?? '[next step]'}

Notes from the card
${notes.join('\n') || '- None'}`;
}
