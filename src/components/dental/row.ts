import type { Tooth, ToothKind } from './arch';

// Where the teeth sit in the row of reviews. The 3D scene, the flat drawing and the buttons all use this, so they always line up.
// Everything is in millimetres: x runs left to right, y goes up, z comes towards the visitor.

const KINDS: Omit<Tooth, 'at'>[] = [
  { kind: 'incisor', width: 8.8, depth: 7, height: 10.8 },
  { kind: 'incisor', width: 7.2, depth: 6.4, height: 9.8 },
  { kind: 'canine', width: 7.8, depth: 8, height: 10.6 },
  { kind: 'premolar', width: 7.1, depth: 9.2, height: 9 },
  { kind: 'premolar', width: 6.9, depth: 9.2, height: 8.6 },
  { kind: 'molar', width: 9.6, depth: 11, height: 8.4 },
];
export type RowTooth = { kind: ToothKind; width: number; depth: number; height: number; at: number };

/** One tooth for each review: front teeth in the middle, molars at the ends. Any number works. */
export function rowOf(count: number): RowTooth[] {
  const teeth = Array.from({ length: count }, (_, i) => KINDS[Math.min(KINDS.length - 1, Math.floor(Math.abs(i - (count - 1) / 2)))]);
  const all = teeth.reduce((sum, t) => sum + t.width + 0.5, 0);
  let edge = -all / 2;
  return teeth.map((t) => { const at = edge + (t.width + 0.5) / 2; edge += t.width + 0.5; return { ...t, at }; });
}

/** How far the camera stands back, and how tall the picture is. */
export const BACK = 150, TALL = 25;
const LEAD = 5;

export type Frame = { width: number; height: number; /** Pixels in a millimetre. */ scale: number; /** Half of the row that shows at once. */ half: number; /** The size of the circle the row bends around. */ bend: number };

export function frameOf(teeth: RowTooth[], width: number, height: number): Frame {
  const row = Math.max(...teeth.map((t) => t.at + t.width / 2));
  const bendFor = (half: number) => Math.max(54, half * 1.6);
  const wide = bendFor(row) * Math.sin(row / bendFor(row)) * 2 + LEAD * 2;
  // A long row slides along the wire on a phone, so each tooth stays big enough to tap.
  const scale = Math.min(height / TALL, Math.max(width / wide, 4.7));
  const half = Math.min(row, Math.max(12, width / scale / 2 - LEAD / 2));
  return { width, height, scale, half, bend: bendFor(half) };
}

/** Slides a long row so the chosen tooth is in view. */
export function slideFor(teeth: RowTooth[], at: number, frame: Frame): number {
  const row = Math.max(...teeth.map((t) => t.at + t.width / 2)), spare = Math.max(0, row - frame.half);
  return Math.max(-spare, Math.min(spare, teeth[at].at));
}

const EASE = 14;
/** A point on the wire. Past the last tooth it straightens out and runs on to the edge of the picture. */
export function onWire(s: number, frame: Frame) {
  const end = frame.half + 1.5, inside = Math.max(-end, Math.min(end, s)), turn = inside / frame.bend, over = s - inside;
  const rise = Math.min(0.0028, 6 / end ** 2), settle = Math.sign(over) * EASE * (1 - Math.exp(-Math.abs(over) / EASE));
  return {
    x: frame.bend * Math.sin(turn) + over - (1 - Math.cos(turn)) * settle,
    y: 0.8 + rise * inside * inside + 2 * rise * inside * settle,
    z: frame.bend * (Math.cos(turn) - 1) - Math.abs(settle) * Math.abs(Math.sin(turn)),
    turn: turn * Math.exp(-Math.abs(over) / EASE),
  };
}

/** How far along the wire the edge of the picture is. The wire's ends are further from the camera, so they need a little more. */
export function edgeOf(frame: Frame) {
  const end = frame.half + 1.5, last = onWire(end + EASE * 5, frame);
  return ((frame.width / frame.scale / 2) * (BACK - last.z)) / BACK + end + EASE * 5 - last.x;
}

/** The same point on the screen, in pixels from the top left of the picture. */
export function onScreen(p: { x: number; y: number; z: number }, frame: Frame) {
  const near = BACK / (BACK - p.z);
  return { x: frame.width / 2 + p.x * near * frame.scale, y: frame.height / 2 - p.y * near * frame.scale, near };
}
