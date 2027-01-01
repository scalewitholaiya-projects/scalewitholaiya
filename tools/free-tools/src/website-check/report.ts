// Turns what the check found into the result on the page, in the email and in the saved file. No screen code.
import { formatCompleted } from '../dates.ts';
import { INK, makePdf } from '../pdf.ts';
import { say } from '../side.ts';
import { CHECKS, COPY, type Check, type CheckId, type Reading } from './data.v1.ts';

/** "have": things the visitor says they do have, though we missed them. */
export interface Result { reading: Reading; have: CheckId[]; completedAt: string; sample: boolean }
export interface View { headline: string; lead: string; found: number; first: Check[]; rows: { check: Check; state: 'yes' | 'no' | 'unsure' | 'told'; text: string }[]; missing: CheckId[] }

export function buildView(r: Result): View {
  const { checks, seen, host, readable } = r.reading;
  const rows = CHECKS.map((check) => {
    const told = r.have.includes(check.id) && checks[check.id] !== 'yes';
    const state = told ? 'told' as const : checks[check.id];
    const extra = check.id === 'says' && seen.headline ? ` We read: “${seen.headline}”` : check.id === 'next' && state === 'yes' && seen.action ? ` We read: “${seen.action}”` : check.id === 'speed' ? ` It took about ${seen.seconds} ${seen.seconds === 1 ? 'second' : 'seconds'}.` : '';
    return { check, state, text: told ? 'You told us you have this.' : `${check[checks[check.id]]}${extra}` };
  });
  const missing = rows.filter((x) => x.state === 'no').map((x) => x.check);
  const found = rows.filter((x) => x.state === 'yes' || x.state === 'told').length;
  const n = Math.min(3, missing.length);
  return {
    headline: n === 0 ? 'We didn’t find anything urgent to fix' : n === 1 ? 'Fix this one thing first' : `Fix these ${n === 2 ? 'two' : 'three'} things first`,
    lead: `We opened ${host} and looked for ten things a new ${say('customer')} needs. We found ${found}.${readable ? '' : ' Your page builds itself after it opens, so we couldn’t read all of its words.'}`,
    found, first: missing.slice(0, 3), rows, missing: missing.map((m) => m.id),
  };
}

export const STATE = { yes: 'Found', told: 'You have this', no: 'Not found', unsure: 'We couldn’t tell' };

export function reportText(r: Result): string {
  const v = buildView(r);
  return [
    `YOUR WEBSITE CHECK`, `${r.reading.host}, ${formatCompleted(r.completedAt)}`, ...(r.sample ? [COPY.sampleLabel] : []), '', v.headline, v.lead, '',
    ...(v.first.length ? ['WHAT TO FIX FIRST', '', ...v.first.flatMap((c, i) => [`${i + 1}. ${c.fix}`, c.how, `What to count: ${c.count}`, ''])] : []),
    'ALL TEN CHECKS', '', ...v.rows.map((x) => `${x.check.name}: ${STATE[x.state].toLowerCase()}. ${x.text}`), '',
    'WHAT THIS COVERS', '', ...COPY.scope,
  ].join('\n');
}

export function buildPdf(r: Result): Uint8Array<ArrayBuffer> {
  const v = buildView(r);
  const strong = { bold: true, colour: INK.navy, gap: 1 };
  return makePdf({ tool: COPY.toolName, completed: formatCompleted(r.completedAt), headline: v.headline, lead: v.lead, sample: r.sample ? COPY.sampleLabel : null }, ({ title, para, bullets, room }) => {
    if (v.first.length) title('What to fix first');
    v.first.forEach((c, i) => { room(70); para(`${i + 1}. ${c.fix}`, { ...strong, size: 12 }); para(c.how, { gap: 1 }); para(`What to count: ${c.count}`, { gap: 9 }); });
    title('All ten checks');
    v.rows.forEach((x) => { room(40); para(`${x.check.name}: ${STATE[x.state].toLowerCase()}`, strong); para(x.text, { gap: 7 }); });
    title('What this covers');
    bullets(COPY.scope);
  });
}
