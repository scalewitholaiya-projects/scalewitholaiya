// A small web page that gets its missing parts. The business in it is made up.
import { EMERALD, GOLD, IVORY, MIST, NAVY, PAPER, beforeAfter, card, fade, move, text, tick } from '../art.ts';
import { s } from '../dom.ts';
import { DENTAL, say } from '../side.ts';

export function pageScene(): HTMLElement {
  const bar = (x: number, y: number, w: number, fill: string, t = 8) => s('rect', { x, y, width: w, height: t, rx: t / 2, fill });
  const added = (...parts: SVGElement[]) => move([0, 14, 0, 0], [0, 0, 0, 1], ...parts);
  const drawing = s('svg', { viewBox: '0 0 320 228', 'aria-hidden': 'true' },
    s('g', { transform: 'translate(30 10)' }, card(260, 206), s('path', { d: 'M8 0h244a8 8 0 0 1 8 8v16H0V8a8 8 0 0 1 8-8z', fill: '#D3E4DF' }),
      [14, 26, 38].map((cx) => s('circle', { cx, cy: 12, r: 3.5, fill: MIST })), bar(54, 7, 150, '#fff', 10),
      fade(1, 0, text(20, 58, 'Welcome to our website', NAVY, 15)),
      added(text(20, 58, DENTAL ? 'Braces for busy adults' : 'Clean offices, every Monday', NAVY, 15), tick(242, 53)),
      bar(20, 74, 180, '#C9D9D5'), bar(20, 88, 140, '#C9D9D5'),
      added(s('rect', { x: 20, y: 108, width: 150, height: 34, rx: 8, ...PAPER }), text(30, 130, '★★★★★', GOLD, 13), bar(102, 121, 54, '#C9D9D5'), tick(242, 125)),
      added(s('rect', { x: 20, y: 156, width: 150, height: 32, rx: 16, fill: EMERALD }), text(95, 177, 'WhatsApp us', IVORY, 13, 'middle'), tick(242, 172))));
  return beforeAfter('page', [say('A visitor can’t tell what this business does, or how to reach it.'), 'Now they know what they get, who trusts it and what to press.'], drawing, (after) => drawing.classList.toggle('after', after), 1600, ['Before', 'After']);
}
