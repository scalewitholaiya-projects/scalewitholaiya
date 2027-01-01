// The test of the two headlines. Someone sees one of them by chance, and the same one every time they come back.
// The browser keeps two characters for this, such as "a2": the headline, and how far they got. No name, no number and no answers.
import { HEADLINES, type Headline } from './model.ts';

/** Each of the two checks has its own test, so someone who tries both is counted in both. */
let key = 'swo-headline', check: 'general' | undefined;
export const testFor = (look: 'dental' | 'general'): void => { if (look === 'general') { key = 'swo-headline-customers'; check = 'general'; } };
export const STEPS = ['seen', 'started', 'number'] as const;
export type Step = (typeof STEPS)[number];
const of = (value: string | null) => { const [, letter, step] = /^([ab])([0-3])$/.exec(value ?? '') ?? []; return letter ? { letter: letter as Headline, step: Number(step) } : null; };

let mine: { letter: Headline; step: number } | null = null;
/** "?headline=a" shows one of them on purpose, and counts nothing. It is for Ismail to look at. */
let chosen: Headline | undefined;

export function headline(search = location.search): Headline {
  const wanted = new URLSearchParams(search).get('headline');
  chosen = HEADLINES.find((x) => x === wanted);
  if (chosen) return chosen;
  try { mine ??= of(localStorage.getItem(key)); } catch { /* storage is blocked: it lasts until the page closes */ }
  mine ??= { letter: crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'b' : 'a', step: 0 };
  return mine.letter;
}
/** Counts one person once for each step. */
export function reached(step: Step): void {
  const n = STEPS.indexOf(step) + 1;
  if (chosen || !mine || mine.step >= n) return;
  mine.step = n;
  try { localStorage.setItem(key, `${mine.letter}${n}`); } catch { /* see above */ }
  void fetch('/api/check', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ headline: mine.letter, step, ...(check && { check }) }) }).catch(() => {});
}
/** The headline that brought them, for their card. Nothing when it was opened on purpose. */
export const tested = (): Headline | undefined => (chosen ? undefined : mine?.letter);
