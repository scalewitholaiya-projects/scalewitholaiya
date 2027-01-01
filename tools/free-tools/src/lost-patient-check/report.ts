// The result as plain text, for the email. No screen code.
import { dental } from './data.v1.ts';
import type { Answers, Result } from './model.ts';
import type { Words } from './words.ts';

const SITE = 'https://www.scalewitholaiya.com';
/** The email adds a button under this line (src/lib/results-email.ts). */
export const FREE_TITLE = 'THREE MESSAGES TO SEND TONIGHT';

export function reportText(a: Answers, r: Result, month: string, w: Words = dental): string {
  const { MESSAGE_RULES, MISTAKE, NAME, MARK_WORDS, marks, messages, nextStep, reveal } = w, v = reveal(a, r, month), m = MISTAKE[r.mistake], next = nextStep(a, r);
  return [
    NAME.toUpperCase(), '', v.title.join(' '), v.lead, ...[v.year, v.half, v.wait].filter(Boolean) as string[], '',
    ...(v.sum.length ? [(v.sumTitle ?? 'How we worked it out').toUpperCase(), '', ...v.sum.map((x, i) => (v.sum.length > 1 ? `${i + 1}. ${x}` : x)), '', v.note, ''] : [v.note, '']),
    ...(a.asked ? [m.title.join(' ').toUpperCase(), '', m.feel, '', `Do this today: ${m.today}`, '', ...marks(a, r).map((x) => `${x.name}: ${MARK_WORDS[x.state].toLowerCase()}. ${x.text}`), ''] : []),
    'YOUR FIVE MESSAGES', '', ...messages(a.sells).flatMap((x, i) => [`${i + 1}. ${x.title}`, `${x.when}.`, '', x.words, '']),
    ...MESSAGE_RULES, '', next.title.toUpperCase(), '', ...next.text, ...(next.free ? ['', FREE_TITLE, '', next.free.text, `${SITE.replace('https://www.', '')}${next.free.href}`, '', next.free.plan] : []),
  ].join('\n');
}
