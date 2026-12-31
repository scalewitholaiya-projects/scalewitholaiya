// The calculator's moving pictures and its one chart.
import { EMERALD, GOLD, GOLD_INK, IVORY, LINE, MINT, MIST, NAVY, PAPER, SOFT, beforeAfter, card, fade, move, person, text, tick } from '../art.ts';
import type { Pose } from '../art.ts';
import { h, s } from '../dom.ts';

export type SceneName = 'leak' | 'count' | 'keep' | 'follow';

const dot = (fill: string) => s('g', {}, s('circle', { cy: -9, r: 7, fill }), s('path', { d: 'M-11 14c0-11 4-15 11-15s11 4 11 15z', fill }));

const SCENES: Record<SceneName, { today: string; after: string; labels?: [string, string]; draw: () => SVGElement[] }> = {
  leak: {
    today: 'Say ten people ask. Two buy. The others hear nothing and walk away.',
    after: 'Now everyone hears back. In this made-up story, four buy.',
    draw: () => {
      const away: Pose[] = [[60, 40, -12, 0.4], [118, 26, 8, 0.3], [176, 44, 14, 0.4], [34, 104, -16, 0.35], [92, 92, 0, 0.45], [150, 104, 10, 0.35], [58, 166, -8, 0.3], [122, 164, 12, 0.4]];
      return [
        // The shop
        s('path', { d: 'M232 76h104v112H232z', ...PAPER }), s('path', { d: 'M224 52h120l8 28H216z', fill: EMERALD }), s('path', { d: 'M270 188v-44h28v44z', fill: NAVY }),
        text(284, 72, 'You', IVORY, 13, 'middle'),
        ...away.map((from, i) => move(from, i < 2 ? [248 + i * 72, 176] : [32 + ((i - 2) % 3) * 50, 76 + Math.floor((i - 2) / 3) * 60, 0, 0.9], dot(i < 2 ? GOLD : MIST), fade(0, i < 2 ? 0 : 1, s('circle', { cx: 13, cy: -17, r: 5, fill: MINT })))),
        ...[0, 1].map((i) => move([260 + i * 48, 176], [271 + i * 26, 206], dot(GOLD))),
      ];
    },
  },
  count: {
    today: 'One customer sends five messages. It looks like five people.',
    after: 'It’s still one person, so count them once.',
    labels: ['What you see', 'What to count'],
    draw: () => {
      const words = ['Hi', 'How much is it?', 'Hello?', 'Do you deliver?', 'Still there?'];
      return [
        person(56, 120, '#8D5B3E', GOLD),
        ...words.map((w, i) => move([106 + (i % 2) * 24, 14 + i * 39], [120, 90, 0, i ? 0 : 1], card(150, 32), fade(1, i ? 1 : 0, text(14, 21, w)), ...(i ? [] : [fade(0, 1, text(14, 21, 'Maryam'))]))),
        fade(1, 0, text(318, 116, '5?', SOFT, 30, 'middle')), fade(0, 1, text(318, 116, '1', GOLD_INK, 38, 'middle')),
      ];
    },
  },
  keep: {
    today: 'A customer pays 500. It feels like you made 500.',
    after: 'Delivering it cost 300, so you really keep 200.',
    labels: ['What they pay', 'What you keep'],
    draw: () => [
      move([40, 66], [22, 66], s('rect', { width: 168, height: 84, rx: 10, fill: MIST }), fade(0, 1, text(84, 38, 'Cost to deliver', NAVY, 14, 'middle'), text(84, 64, '300', NAVY, 22, 'middle'))),
      move([208, 66], [226, 66], s('rect', { width: 112, height: 84, rx: 10, fill: GOLD }), fade(0, 1, text(56, 38, 'You keep', NAVY, 14, 'middle'), text(56, 64, '200', NAVY, 22, 'middle'))),
      fade(1, 0, s('rect', { x: 40, y: 66, width: 280, height: 84, rx: 10, fill: GOLD }), text(180, 104, 'Customer pays', NAVY, 14, 'middle'), text(180, 132, '500', NAVY, 24, 'middle')),
    ],
  },
  follow: {
    today: 'You send the price once. Then life gets busy.',
    after: 'Two friendly reminders go out, and the customer says yes.',
    draw: () => {
      const line = (y: number, day: string, words: string, from: number, fill = '', ink = NAVY) =>
        s('g', {}, fade(from || 0.35, 1, text(20, y + 25, day, SOFT, 13)), move([100, y + (from ? 0 : 14), 0, from], [100, y], card(236, 40, fill), text(14, 25, words, ink)));
      return [
        s('path', { d: 'M86 24v172', stroke: LINE, 'stroke-width': 3 }),
        line(16, 'Monday', 'Here is the price.', 1),
        line(66, 'Thursday', 'Any questions I can help with?', 0),
        line(116, 'Monday', 'Shall I keep your place?', 0),
        line(166, 'Tuesday', 'Yes please! How do I pay?', 0, EMERALD, IVORY),
        fade(0, 1, tick(334, 166)),
        fade(1, 0, text(218, 130, 'No reply. No reminder.', SOFT, 14, 'middle')),
      ];
    },
  },
};

