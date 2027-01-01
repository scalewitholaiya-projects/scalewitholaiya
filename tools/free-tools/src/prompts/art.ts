// The prompt library's moving pictures. All stories in them are made up.
import { EMERALD, GOLD, IVORY, MIST, NAVY, PAPER, beforeAfter, card, fade, move, person, text, tick } from '../art.ts';
import type { Pose } from '../art.ts';
import { s } from '../dom.ts';
import { DENTAL } from '../side.ts';

export type SceneName = 'blank' | 'clear' | 'find' | 'fill';

const line = (x: number, y: number, width: number, fill = MIST) => s('rect', { x, y, width, height: 7, rx: 3.5, fill });
const gap = (x: number, y: number, width: number, label: string, value: string) => [
  fade(1, 0, s('rect', { x, y, width, height: 26, rx: 6, fill: '#fbf3d6', stroke: GOLD, 'stroke-dasharray': '4 3' }), text(x + width / 2, y + 18, label, NAVY, 12, 'middle')),
  fade(0, 1, s('rect', { x, y, width, height: 26, rx: 6, fill: EMERALD }), text(x + width / 2, y + 18, value, IVORY, 12, 'middle')),
];

const SCENES: Record<SceneName, { today: string; after: string; labels: [string, string]; draw: () => SVGElement[] }> = {
  blank: {
    today: '“How do I even start this message?”',
    after: 'The words are already there. You add your details.',
    labels: ['Blank page', 'Ready-made'],
    draw: () => [
      person(54, 112, '#8D5B3E', GOLD),
      s('g', { transform: 'translate(116 10)' }, card(214, 200),
        fade(1, 0, s('rect', { x: 20, y: 24, width: 3, height: 22, fill: NAVY })),
        fade(0, 1, text(20, 40, 'Hello, thanks for asking.', NAVY, 14))),
      ...[0, 1, 2].map((i) => move([136, 90 + i * 30, 0, 0], [136, 76 + i * 26], line(0, 0, [172, 150, 164][i]))),
      move([136, 176, 0, 0], [136, 160], s('rect', { width: 84, height: 30, rx: 15, fill: EMERALD }), text(42, 20, 'Ready', IVORY, 13, 'middle')),
    ],
  },
  clear: {
    today: 'You ask for “a reply”. AI makes up the price.',
    after: 'You give it the facts. It uses your real price.',
    labels: ['Vague', 'Clear'],
    draw: () => [
      s('g', { transform: 'translate(20 12)' }, s('rect', { width: 250, height: 74, rx: 14, fill: EMERALD }),
        text(16, 25, 'You', '#cfe9e1', 12),
        fade(1, 0, text(16, 50, 'Write a reply about the price.', IVORY, 14)),
        fade(0, 1, text(16, 46, 'Use only this price: 120.', IVORY, 14), text(16, 64, 'Under 65 words. Don’t guess.', IVORY, 14))),
      s('g', { transform: 'translate(90 112)' }, s('rect', { width: 250, height: 86, rx: 14, ...PAPER }),
        text(16, 25, 'AI tool', '#5B6B7C', 12),
        fade(1, 0, text(16, 50, DENTAL ? '“It’s 85, for everything!”' : '“It’s 85, with free delivery!”', NAVY, 14), text(16, 71, 'Made up', '#96330f', 13)),
        fade(0, 1, text(16, 50, '“It costs 120.”', NAVY, 14), text(16, 71, 'Your real price', EMERALD, 13), tick(224, 45))),
    ],
  },
  find: {
    today: 'So many things to write. Which words do you need?',
    after: 'Answer five quick questions, and see the best fit first.',
    labels: ['Searching', 'Found'],
    draw: () => {
      const cards: [string, Pose, Pose][] = [
        ['Make a plan', [26, 38, -5], [70, 74, 0, 0.25]],
        ['Teach something', [134, 78, 4], [70, 142, 0, 0.25]],
        ['Reply about a price', [40, 138, 3], [70, 12]],
      ];
      return cards.map(([name, from, to], i) => move(from, to, card(200, 52, i === 1 ? '#DCE9E5' : ''), text(16, 31, name, NAVY, 14), i === 2 && fade(0, 1, tick(178, 26)) || s('g')));
    },
  },
  fill: {
    today: 'Look for the spaces. Each one is a detail only you know.',
    after: 'Add your details, and the message is yours.',
    labels: ['Template', 'Filled in'],
    draw: () => [
      s('g', { transform: 'translate(20 14)' }, card(320, 192),
        ...gap(18, 22, 130, DENTAL ? 'the treatment' : 'what you sell', DENTAL ? 'A first visit' : 'The big cake'), text(160, 40, 'costs', NAVY, 14),
        ...gap(206, 22, 92, 'price', '45'),
        text(18, 87, 'and includes', NAVY, 14), ...gap(118, 69, 180, 'what they get', DENTAL ? 'a look and a scan' : 'a name and candles'),
        text(18, 134, 'Does that fit what you need?', NAVY, 14),
        line(18, 158, 120, '#D3E4DF')),
      fade(0, 1, tick(318, 184)),
    ],
  },
};

export function scene(name: SceneName): HTMLElement {
  const { today, after, labels, draw } = SCENES[name];
  const svg = s('svg', { viewBox: '0 0 360 220', role: 'img', 'aria-label': `Illustration. ${today} ${after}` }, draw());
  return beforeAfter('', [today, after], svg, (on) => svg.classList.toggle('after', on), 2800, labels);
}
