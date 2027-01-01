// The pictures used only by the business check.
import { DENTAL, say } from '../side.ts';
import { h, s } from '../dom.ts';
import { EMERALD, GOLD, IVORY, MINT, MIST, NAVY, SOFT, beforeAfter, card, fade, move, person, text, tick } from '../art.ts';
import type { Pose } from '../art.ts';
import { AREA_INFO } from './data.v1.ts';
import type { Answer, Area } from './data.v1.ts';

/** Three small bars for 0 to 3; a question mark or dash for the other two. */
export function level(a: Answer): HTMLElement {
  if (a === 'U' || a === 'X') return h('span', { class: 'level sign', 'aria-hidden': 'true' }, a === 'U' ? '?' : '–');
  return h('span', { class: 'level', 'aria-hidden': 'true' }, [1, 2, 3].map((n) => h('i', { class: Number(a) >= n ? 'on' : '' })));
}

// ---------- scenes ----------

const SCENES: Record<Area, () => SVGElement[]> = {
  Direction: () => {
    const scattered: Pose[] = [[95, 60, 200], [150, 175, 80], [205, 50, 130], [250, 160, -160], [120, 115, -70], [300, 110, 95], [190, 120, 250]];
    return [
      person(48, 140, '#D9A77F', EMERALD),
      s('path', { d: 'M318 52v92', stroke: MIST, 'stroke-width': 4, 'stroke-linecap': 'round' }),
      fade(0.25, 1, s('path', { d: 'M318 50l-42 14 42 14z', fill: GOLD })),
      ...scattered.map((from, i) => move(from, [92 + i * 28, 168 - i * 12, -23],
        s('path', { d: 'M-12 0H8M2-6l7 6-7 6', fill: 'none', stroke: i % 3 ? NAVY : EMERALD, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))),
    ];
  },
  Marketing: () => {
    const start: [number, number][] = [[60, 60], [118, 118], [160, 45], [215, 95], [290, 60], [320, 130], [85, 145], [185, 140], [250, 40], [140, 85], [275, 110], [35, 105]];
    // Column (0 to 2), height in the column, and whether that person paid.
    const end: [number, number, boolean][] = [[0, 0, true], [0, 1, false], [0, 2, false], [0, 3, false], [0, 4, false], [1, 0, true], [1, 1, true], [1, 2, true], [2, 0, true], [2, 1, true], [2, 2, false], [2, 3, false]];
    return [
      ...['Instagram', 'Friends', 'Google'].map((name, i) => fade(0.35, 1, text(80 + i * 100, 202, name, NAVY, 13, 'middle'))),
      s('path', { d: 'M35 182h290', stroke: MIST, 'stroke-width': 2 }),
      ...start.map(([x, y], i) => {
        const [col, row, paid] = end[i];
        return move([x, y], [80 + col * 100, 164 - row * 29],
          s('circle', { r: 12, fill: MIST }), fade(1, 0, text(0, 5, '?', NAVY, 14, 'middle')),
          fade(0, 1, s('circle', { r: 12, fill: paid ? GOLD : MINT })));
      }),
    ];
  },
  Sales: () => {
    const names = ['Maryam', 'James', 'Aisha', 'Tom', 'Fatima'];
    const days = ['Mon', 'Tue', 'Tue', 'Wed', 'Thu'];
    const from: Pose[] = [[20, 40, -9], [152, 74, 8, 0.75], [14, 108, 7, 0.4], [146, 150, -8, 0.55], [30, 172, 3, 0.3]];
    return names.map((name, i) => move(from[i], [80, 14 + i * 39],
      card(200, 32), text(14, 21, name), fade(0, 1, text(118, 21, days[i], EMERALD), tick(180, 16)), fade(1, 0, text(150, 21, '…', '#5B6B7C', 16))));
  },
  Support: () => {
    const ask = () => [card(196, 34), text(14, 22, DENTAL ? 'Is my retainer ready?' : 'Where is my order?')];
    return [
      person(48, 130, '#8D5B3E', GOLD),
      move([100, 24], [100, 50], ...ask()),
      move([112, 74], [100, 50, 0, 0], ...ask()),
      move([124, 124], [100, 50, 0, 0], ...ask()),
      fade(1, 0, text(222, 186, 'No reply yet', SOFT, 13, 'middle')),
      move([150, 150, 0, 0], [130, 104], card(200, 52, EMERALD), text(14, 22, DENTAL ? 'It’s here. Could you' : 'It’s on the way. It', IVORY), text(14, 40, DENTAL ? 'come in on Tuesday?' : 'arrives on Tuesday.', IVORY)),
      fade(0, 1, tick(330, 104)),
    ];
  },
  Operations: () => {
    const from: Pose[] = [[24, 20, 9], [112, 92, -8], [14, 130, -5], [110, 150, 7]];
    const steps = DENTAL ? ['Arrival', 'Form', 'Room ready', 'Next visit'] : ['Order in', 'Prepare', 'Check', 'Deliver'];
    return [
      fade(0, 1, s('path', { d: 'M62 40v150', stroke: EMERALD, 'stroke-width': 3, 'stroke-dasharray': '4 6' })),
      ...[2, 0, 3, 1].map((step, i) => move(from[i], [44, 16 + step * 49],
        card(236, 38), s('circle', { cx: 18, cy: 19, r: 12, fill: NAVY }),
        fade(1, 0, text(18, 24, '?', IVORY, 13, 'middle')), fade(0, 1, text(18, 24, String(step + 1), GOLD, 13, 'middle'), tick(214, 19)),
        text(42, 24, steps[step]))),
    ];
  },
  'Data and AI': () => [
    s('path', { d: 'M72 150h216', stroke: MIST, 'stroke-width': 2, 'stroke-dasharray': '3 7' }),
    // The AI helper
    s('path', { d: 'M46 96v-12', stroke: MINT, 'stroke-width': 3 }), s('circle', { cx: 46, cy: 81, r: 4, fill: MINT }),
    s('rect', { x: 20, y: 96, width: 52, height: 42, rx: 10, fill: MINT }), s('circle', { cx: 37, cy: 115, r: 4, fill: NAVY }), s('circle', { cx: 55, cy: 115, r: 4, fill: NAVY }),
    text(46, 176, 'AI', NAVY, 13, 'middle'),
    fade(0.12, 1, person(180, 104, '#D9A77F', EMERALD), text(180, 176, 'You check', NAVY, 13, 'middle')),
    person(314, 104, '#8D5B3E', GOLD), text(314, 176, say('Customer'), NAVY, 13, 'middle'),
    move([196, 22], [196, 22], card(144, 40),
      fade(1, 0, text(12, 25, 'Price: 50'), s('circle', { cx: 122, cy: 20, r: 10, fill: '#B3401F' }), text(122, 25, '!', '#fff', 14, 'middle')),
      fade(0, 1, text(12, 25, 'Price: 500'), tick(122, 20))),
  ],
};

export function scene(area: Area): HTMLElement {
  const { today, after, label } = AREA_INFO[area];
  const svg = s('svg', { viewBox: '0 0 360 220', role: 'img', 'aria-label': `Illustration for ${label}. Today: ${today} With a simple system: ${after}` }, SCENES[area]());
  return beforeAfter('', [today, after], svg, (on) => svg.classList.toggle('after', on), 2600);
}

/** The phone on the first page: the same customer, answered late or straight away. */
export function phone(): HTMLElement {
  const chats: [who: 'them' | 'you' | 'time', text: string][][] = [
    [['time', 'Monday, 9:14 pm'], ['them', 'Hi, how much is it?'], ['time', '9:52 pm'], ['them', 'Hello? Are you there?'], ['time', 'Tuesday, 11:30 am'], ['you', 'Sorry, just seeing this!'], ['them', 'It’s OK. I found someone else.']],
    [['time', 'Monday, 9:14 pm'], ['them', 'Hi, how much is it?'], ['you', 'Hi Maryam! Here are our prices. Would Thursday at 10 suit you?'], ['them', 'Perfect. See you then.'], ['time', 'Added to your list for Thursday']],
  ];
  if (DENTAL) for (const chat of chats) chat[1][1] = 'Hi, how much are braces?';
  const screen = h('div', { class: 'phone-screen' });
  return beforeAfter('chat', ['You were busy. They didn’t wait.', 'A ready reply you wrote earlier goes out straight away.'],
    h('div', { class: 'phone', role: 'img', 'aria-label': say('Example chat. Today: a customer asks for a price at night, waits until the next day and goes elsewhere. With a simple system: they get a ready reply straight away and book.') }, screen),
    (on) => {
      screen.replaceChildren(...chats[on ? 1 : 0].map(([who, words], i) => {
        const bubble = h('p', { class: who, 'aria-hidden': 'true' }, words);
        bubble.style.animationDelay = `${i * 0.55}s`;
        return bubble;
      }));
    }, 6500);
}

/** Score ring. The number beside it carries the meaning. */
export function ring(percent: number | null): SVGElement {
  const length = 2 * Math.PI * 52;
  const arc = s('circle', { cx: 60, cy: 60, r: 52, fill: 'none', stroke: EMERALD, 'stroke-width': 10, 'stroke-linecap': 'round', transform: 'rotate(-90 60 60)', 'stroke-dasharray': length, class: 'arc' });
  arc.style.setProperty('--full', String(length));
  arc.style.strokeDashoffset = String(length * (1 - (percent ?? 0) / 100));
  return s('svg', { viewBox: '0 0 120 120', class: 'ring', 'aria-hidden': 'true' },
    s('circle', { cx: 60, cy: 60, r: 52, fill: 'none', stroke: '#D3E4DF', 'stroke-width': 10 }), percent ? arc : null);
}