export function scene(name: SceneName): HTMLElement {
  const { today, after, labels, draw } = SCENES[name];
  const svg = s('svg', { viewBox: '0 0 360 220', role: 'img', 'aria-label': `Illustration. ${today} ${after}` }, draw());
  return beforeAfter('', [today, after], svg, (on) => svg.classList.toggle('after', on), 2800, labels);
}

/** Running total month by month. One line, one axis, with every value also in a table below it. */
export function runningChart(points: { month: number; amount: number; label: string }[], paidBack: number | null): HTMLElement {
  const [W, H, left, right, top, bottom] = [640, 290, 12, 12, 20, 70];
  const amounts = points.map((p) => p.amount);
  const high = Math.max(0, ...amounts);
  const low = Math.min(0, ...amounts);
  const span = high - low || 1;
  const last = points.at(-1)!;
  const x = (m: number) => left + (m / last.month) * (W - left - right);
  const y = (a: number) => top + ((high - a) / span) * (H - top - bottom);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.month).toFixed(1)} ${y(p.amount).toFixed(1)}`).join('');
  const label = (cx: number, cy: number, value: string, anchor: string, kind = '') => s('text', { x: cx, y: cy, 'text-anchor': anchor, class: `chart-text ${kind}` }, value);
  const guide = s('line', { y1: top, y2: H - bottom, class: 'chart-guide chart-hover', visibility: 'hidden' });
  const marker = s('circle', { r: 5, class: 'chart-dot chart-hover', visibility: 'hidden' });
  const step = last.month <= 12 ? 3 : last.month <= 24 ? 6 : 12;
  const ticks = points.filter((p) => p.month === 0 || p.month === last.month || (p.month % step === 0 && last.month - p.month >= step / 2));
  const tip = h('p', { class: 'chart-tip', 'aria-hidden': 'true' }, 'Point at the line, or tap it, to see any month.');
  const showPaid = paidBack !== null && paidBack <= last.month;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', class: 'chart', 'aria-label': `Line chart. Month 0: ${points[0].label}. Month ${last.month}: ${last.label}.${showPaid ? ` It earns its cost back after about ${paidBack.toFixed(1)} months.` : ''}` },
    s('path', { d: `${line}L${x(last.month)} ${y(0)}L${x(0)} ${y(0)}z`, class: 'chart-area' }),
    s('line', { x1: left, x2: W - right, y1: y(0), y2: y(0), class: 'chart-zero' }),
    ticks.map((p) => label(x(p.month), H - 10, p.month ? String(p.month) : 'Start', p.month === 0 ? 'start' : p.month === last.month ? 'end' : 'middle')),
    s('path', { d: line, class: 'chart-line' }),
    s('circle', { cx: x(last.month), cy: y(last.amount), r: 5, class: 'chart-dot' }),
    showPaid && [s('circle', { cx: x(paidBack), cy: y(0), r: 5, class: 'chart-paid' }), // The line rises through this point, so the free space is below right or above left.
      paidBack < last.month * 0.6 ? label(x(paidBack) + 8, y(0) + 28, 'Cost earned back', 'start', 'strong') : label(x(paidBack) - 8, y(0) - 12, 'Cost earned back', 'end', 'strong')],
    guide, marker);
  const show = (event: PointerEvent) => {
    const box = svg.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * W;
    const p = points[Math.min(last.month, Math.max(0, Math.round(((at - left) / (W - left - right)) * last.month)))];
    for (const [k, v] of [['x1', x(p.month)], ['x2', x(p.month)], ['visibility', 'visible']]) guide.setAttribute(String(k), String(v));
    for (const [k, v] of [['cx', x(p.month)], ['cy', y(p.amount)], ['visibility', 'visible']]) marker.setAttribute(String(k), String(v));
    tip.textContent = `${p.month ? `Month ${p.month}` : 'Start'}: ${p.label}`;
  };
  svg.addEventListener('pointermove', show as EventListener);
  svg.addEventListener('pointerdown', show as EventListener);
  return h('figure', { class: 'chart-box' }, tip, svg, h('figcaption', { class: 'quiet' }, 'Months from the start. Above the line you’re ahead. Below it you’re still paying off the cost.'));
}
