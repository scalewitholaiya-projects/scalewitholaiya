import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, MathUtils, MeshPhysicalMaterial, SphereGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { onArch, REACH, TEETH, toothAt, type Tooth } from './arch';

// The shapes for the 3D scene, all worked out here in millimetres. y runs from the gum line up to the biting edge.
const { smoothstep: smooth, lerp } = MathUtils;
const bend = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
const EDGE = { incisor: 0.95, canine: 1.7, premolar: 3.1, molar: 4.1 };

/** One tooth: a rounded block, narrowed at the neck, then shaped by kind. */
export function toothGeometry(tooth: Tooth, fine = 1): BufferGeometry {
  const { kind, width, depth, height } = tooth;
  const ball = new SphereGeometry(1, Math.round(36 * fine), Math.round(26 * fine));
  ball.deleteAttribute('uv'); ball.deleteAttribute('normal');
  const shape = mergeVertices(ball, 1e-4);
  const at = shape.getAttribute('position') as BufferAttribute;
  const front = kind === 'incisor' || kind === 'canine';
  for (let i = 0; i < at.count; i++) {
    let x = bend(at.getX(i), 0.74), z = bend(at.getZ(i), 0.8);
    const up = (bend(at.getY(i), 0.62) + 1) / 2, top = smooth(up, 0.55, 1);
    let y = up;
    x *= lerp(0.72, 1, smooth(up, 0, 0.62));
    z *= lerp(0.8, 1, smooth(up, 0, 0.36));
    if (front) {
      // The back of a front tooth hollows towards a thin edge; its face keeps a gentle curve.
      const thin = smooth(up, 0.2, 1);
      z = z > 0 ? z * lerp(1, 0.42, thin ** 1.5) : z * lerp(1, kind === 'canine' ? 0.42 : 0.16, thin);
      y -= kind === 'canine' ? top * Math.abs(x) * 0.2 : top * (0.03 * x * x);
    } else {
      const across = kind === 'molar' ? 0.13 * Math.exp(-((x / 0.2) ** 2)) : 0;
      y -= top * (0.17 * Math.exp(-((z / 0.24) ** 2)) + across + 0.05 * x * x + 0.05 * z * z);
    }
    at.setXYZ(i, x * width * 0.497, y * height, z * depth * 0.5);
  }
  shape.computeVertexNormals();
  return shape;
}

/** Runs an outline along the arch. The outline gives [distance outwards, height] pairs and closes gently at both ends. */
function along(points: number, steps: number, reach: number, outline: (s: number, k: number) => [number, number]): BufferGeometry {
  const spots: number[] = [], faces: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = lerp(-reach, reach, i / steps);
    const p = onArch(s), close = Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(s) - reach + 4) / 4) ** 2));
    for (let k = 0; k <= points; k++) {
      const [out, y] = outline(s, k / points);
      spots.push(p.x + p.nx * out * close, y, p.z + p.nz * out * close);
      if (i < steps && k < points) { const a = i * (points + 1) + k, b = a + points + 1; faces.push(a, a + 1, b, b, a + 1, b + 1); }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** The polished stand the teeth sit in, rising a little between them. */
export const standGeometry = () => along(22, 200, REACH + 3.4, (s, k) => {
  const { tooth, across } = toothAt(s), turn = k * Math.PI * 2;
  const half = tooth.depth / 2 + 1.5, rise = Math.sin(turn);
  const y = rise > 0 ? bend(rise, 0.6) * (1.1 + 1.5 * across ** 4) : bend(rise, 0.45) * 4.2;
  return [bend(Math.cos(turn), 0.55) * half, y];
});

/** A gold line around the stand. */
export function standLine() {
  const spots: Vector3[] = [];
  for (let s = -REACH; s <= REACH; s += 1.2) { const p = onArch(s), out = toothAt(s).tooth.depth / 2 + 1.35; spots.push(new Vector3(p.x + p.nx * out, -2.4, p.z + p.nz * out)); }
  return new CatmullRomCurve3(spots);
}

/** A clear aligner: a thin shell over the teeth with a scalloped lower edge. */
export const alignerGeometry = () => along(20, 260, REACH, (s, k) => {
  const { tooth, across } = toothAt(s);
  const wave = Math.sqrt(Math.max(0, 1 - (0.84 * across) ** 2));
  const top = tooth.height * lerp(0.9, 1, wave) + 0.9, trim = 0.5 + 1.4 * across ** 2;
  const turn = k * Math.PI, rise = Math.sin(turn) ** 0.55, y = lerp(trim, top, rise);
  const wide = tooth.depth / 2 * lerp(0.74, 1, wave) + 0.7, edge = EDGE[tooth.kind] + 0.6;
  return [bend(Math.cos(turn), 0.42) * lerp(wide, edge, (y / top) ** 1.8), y];
});

/** The two lower edges of the aligner, for a fine line of light around it. */
export function alignerEdge(side: 1 | -1) {
  const spots: Vector3[] = [];
  for (let s = -REACH + 1.5; s <= REACH - 1.5; s += 0.9) {
    const { tooth, across } = toothAt(s), p = onArch(s);
    const out = side * (tooth.depth / 2 * lerp(0.74, 1, Math.sqrt(Math.max(0, 1 - (0.84 * across) ** 2))) + 0.75);
    spots.push(new Vector3(p.x + p.nx * out, 0.5 + 1.4 * across ** 2, p.z + p.nz * out));
  }
  return new CatmullRomCurve3(spots);
}

const block = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);
/** A brace bracket: a base, four wings, and a slot across the middle for the wire. Rounded for close views. */
export const bracketGeometry = (round = false) => {
  const part = (w: number, h: number, d: number, x: number, y: number, z: number) => (round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3).translate(x, y, z) : block(w, h, d, x, y, z));
  const [wide, tall] = round ? [1.05, 1.15] : [1.15, 1.35];
  return mergeGeometries([
    part(round ? 3.1 : 3.5, round ? 2.9 : 3.3, 0.7, 0, 0, 0.35),
    ...[-1, 1].flatMap((x) => [-1, 1].map((y) => part(wide, tall, 1.7, x * (round ? 0.9 : 1.02), y * (round ? 0.98 : 1.05), 1.3))),
    ...[-1, 1].map((y) => part(round ? 2.6 : 3.1, 0.55, 0.9, 0, y * 0.72, 1.05)),
  ])!;
};

