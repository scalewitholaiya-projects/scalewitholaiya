// The check's pictures: a chat that goes quiet, the wire that fills as they answer, and one tooth for every person who asked.
// The check for every other business has a chat bubble in place of each tooth, and a plain row of steps in place of the wire.
// The teeth and the bracket have the same shapes as the ones on the website (src/components/dental/Drawings.tsx).
import { calm } from '../art.ts';
import { h, s } from '../dom.ts';
import type { Answers, Result } from './model.ts';
import type { Words } from './words.ts';

const TOOTH = 'M-9 2.6C-9.9 8-11 13-10.6 18.7C-10.3 24.2-8.8 26-5.7 26Q0 25.6 5.7 26C8.8 26 10.3 24.2 10.6 18.7C11 13 9.9 8 9 2.6C6.6-2.1-6.6-2.1-9 2.6Z';
const bracket = (x: number, y: number, k = 1) => s('g', { transform: `translate(${x} ${y}) scale(${k})` },
  s('rect', { x: -6, y: -6, width: 12, height: 12, rx: 3.4, class: 'tie' }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => s('rect', { x: a * 3.1 - 2.2, y: b * 3.3 - 2.3, width: 4.4, height: 4.6, rx: 1.2, class: 'metal' }))));

const BUBBLE = 'M-7 1H7A4 4 0 0 1 11 5V14A4 4 0 0 1 7 18H-1L-6.5 23.5V18H-7A4 4 0 0 1-11 14V5A4 4 0 0 1-7 1Z';
const tick = () => s('path', { d: 'M-4.4 9.6L-1.2 12.8L4.8 6.4', class: 'bubble-tick' });
type Look = Words['LOOK'];

/** One bracket for each question, on one gold wire, or one plain step for each. It fills as they answer. */
export function wire(total: number, done: number, look: Look): Element {
  if (look !== 'dental') return h('div', { class: 'progress seven', 'aria-hidden': 'true' }, Array.from({ length: total }, (_, i) => h('span', { class: i < done ? 'done' : '' })));
  const x = (i: number) => 24 + (i * 292) / (total - 1), y = (i: number) => { const t = i / (total - 1); return 12 + 56 * t * (1 - t); };
  return s('svg', { viewBox: '0 0 340 40', class: 'wire', 'aria-hidden': 'true' },
    s('path', { d: 'M4 8Q170 44 336 8', class: 'wire-line' }),
    Array.from({ length: total }, (_, i) => s('g', { class: i < done ? 'on' : '' }, bracket(x(i), y(i), 1.15))));
}

/** A phone with one chat on it. The lines arrive one by one, unless they asked for less motion. */
export function chat(w: Words): HTMLElement {
  return h('figure', { class: `chat${calm() ? ' still' : ''}` },
    h('div', { class: 'chat-phone' },
      h('div', { class: 'chat-top' }, s('svg', { viewBox: '-14 -5 28 34', 'aria-hidden': 'true' }, s('path', { d: w.LOOK === 'dental' ? TOOTH : BUBBLE })), h('span', {}, w.CHAT.name)),
      h('ol', {}, w.CHAT.lines.map(([who, words], i) => h('li', { class: `${who} n${i}` }, who !== 'time' && h('span', { class: 'visually-hidden' }, `${who === 'you' ? w.CHAT.you : w.CHAT.them}: `), words)))),
    h('figcaption', {}, w.COPY.chatNote));
}

/** Everyone who asked, as teeth or as chat bubbles. Past 120 people, each one stands for several, and the key says so. */
export function teeth(a: Answers, r: Result, w: Words): HTMLElement {
  const { KEY, num } = w, dental = w.LOOK === 'dental';
  const each = Math.max(1, Math.ceil(a.asked / 120)), unknown = a.second === 'unknown', count = (n: number) => (n ? Math.max(1, Math.round(n / each)) : 0);
  const groups = ([['booked', a.booked, KEY.booked], ['again', r.again, KEY.again], ['lost', r.lost, unknown ? KEY.unknown : KEY.lost]] as const).filter(([, n]) => n > 0);
  const tooth = (kind: string) => s('svg', { viewBox: '-13 -4 26 34', class: `tooth ${kind}` }, s('path', { d: dental ? TOOTH : BUBBLE }), kind === 'booked' && (dental ? bracket(0, 13, 1.05) : tick()));
  const size = a.asked / each > 60 ? 'many' : a.asked / each > 24 ? '' : 'few';
  return h('figure', { class: 'teeth-box' },
    h('div', { class: `teeth ${size}`, role: 'img', 'aria-label': `${num(a.asked)} people asked: ${groups.map(([, n, words]) => `${num(n)} ${words}`).join(', ')}.` }, groups.flatMap(([kind, n]) => Array.from({ length: count(n) }, () => tooth(kind)))),
    h('figcaption', {}, h('ul', { class: 'teeth-key' }, groups.map(([kind, n, words]) => h('li', { class: kind }, h('span', { class: 'swatch', 'aria-hidden': 'true' }), h('strong', {}, num(n)), ` ${words}`))),
      each > 1 && h('p', { class: 'quiet' }, `Each ${dental ? 'tooth' : 'bubble'} is about ${each} people.`)));
}
