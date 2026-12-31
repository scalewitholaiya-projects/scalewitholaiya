// The growth plan's moving pictures. All stories in them are made up.
import { EMERALD, GOLD, GOLD_INK, MINT, MIST, NAVY, PAPER, beforeAfter, card, fade, move, person, text, tick } from '../art.ts';
import type { Pose } from '../art.ts';
import { s } from '../dom.ts';

export type SceneName = 'first' | 'join' | 'owner';

const SCENES: Record<SceneName, { today: string; after: string; labels: [string, string]; draw: () => SVGElement[] }> = {
  first: {
    today: 'Everything shouts at once, so nothing gets finished.',
    after: 'One thing first. The rest can wait its turn.',
    labels: ['Everything at once', 'One thing first'],
    draw: () => {
      const jobs: [string, Pose, Pose][] = [
        ['Reply to messages', [22, 34, -7], [60, 16]],
        ['Post something new', [146, 50, 6], [60, 88, 0, 0.55]],
        ['Fix the price list', [30, 96, 5], [60, 130, 0, 0.4]],
        ['Chase payments', [140, 132, -6], [60, 172, 0, 0.28]],
      ];
      return jobs.map(([name, from, to], i) => move(from, to, i
        ? card(190, 34) : s('g', {}, fade(1, 0, card(190, 34)), fade(0, 1, s('rect', { width: 240, height: 54, rx: 12, fill: GOLD }))),
        i ? text(16, 22, name, NAVY, 14) : s('g', {}, fade(1, 0, text(16, 22, name, NAVY, 14)), fade(0, 1, text(58, 34, name, NAVY, 16), s('circle', { cx: 30, cy: 27, r: 15, fill: NAVY }), text(30, 33, '1', GOLD, 17, 'middle'))),
        ...(i ? [fade(1, 0, s('circle', { cx: 170, cy: 17, r: 9, fill: '#B3401F' }), text(170, 22, '!', '#fff', 13, 'middle'))] : [])));
    },
  },
  join: {
    today: 'Your business, your money and your time, all in different places.',
    after: 'One plan. They sit side by side, and point to one first step.',
    labels: ['In pieces', 'In one plan'],
    draw: () => {
      const parts: [string, string, Pose, Pose][] = [
        ['How you run', MINT, [14, 34, -8], [82, 52]],
        ['Your sales', GOLD, [156, 66, 7], [82, 92]],
        ['Your time', MIST, [96, 150, -4], [82, 132]],
      ];
      return [
        fade(0, 1, s('rect', { x: 62, y: 10, width: 236, height: 200, rx: 14, ...PAPER }), text(82, 38, 'Your plan', NAVY, 16)),
        ...parts.map(([name, fill, from, to]) => move(from, to, s('rect', { width: 156, height: 32, rx: 8, fill }), text(14, 21, name, NAVY, 14), fade(0, 1, tick(180, 16)))),
        fade(0, 1, text(82, 194, 'First step: Monday', EMERALD, 14)),
      ];
    },
  },
  owner: {
    today: '“Somebody should do that.” Nobody does.',
    after: 'Amina has it. By Friday, it’s done.',
    labels: ['Nobody’s job', 'One name on it'],
    draw: () => [
      fade(1, 0.3, person(70, 118, '#8D5B3E', GOLD)), person(180, 118, '#D9A77F', EMERALD), fade(1, 0.3, person(290, 118, '#C68A5E', MIST)),
      fade(1, 0, ...[70, 180, 290].map((x) => text(x, 92, '?', NAVY, 22, 'middle'))),
      move([108, 16, -4, 0.7], [108, 34], card(144, 40), text(14, 25, 'Call customers'), fade(0, 1, tick(126, 20))),
      fade(0, 1, text(180, 196, 'Amina', GOLD_INK, 15, 'middle')),
    ],
  },
};

export function scene(name: SceneName): HTMLElement {
  const { today, after, labels, draw } = SCENES[name];
  const svg = s('svg', { viewBox: '0 0 360 220', role: 'img', 'aria-label': `Illustration. ${today} ${after}` }, draw());
  return beforeAfter('', [today, after], svg, (on) => svg.classList.toggle('after', on), 2800, labels);
}
