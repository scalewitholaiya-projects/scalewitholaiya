// The checklist's moving pictures. All stories in them are made up.
import { EMERALD, GOLD, IVORY, MINT, MIST, NAVY, beforeAfter, card, fade, move, person, text, tick } from '../art.ts';
import type { Pose } from '../art.ts';
import { s } from '../dom.ts';

export type SceneName = 'repeat' | 'pick' | 'minutes' | 'check';

const SCENES: Record<SceneName, { today: string; after: string; labels?: [string, string]; draw: () => SVGElement[] }> = {
  repeat: {
    today: 'The same answer, typed five times before lunch.',
    after: 'The drafts are waiting. You read each one, then send it.',
    draw: () => [
      person(48, 112, '#8D5B3E', GOLD),
      ...[0, 1, 2, 3, 4].map((i) => move([104 + (i % 2) * 14, 8 + i * 42, i % 2 ? 2 : -2], [112, 8 + i * 42], card(226, 34),
        fade(1, 0, text(14, 22, 'Typing “We open at 9…”')), fade(0, 1, text(14, 22, 'Draft: “We open at 9.”'), tick(206, 17)))),
    ],
  },
  pick: {
    today: 'Everything feels like a job for a system.',
    after: 'Start with one. Keep a person on the risky ones.',
    labels: ['All at once', 'One at a time'],
    draw: () => {
      const jobs: [string, Pose, Pose][] = [
        ['Common questions', [30, 40, -5], [60, 16]],
        ['Price reminders', [92, 82, 4], [60, 84]],
        ['Paying bills', [36, 142, 3], [60, 152]],
      ];
      return jobs.map(([name, from, to], i) => move(from, to, card(250, 52, i === 0 ? IVORY : i === 1 ? MIST : IVORY), text(16, 31, name, NAVY, 15),
        fade(0, 1, i === 2
          ? s('g', {}, s('rect', { x: 146, y: 12, width: 92, height: 28, rx: 14, fill: NAVY }), text(192, 31, 'You do this', GOLD, 13, 'middle'))
          : s('g', {}, s('circle', { cx: 220, cy: 26, r: 14, fill: i ? NAVY : EMERALD }), text(220, 31, String(i + 1), IVORY, 14, 'middle')))));
    },
  },
  minutes: {
    today: 'Say a job takes 6 minutes, 40 times a week. That’s 4 hours.',
    after: 'Checking a draft takes 2 minutes. That’s 1 hour 20 minutes.',
    labels: ['By hand', 'Checking drafts'],
    // Each block is 10 minutes: 24 by hand, 8 when checking.
    draw: () => [
      ...Array.from({ length: 24 }, (_, i) => {
        const x = 24 + (i % 8) * 40, y = 26 + Math.floor(i / 8) * 44;
        return move([x, y], [x, y, 0, i < 8 ? 1 : 0.12], s('rect', { width: 32, height: 34, rx: 6, fill: i < 8 ? GOLD : MIST }));
      }),
      fade(1, 0, text(180, 192, '4 hours a week', IVORY, 18, 'middle')), fade(0, 1, text(180, 192, '1 hour 20 minutes a week', IVORY, 18, 'middle')),
    ],
  },
  check: {
    today: 'A draft goes straight out with last year’s price.',
    after: 'A person reads it first and puts the price right.',
    labels: ['No check', 'With a check'],
    draw: () => [
      s('path', { d: 'M30 150h300', stroke: '#33465f', 'stroke-width': 3 }),
      person(180, 96, '#8D5B3E', EMERALD), person(316, 96, '#C68A5E', GOLD),
      text(180, 172, 'You', MIST, 13, 'middle'), text(316, 172, 'Customer', MIST, 13, 'middle'),
      fade(1, 0, s('rect', { x: 150, y: 74, width: 60, height: 78, fill: '#1c2c43' })), fade(1, 0, text(180, 112, 'Skipped', MIST, 13, 'middle')),
      move([232, 20], [96, 20], card(116, 40), fade(1, 0, text(14, 25, 'Price: 50')), fade(0, 1, text(14, 25, 'Price: 65'), tick(98, 20))),
      fade(1, 0, text(28, 45, 'Old price sent', IVORY, 14)), fade(0, 1, s('circle', { cx: 226, cy: 40, r: 5, fill: MINT }), text(240, 45, 'Fixed first', IVORY, 14)),
    ],
  },
};

export function scene(name: SceneName): HTMLElement {
  const { today, after, labels, draw } = SCENES[name];
  const svg = s('svg', { viewBox: '0 0 360 220', role: 'img', 'aria-label': `Illustration. ${today} ${after}` }, draw());
  return beforeAfter('', [today, after], svg, (on) => svg.classList.toggle('after', on), 2800, labels);
}
