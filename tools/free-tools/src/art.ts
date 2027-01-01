// Logo, icons and the parts used to draw before-and-after pictures. Drawn as shapes
// in code, so there are no image files. Motion plays once and respects reduced motion.
import { LOGO } from './brand.ts';
import { h, s } from './dom.ts';

export const NAVY = '#0F1B2D';
export const EMERALD = '#0E7C66';
export const GOLD = '#C9A227';
export const IVORY = '#FAF8F3';
export const MINT = '#7FD8BE';
export const MIST = '#A9BDB8';
/** Words and lines drawn straight on the pale panel behind each picture. */
export const SOFT = '#536273';
export const GOLD_INK = '#7D630D';
export const LINE = '#B9D0CA';
/** White paper with a thin edge, so it shows on the pale panel. */
export const PAPER = { fill: '#fff', stroke: '#C3D8D2' };

let unique = 0;

/** Primary logo, for white and pale backgrounds. */
export function logo(): SVGElement {
  return s('svg', { viewBox: `0 0 ${LOGO.width} ${LOGO.height}`, class: 'logo', role: 'img', 'aria-label': 'Scale with Olaiya' },
    LOGO.small.map((d) => s('path', { d, fill: EMERALD, class: 'accent' })),
    s('path', { d: LOGO.word, class: 'ink', fill: NAVY, 'fill-rule': 'evenodd' }),
    s('path', { d: LOGO.arrow, class: 'accent', fill: EMERALD, 'fill-rule': 'evenodd' }));
}

const ICONS: Record<string, string> = {
  D1: 'M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5M12 12l8-8M17 4h3v3',
  D2: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M15.5 9.5l2 2 4-4',
  D3: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  D4: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  M1: 'M4 5h16v11H11l-4 4v-4H4zM8 9h8M8 12h5',
  M2: 'M4 5h16v7H4zM8 8.5h8M13 12v8l2-2 1.500 3 1.500-1-1.500-3h3z',
  M3: 'M12 21s7-6.500 7-11.500a7 7 0 1 0-14 0C5 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  M4: 'M9 12a5 5 0 1 0 0-9 5 5 0 0 0 0 9M15.500 9a6 6 0 1 1-6 7',
  S1: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  S2: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  S3: 'M13 3L5 13h6l-1 8 8-11h-6z',
  S4: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
  C1: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  C2: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  C3: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4M12 8v4l3 2',
  C4: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.500 14c2 2.500 5 2.500 7 0M9 9.500h.01M15 9.500h.01',
  O1: 'M6 4h12v17H6zM9 2.500h6v3H9zM9 11h6M9 15h4',
  O2: 'M9 9h11v11H9zM15 9V4H4v11h5',
  O3: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21M10.500 7.500v3.500M10.500 13.500h.01',
  O4: 'M4 11a7 7 0 0 1 12-4l3 3M19 5v5h-5M20 13a7 7 0 0 1-12 4l-3-3M5 19v-5h5',
  A1: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 15v2',
  A2: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM6 6l12 12',
  A3: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  A4: 'M12 3v8M7 6a8 8 0 1 0 10 0',
  F1: 'M5 21V4M5 4.500h13l-3 4.500 3 4.500H5',
};
const FALLBACK = 'M5 12l5 5L20 7';

export const icon = (id: string) => s('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' },
  s('path', { d: ICONS[id] ?? FALLBACK, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

// ---------- pictures ----------

export type Pose = [x: number, y: number, turn?: number, opacity?: number];

/** A group that glides from its "today" pose to its "with a system" pose. */
export function move(from: Pose, to: Pose, ...children: SVGElement[]): SVGElement {
  const g = s('g', { class: 'move' }, children);
  for (const [name, [x, y, turn = 0, opacity = 1]] of [['b', from], ['a', to]] as const) {
    g.style.setProperty(`--${name}`, `translate(${x}px, ${y}px) rotate(${turn}deg)`);
    g.style.setProperty(`--${name}o`, String(opacity));
  }
  return g;
}
/** Fades in place: present today, with a system, or both. */
export const fade = (from: number, to: number, ...children: SVGElement[]) => move([0, 0, 0, from], [0, 0, 0, to], ...children);
export const text = (x: number, y: number, value: string, fill = NAVY, size = 13, anchor = 'start') =>
  s('text', { x, y, fill, 'font-size': size, 'font-weight': 600, 'text-anchor': anchor }, value);
export const card = (w: number, hh: number, fill = '') => s('rect', { width: w, height: hh, rx: 8, ...(fill ? { fill } : PAPER) });
export const tick = (x: number, y: number) => s('g', {}, s('circle', { cx: x, cy: y, r: 9, fill: MINT }),
  s('path', { d: `M${x - 4} ${y}l3 3 5-6`, fill: 'none', stroke: NAVY, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
export const person = (x: number, y: number, fill: string, shirt: string) => s('g', {},
  s('path', { d: `M${x - 24} ${y + 50}c0-20 10-30 24-30s24 10 24 30z`, fill: shirt }), s('circle', { cx: x, cy: y, r: 14, fill }));

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Two buttons that switch a picture between "today" and "with a system". Plays once by itself. */
export function beforeAfter(kind: string, captions: [string, string], stage: Element, show: (after: boolean) => void, wait: number, labels: [string, string] = ['Today', 'With a simple system']): HTMLElement {
  const caption = h('p', { class: 'scene-caption', 'aria-live': 'off' });
  const buttons = labels.map((label, i) => h('button', { type: 'button', onclick: () => { clearTimeout(timer); caption.setAttribute('aria-live', 'polite'); set(i === 1); } }, label));
  const set = (after: boolean) => {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === after)));
    caption.textContent = captions[after ? 1 : 0];
    show(after);
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  set(false);
  if (!calm()) timer = setTimeout(() => set(true), wait);
  return h('figure', { class: `scene ${kind} no-print` }, h('div', { class: 'switch', role: 'group', 'aria-label': 'Compare' }, buttons), stage, h('figcaption', {}, caption));
}