/** How far forward the face of a tooth comes at a height, so a bracket can sit on it. */
export function frontAt(shape: BufferGeometry, level: number): number {
  const at = shape.getAttribute('position');
  let out = 0;
  for (let k = 0; k < at.count; k++) if (Math.abs(at.getX(k)) < 1 && Math.abs(at.getY(k) - level) < 1) out = Math.max(out, at.getZ(k));
  return out;
}

/** Where the brackets sit, and the wire that runs through them. */
export function bracketSpots(teeth: BufferGeometry[]) {
  const middle = TEETH.map((tooth, i) => {
    const level = 5.5, out = frontAt(teeth[i], level);
    const p = onArch(tooth.at);
    return { place: new Vector3(p.x + p.nx * out, level, p.z + p.nz * out), turn: Math.atan2(p.nx, p.nz), nx: p.nx, nz: p.nz };
  });
  const wire = new CatmullRomCurve3(middle.map((m) => m.place.clone().add(new Vector3(m.nx * 1.45, 0, m.nz * 1.45))), false, 'centripetal');
  return { middle, wire };
}

const SCREW = 13;
/** An implant: a tapering post with a fine thread, and the collar on top. */
export function implantGeometry(): BufferGeometry {
  const post = new CylinderGeometry(1, 1, SCREW, 56, 220, true);
  const at = post.getAttribute('position') as BufferAttribute;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), y = at.getY(i), down = (SCREW / 2 - y) / SCREW;
    const turn = Math.atan2(z, x) / (Math.PI * 2), phase = (((down * 11 - turn) % 1) + 1) % 1;
    const thread = Math.max(0, 1 - Math.abs(phase - 0.5) * 3.2) * smooth(down, 0.05, 0.14) * (1 - smooth(down, 0.93, 1));
    const r = lerp(2.35, 1.45, down ** 1.4) * (1 - 0.75 * smooth(down, 0.92, 1) ** 3) + thread * 0.62;
    at.setXYZ(i, x * r, y, z * r);
  }
  post.computeVertexNormals();
  const collar = new LatheGeometry([[0, 1.6], [2.05, 1.6], [2.45, 1.2], [2.45, 0], [2.35, -0.3]].reverse().map(([x, y]) => new Vector2(x, y)), 56).translate(0, SCREW / 2, 0);
  const foot = new SphereGeometry(0.42, 20, 12).translate(0, -SCREW / 2, 0);
  return mergeGeometries([post, collar, foot].map((g) => { const flat = g.toNonIndexed(); return flat; }))!;
}
/** The gold piece that joins the implant to the crown. */
export const abutmentGeometry = () => new LatheGeometry([[2.5, 0], [2.75, 0.5], [2.3, 1.4], [1.75, 4.6], [1.5, 5], [0, 5]].map(([x, y]) => new Vector2(x, y)), 48);

/** White ceramic. On a white page each tooth is shaded a little at its edge, set by "edge", so its shape stays clear. */
export function pearlMaterial() {
  const pearl = new MeshPhysicalMaterial({ color: '#F4EFE4', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14 }), edge = { value: 0 };
  pearl.onBeforeCompile = (shader) => {
    shader.uniforms.edge = edge;
    shader.fragmentShader = `uniform float edge;\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(0.20, 0.42, 0.40), edge * pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.2));\n#include <opaque_fragment>');
  };
  return { pearl, edge };
}
