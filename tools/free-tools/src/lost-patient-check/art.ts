// The check's pictures: a chat that goes quiet, the wire that fills as they answer, and one tooth for every person who asked.
// The teeth and the bracket have the same shapes as the ones on the website (src/components/dental/Drawings.tsx).
import { calm } from '../art.ts';
import { h, s } from '../dom.ts';
import { KEY, num } from './data.v1.ts';
import type { Answers, Result } from './model.ts';

const TOOTH = 'M-9 2.6C-9.9 8-11 13-10.6 18.7C-10.3 24.2-8.8 26-5.7 26Q0 25.6 5.7 26C8.8 26 10.3 24.2 10.6 18.7C11 13 9.9 8 9 2.6C6.6-2.1-6.6-2.1-9 2.6Z';
const bracket = (x: number, y: number, k = 1) => s('g', { transform: `translate(${x} ${y}) scale(${k})` },
  s('rect', { x: -6, y: -6, width: 12, height: 12, rx: 3.4, class: 'tie' }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => s('rect', { x: a * 3.1 - 2.2, y: b * 3.3 - 2.3, width: 4.4, height: 4.6, rx: 1.2, class: 'metal' }))));

/** One bracket for each question, on one gold wire. It fills as they answer. */
export function wire(total: number, done: number): SVGElement {
  const x = (i: number) => 24 + (i * 292) / (total - 1), y = (i: number) => { const t = i / (total - 1); return 12 + 56 * t * (1 - t); };
  return s('svg', { viewBox: '0 0 340 40', class: 'wire', 'aria-hidden': 'true' },
    s('path', { d: 'M4 8Q170 44 336 8', class: 'wire-line' }),
    Array.from({ length: total }, (_, i) => s('g', { class: i < done ? 'on' : '' }, bracket(x(i), y(i), 1.15))));
}

const CHAT: [who: 'them' | 'you' | 'time', words: string][] = [
  ['time', 'Tuesday, 9:14 PM'], ['them', 'Hi! How much are clear aligners? I’ve been thinking about it for months.'],
  ['time', 'Wednesday, 3:20 PM'], ['you', 'Hello, it depends. You can come in for a check.'],
  ['time', 'The next Monday, 10:05 AM'], ['you', 'Hello, are you still interested?'],
  ['them', 'Thanks, I started last week with another dentist.'],
];
/** A phone with one chat on it. The lines arrive one by one, unless they asked for less motion. */
export function chat(note: string): HTMLElement {
  return h('figure', { class: `chat${calm() ? ' still' : ''}` },
    h('div', { class: 'chat-phone' },
      h('div', { class: 'chat-top' }, s('svg', { viewBox: '-14 -5 28 34', 'aria-hidden': 'true' }, s('path', { d: TOOTH })), h('span', {}, 'Your practice')),
      h('ol', {}, CHAT.map(([who, words], i) => h('li', { class: `${who} n${i}` }, who !== 'time' && h('span', { class: 'visually-hidden' }, who === 'you' ? 'The practice: ' : 'The patient: '), words)))),
    h('figcaption', {}, note));
}

/** Everyone who asked, as teeth. Past 120 people, each tooth stands for several, and the key says so. */
export function teeth(a: Answers, r: Result): HTMLElement {
  const each = Math.max(1, Math.ceil(a.asked / 120)), unknown = a.second === 'unknown', count = (n: number) => (n ? Math.max(1, Math.round(n / each)) : 0);
  const groups = ([['booked', a.booked, KEY.booked], ['again', r.again, KEY.again], ['lost', r.lost, unknown ? KEY.unknown : KEY.lost]] as const).filter(([, n]) => n > 0);
  const tooth = (kind: string) => s('svg', { viewBox: '-13 -4 26 34', class: `tooth ${kind}` }, s('path', { d: TOOTH }), kind === 'booked' && bracket(0, 13, 1.05));
  const size = a.asked / each > 60 ? 'many' : a.asked / each > 24 ? '' : 'few';
  return h('figure', { class: 'teeth-box' },
    h('div', { class: `teeth ${size}`, role: 'img', 'aria-label': `${num(a.asked)} people asked: ${groups.map(([, n, words]) => `${num(n)} ${words}`).join(', ')}.` }, groups.flatMap(([kind, n]) => Array.from({ length: count(n) }, () => tooth(kind)))),
    h('figcaption', {}, h('ul', { class: 'teeth-key' }, groups.map(([kind, n, words]) => h('li', { class: kind }, h('span', { class: 'swatch', 'aria-hidden': 'true' }), h('strong', {}, num(n)), ` ${words}`))),
      each > 1 && h('p', { class: 'quiet' }, `Each tooth is about ${each} people.`)));
}
