// One dental arch, shared by the 3D scene and the flat drawings, so every arch on the site has the same shape.
// Sizes are close to an average upper arch, in millimetres.

export type ToothKind = 'incisor' | 'canine' | 'premolar' | 'molar';
export type Tooth = { kind: ToothKind; width: number; depth: number; height: number; at: number };

const HALF: Omit<Tooth, 'at'>[] = [
  { kind: 'incisor', width: 8.6, depth: 7, height: 10.6 },
  { kind: 'incisor', width: 6.8, depth: 6.4, height: 9.6 },
  { kind: 'canine', width: 7.8, depth: 8, height: 10.6 },
  { kind: 'premolar', width: 7.1, depth: 9.2, height: 9 },
  { kind: 'premolar', width: 6.9, depth: 9.2, height: 8.6 },
  { kind: 'molar', width: 10.3, depth: 11, height: 8 },
  { kind: 'molar', width: 9.6, depth: 10.8, height: 7.6 },
];
const WIDE = 27, DEEP = 43, STEPS = 700;

/** Every tooth, from one end of the arch to the other. "at" is its middle, measured along the curve from the front. */
export const TEETH: Tooth[] = (() => {
  let edge = 0;
  const right = HALF.map((t) => { const at = edge + t.width / 2; edge += t.width; return { ...t, at }; });
  return [...right.map((t) => ({ ...t, at: -t.at })).reverse(), ...right];
})();
export const REACH = HALF.reduce((sum, t) => sum + t.width, 0);

const table = (() => {
  const rows = [{ s: 0, t: 0 }];
  let s = 0;
  for (let i = 1; i <= STEPS; i++) {
    const t = (i / STEPS) * 1.75, m = t - 0.875 / STEPS;
    s += Math.hypot(WIDE * Math.cos(m), DEEP * Math.sin(m)) * (1.75 / STEPS);
    rows.push({ s, t });
  }
  return rows;
})();

/** A point on the arch: x runs left to right, z comes towards the lips, and (nx, nz) points outwards. */
export function onArch(s: number) {
  const far = Math.abs(s);
  let low = 0, high = STEPS;
  while (high - low > 1) { const mid = (low + high) >> 1; if (table[mid].s < far) low = mid; else high = mid; }
  const a = table[low], b = table[high];
  const t = (a.t + (b.t - a.t) * Math.min(1, (far - a.s) / (b.s - a.s))) * (s < 0 ? -1 : 1);
  const nx = Math.sin(t) / WIDE, nz = Math.cos(t) / DEEP, size = Math.hypot(nx, nz);
  return { x: WIDE * Math.sin(t), z: DEEP * Math.cos(t) - DEEP * 0.55, nx: nx / size, nz: nz / size };
}

/** The tooth at a place on the curve, and how far across it we are: -1 and 1 are its edges. */
export function toothAt(s: number) {
  const i = TEETH.findIndex((t) => Math.abs(s - t.at) <= t.width / 2 + 0.001);
  const tooth = i < 0 ? TEETH[s < 0 ? 0 : TEETH.length - 1] : TEETH[i];
  return { tooth, across: Math.max(-1, Math.min(1, (s - tooth.at) / (tooth.width / 2))) };
}

/** The outline of a clear aligner seen from above, as an SVG path around 0,0. The front of the arch points down. */
export function alignerOutline(grow = 0): string {
  const outer: string[] = [], inner: string[] = [];
  for (let s = -REACH; s <= REACH + 0.01; s += 0.85) {
    const { tooth, across } = toothAt(s);
    const p = onArch(s), wave = Math.sqrt(Math.max(0, 1 - (0.86 * across) ** 2));
    const out = tooth.depth / 2 * (0.62 + 0.38 * wave) + 1 + grow, back = tooth.depth / 2 * (0.72 + 0.28 * wave) + 0.8 + grow;
    outer.push(`${(p.x + p.nx * out).toFixed(1)} ${(p.z + p.nz * out).toFixed(1)}`);
    inner.unshift(`${(p.x - p.nx * back).toFixed(1)} ${(p.z - p.nz * back).toFixed(1)}`);
  }
  const r = (TEETH[0].depth / 2 + 0.6 + grow).toFixed(1);
  return `M${outer.join('L')}A${r} ${r} 0 0 1 ${inner.join('L')}A${r} ${r} 0 0 1 ${outer[0]}Z`;
}
