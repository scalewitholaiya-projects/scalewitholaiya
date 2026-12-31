// The offer builder's moving pictures. All stories in them are made up.
import { EMERALD, GOLD, GOLD_INK, IVORY, MIST, NAVY, beforeAfter, card, fade, move, person, text, tick } from '../art.ts';
import { s } from '../dom.ts';

export type SceneName = 'first' | 'paste' | 'who' | 'after' | 'clear' | 'proof' | 'soon' | 'next' | 'deep' | 'crowd' | 'bricks' | 'boost' | 'name' | 'levels';
const at = (x: number, y: number, ...inside: SVGElement[]) => s('g', { transform: `translate(${x} ${y})` }, inside);
const line = (x: number, y: number, width: number, fill = MIST) => s('rect', { x, y, width, height: 7, rx: 3.5, fill });
const pill = (x: number, y: number, w: number, label: string, fill = EMERALD, ink = IVORY) => at(x, y, s('rect', { width: w, height: 30, rx: 15, fill }), text(w / 2, 20, label, ink, 13, 'middle'));

const SCENES: Record<SceneName, { today: string; after: string; labels: [string, string]; draw: () => SVGElement[] }> = {
  first: {
    today: '“We offer quality cleaning services.” So does everyone else.',
    after: 'Now they can see their own Monday morning in it.',
    labels: ['Before', 'After'],
    draw: () => [
      at(20, 16, card(320, 128),
        fade(1, 0, text(20, 36, 'Quality cleaning services', NAVY, 17), line(20, 56, 210), line(20, 74, 170), text(20, 112, 'Contact us for details.', '#5B6B7C', 13)),
        fade(0, 1, text(20, 34, 'Walk into a clean office', NAVY, 17), text(20, 56, 'every Monday.', NAVY, 17), text(20, 84, 'For busy teams of up to ten', '#5B6B7C', 13), text(20, 112, '80 a week. Start next week.', EMERALD, 14))),
      at(20, 156, s('g', {}, person(38, 14, '#8D5B3E', GOLD)), fade(1, 0, at(84, 10, card(150, 34, MIST), text(75, 22, '“Maybe later.”', NAVY, 13, 'middle'))), fade(0, 1, at(84, 10, card(170, 34, '#7FD8BE'), text(85, 22, '“That’s what I need!”', NAVY, 13, 'middle')))),
    ],
  },
  paste: {
    today: 'Your old words, just as they are.',
    after: 'We spot the useful bits. You tap the ones that are right.',
    labels: ['Your words', 'What we spot'],
    draw: () => [
      at(20, 12, card(320, 86), text(18, 34, 'We clean offices for small teams', NAVY, 15), text(18, 62, 'from 80 a week.', NAVY, 15),
        fade(0, 1, s('rect', { x: 18, y: 40, width: 105, height: 3, fill: GOLD }), s('rect', { x: 146, y: 40, width: 94, height: 3, fill: GOLD }), s('rect', { x: 18, y: 68, width: 106, height: 3, fill: GOLD }))),
      ...([['Clean offices', 20, 114], ['Small teams', 132, 106], ['80 a week', 236, 98]] as const).map(([t, x, w]) => move([x, 172, 0, 0], [x, 130], s('rect', { width: w - 8, height: 34, rx: 17, fill: EMERALD }), text((w - 8) / 2, 22, t, IVORY, 13, 'middle'))),
    ],
  },
  who: {
    today: 'Talk to everyone, and nobody thinks you mean them.',
    after: 'Talk to one kind of person, and they look up.',
    labels: ['Everyone', 'One person'],
    draw: () => [[60, 0.25], [140, 1], [220, 0.25], [300, 0.25]].map(([x, to], i) => fade(0.75, to, person(x, 128, ['#C68863', '#8D5B3E', '#5B3A29', '#A9714B'][i], i === 1 ? GOLD : MIST)))
      .concat(fade(1, 0, at(90, 20, card(180, 44), text(90, 28, '“For everyone!”', NAVY, 15, 'middle'))), fade(0, 1, at(40, 20, card(280, 44), text(140, 28, '“For new mums who need sleep.”', NAVY, 15, 'middle')))),
  },
  after: {
    today: 'What you do: “I keep your accounts.”',
    after: 'What they feel: tax day comes, and they sleep well.',
    labels: ['What you do', 'What they get'],
    draw: () => [
      fade(1, 0, at(60, 30, card(240, 150), text(120, 34, 'Bookkeeping', NAVY, 17, 'middle'), ...[0, 1, 2, 3].map((i) => line(30, 58 + i * 20, [180, 150, 170, 120][i])))),
      fade(0, 1, s('circle', { cx: 290, cy: 48, r: 22, fill: GOLD }), person(110, 98, '#8D5B3E', EMERALD), at(150, 100, card(180, 58), text(90, 25, 'Tax day tomorrow.', NAVY, 14, 'middle'), text(90, 44, 'All done already.', EMERALD, 14, 'middle'))),
    ],
  },
  clear: {
    today: '“How much?” … “It depends.” They stop replying.',
    after: 'They see what they get and what it costs. They can decide.',
    labels: ['Unclear', 'Clear'],
    draw: () => [at(60, 14, card(240, 192), text(20, 34, 'What you get', NAVY, 16),
      ...['Two cakes', 'A name on top', 'Free delivery'].map((t, i) => s('g', {}, fade(1, 0, line(46, 54 + i * 30, 120 - i * 14, '#D3E4DF')), fade(0, 1, tick(28, 58 + i * 30), text(46, 63 + i * 30, t, NAVY, 14)))),
      fade(1, 0, text(20, 170, 'Price: it depends', '#96330f', 15)), fade(0, 1, text(20, 170, '45 in all', EMERALD, 17)))],
  },
  proof: {
    today: '“Trust me, I’m good.” They’ve heard that before.',
    after: 'Show one real thing, and let them judge.',
    labels: ['Just words', 'Something to see'],
    draw: () => [person(62, 116, '#5B3A29', EMERALD),
      fade(1, 0, at(116, 50, card(214, 60), text(107, 36, '“Trust me!”', NAVY, 17, 'middle'))),
      fade(0, 1, at(116, 20, card(214, 170), text(20, 32, 'Look at a sample', NAVY, 15), ...[0, 1, 2].map((i) => s('g', {}, tick(30, 62 + i * 32), line(50, 58 + i * 32, [130, 110, 120][i])))))],
  },
  soon: {
    today: 'They pay, then hear nothing for weeks. They start to worry.',
    after: 'They hold something useful in two days. They relax.',
    labels: ['Long wait', 'Early win'],
    draw: () => [s('rect', { x: 30, y: 116, width: 300, height: 8, rx: 4, fill: MIST }), text(30, 150, 'Day 1', NAVY, 13), text(330, 150, 'Day 10', NAVY, 13, 'end'),
      s('circle', { cx: 324, cy: 120, r: 12, fill: EMERALD }), fade(1, 0, text(180, 90, '? ? ?', GOLD_INK, 24, 'middle')),
      fade(0, 1, s('circle', { cx: 92, cy: 120, r: 12, fill: GOLD }), at(40, 40, card(130, 52), text(65, 23, 'Day 2', EMERALD, 13, 'middle'), text(65, 41, 'First design', NAVY, 14, 'middle')))],
  },
  next: {
    today: '“Contact us.” For what? They put it off.',
    after: 'One small step. It’s easy to say yes.',
    labels: ['Vague', 'One step'],
    draw: () => [at(60, 24, card(240, 172), line(24, 30, 150), line(24, 50, 180), line(24, 70, 120),
      fade(1, 0, text(120, 130, 'Contact us', '#5B6B7C', 15, 'middle')), fade(0, 1, pill(35, 108, 170, 'Reply “sample”'), tick(196, 34)))],
  },
  crowd: {
    today: 'A lovely sandwich, but everyone here has just had lunch.',
    after: 'The same sandwich, next to people who missed lunch. It sells out.',
    labels: ['Wrong crowd', 'Hungry crowd'],
    draw: () => [at(24, 24, card(130, 60), text(65, 27, 'Sandwiches', NAVY, 15, 'middle'), text(65, 47, '4 each', EMERALD, 14, 'middle')),
      fade(1, 0, at(180, 30, card(150, 40, MIST), text(75, 25, '“No thanks, I’m full.”', NAVY, 12, 'middle')), person(230, 128, '#C68863', MIST), person(300, 128, '#8D5B3E', MIST)),
      fade(0, 1, at(176, 30, card(160, 40, '#7FD8BE'), text(80, 25, '“I’ll take two!”', NAVY, 14, 'middle')), ...[90, 160, 230, 300].map((x, i) => person(x, 128, ['#8D5B3E', '#C68863', '#5B3A29', '#A9714B'][i], GOLD)))],
  },
  bricks: {
    today: 'One brick. “You can build a wall with it.”',
    after: 'The same bricks: a step, a bench, a plant pot. Keep thinking.',
    labels: ['One idea', 'Many ideas'],
    draw: () => [...[0, 1, 2, 3, 4, 5].map((i) => { const from: [number, number] = [96 + (i % 3) * 58, 150 - Math.floor(i / 3) * 34], to: [number, number] = [[30, 170], [30, 136], [140, 170], [262, 170], [200, 136], [290, 100]][i] as [number, number]; return move([...from], [...to], s('rect', { width: 52, height: 28, rx: 4, fill: '#C8643C' }), s('rect', { x: 6, y: 6, width: 40, height: 3, rx: 1.5, fill: '#E39A78' })); }),
      fade(1, 0, text(180, 60, 'A wall', NAVY, 17, 'middle')), fade(0, 1, text(56, 122, 'A step', NAVY, 13, 'middle'), text(226, 122, 'A bench', NAVY, 13, 'middle'), text(316, 90, 'A plant pot', NAVY, 13, 'middle'), text(180, 40, 'What else?', GOLD_INK, 19, 'middle'))],
  },
  boost: {
    today: '“It sounds nice. I’ll think about it.”',
    after: 'A gift, a fair promise and a real date. Now it’s easy to decide.',
    labels: ['Maybe later', 'Yes please'],
    draw: () => [person(48, 124, '#5B3A29', EMERALD), fade(1, 0, at(100, 60, card(230, 60), text(115, 36, '“I’ll think about it.”', NAVY, 16, 'middle'))),
      ...['A bonus: your fridge too', 'Not clean? We come back', 'Six new homes this month'].map((t, i) => fade(0, 1, at(100, 18 + i * 62, card(236, 50), tick(24, 25), text(46, 30, t, NAVY, 14))))],
  },
  name: {
    today: '“House cleaning.” Next to ten others with the same name.',
    after: '“The Weekend Back Clean.” Now they want to know more.',
    labels: ['Plain name', 'New name'],
    draw: () => [...[0, 1, 2].map((i) => fade(1, 0.2, at(30, 18 + i * 62, card(300, 50, MIST), text(150, 31, 'House cleaning', NAVY, 16, 'middle')))),
      fade(0, 1, at(20, 62, card(320, 90), text(160, 40, 'The Weekend Back Clean', NAVY, 21, 'middle'), text(160, 66, 'for working parents', EMERALD, 15, 'middle')))],
  },
  levels: {
    today: 'It’s hard to climb when you can’t see the next step.',
    after: 'One step at a time. You always know which one is next.',
    labels: ['Today', 'Next step'],
    draw: () => [...[0, 1, 2, 3, 4].map((i) => s('rect', { x: 24 + i * 64, y: 176 - i * 26, width: 58, height: 30 + i * 26, rx: 5, fill: i < 2 ? EMERALD : MIST })),
      ...[1, 2, 3, 4, 5].map((n, i) => text(53 + i * 64, 196 - i * 26 + i * 13, String(n), i < 2 ? IVORY : NAVY, 15, 'middle')),
      move([53, 88], [117, 62], person(0, 0, '#8D5B3E', GOLD)), fade(0, 1, tick(53, 152))],
  },
  deep: {
    today: 'It’s a good offer. A few small worries still hold people back.',
    after: 'Fix one worry at a time, and the way gets clear.',
    labels: ['Now', 'Stronger'],
    draw: () => [person(48, 118, '#8D5B3E', GOLD), ...['Will it work?', 'How long?', 'Is it hard?'].map((t, i) => move([96 + i * 78, 126 - i * 40], [96 + i * 78, 178, 0, 0], card(96, 34, MIST), text(48, 22, t, NAVY, 12, 'middle'))),
      fade(0, 1, s('path', { d: 'M96 150H288', stroke: GOLD, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-dasharray': '2 12' }), tick(314, 150), text(200, 128, 'A clear way to yes', NAVY, 15, 'middle'))],
  },
};
export function scene(name: string): HTMLElement {
  const { today, after, labels, draw } = SCENES[name as SceneName];
  const svg = s('svg', { viewBox: '0 0 360 220', role: 'img', 'aria-label': `Illustration. ${today} ${after}` }, draw());
  return beforeAfter('', [today, after], svg, (on) => svg.classList.toggle('after', on), 2800, labels);
}
