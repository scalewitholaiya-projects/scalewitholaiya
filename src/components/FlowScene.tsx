'use client';

import { useEffect, useRef } from 'react';
import {
  CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, TorusGeometry, Vector2,
  type BufferGeometry, type Material,
} from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { MARK } from '../../tools/free-tools/src/brand';
import { FLOWS, type FlowKind } from '@/content/flow';
import { toothGeometry, pearlMaterial } from './dental/pieces';
import type { SceneProps } from './Scene3D';
import { EMERALD, GOLD, IVORY, MINT, MIST, NAVY, canvasOf, letters, rounded, startStage, textureOf } from './three/stage';

/** One chat card. */
const WIDE = 1.72, TALL = 0.62, THICK = 0.07;
const LANES = [1.06, -0.06, -1.1];

/** A card's words, with a round mark in front: dots while someone waits, then a tick, or a cross when nobody answered. */
const face = (words: string, ink: string, disc: string, mark: 'wait' | 'tick' | 'cross', text: string) => {
  const [c, g] = canvasOf(768, 276);
  g.fillStyle = disc; g.beginPath(); g.arc(112, 138, 58, 0, 7); g.fill();
  g.strokeStyle = g.fillStyle = IVORY; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (mark === 'wait') { for (const x of [84, 112, 140]) { g.moveTo(x, 138); g.arc(x, 138, 7.5, 0, 7); } g.fill(); }
  else if (mark === 'tick') { g.moveTo(86, 140); g.lineTo(105, 159); g.lineTo(140, 118); g.stroke(); }
  else { g.moveTo(91, 117); g.lineTo(133, 159); g.moveTo(133, 117); g.lineTo(91, 159); g.stroke(); }
  g.fillStyle = ink; g.textBaseline = 'middle';
  let size = 62; do { g.font = `700 ${size}px ${text}`; size -= 2; } while (g.measureText(words).width > 528);
  g.fillText(words, 200, 142);
  return textureOf(c);
};

/** What the chats fly through: our mark, a tooth, a phone or a magnifying glass, held by turning gold rings. */
const hubs = (gold: Material, green: Material, text: string) => {
  const add = (to: Group, g: BufferGeometry, m: Material) => { const mesh = new Mesh(g, m); to.add(mesh); return mesh; };
  const pearl = () => new MeshPhysicalMaterial({ color: IVORY, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: '#3A372E', emissiveIntensity: 0.35 });
  return {
    mark: (hub: Group) => {
      const size = 1.5 / MARK.width;
      const solid = (path: string, depth: number, m: Material, out: number) => {
        const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${path}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));
        const g = new ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSize: 3, bevelThickness: 5, bevelSegments: 2, curveSegments: 5 });
        g.translate(-MARK.width / 2, -MARK.height / 2, -depth / 2);
        // The drawing counts downwards, so it's turned half round, not mirrored, to keep its faces outwards.
        g.rotateX(Math.PI);
        const mesh = add(hub, g, m); mesh.scale.setScalar(size); mesh.position.z = out;
      };
      solid(MARK.letter, 110, pearl(), 0); solid(MARK.arrow, 150, gold, 0);
    },
    tooth: (hub: Group) => {
      const crown = add(hub, toothGeometry({ kind: 'molar', width: 11, depth: 10.6, height: 9, at: 0 }, 1.5), pearlMaterial().pearl);
      crown.geometry.center(); crown.scale.setScalar(0.112); crown.position.y = 0.34;
      // Two roots, narrowing to a soft tip.
      const root = new LatheGeometry(Array.from({ length: 17 }, (_, i) => { const d = i / 16; return new Vector2(0.27 * Math.sqrt(1 - d * d) * (1 - 0.25 * d) + 0.0001, -1.05 * d); }).reverse(), 28);
      for (const side of [-1, 1]) { const m = add(hub, root, crown.material as Material); m.position.set(side * 0.27, 0.12, 0); m.rotation.z = side * 0.13; m.scale.z = 1.25; }
      hub.rotation.x = 0.12;
    },
    phone: (hub: Group) => {
      const body = add(hub, new ExtrudeGeometry(rounded(1, 1.9, 0.16, -0.5, -0.95), { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 8 }), gold); body.position.z = -0.05;
      const [c, g] = canvasOf(512, 1008);
      g.fillStyle = IVORY; g.beginPath(); g.roundRect(0, 0, 512, 1008, 64); g.fill();
      g.fillStyle = EMERALD; g.beginPath(); g.roundRect(0, 0, 512, 150, [64, 64, 0, 0]); g.fill();
      g.fillStyle = IVORY; g.font = `700 46px ${text}`; g.textBaseline = 'middle'; g.fillText('Quiet chats', 48, 82);
      [0, 1, 2, 3].forEach((i) => {
        const mine = i % 2 === 1, y = 200 + i * 190;
        g.fillStyle = mine ? '#CBEBE0' : '#E6E1D5'; g.beginPath(); g.roundRect(mine ? 150 : 40, y, 322, 140, 34); g.fill();
        g.fillStyle = mine ? EMERALD : '#8A94A0'; g.fillRect((mine ? 150 : 40) + 34, y + 44, 220, 14); g.fillRect((mine ? 150 : 40) + 34, y + 80, 150, 14);
      });
      const screen = add(hub, new PlaneGeometry(0.92, 1.82), new MeshBasicMaterial({ map: textureOf(c), transparent: true })); screen.position.z = 0.078;
    },
    glass: (hub: Group) => {
      add(hub, new TorusGeometry(0.82, 0.085, 20, 72), gold);
      const pane = add(hub, new CylinderGeometry(0.8, 0.8, 0.03, 56).rotateX(Math.PI / 2), new MeshPhysicalMaterial({ color: '#BFF0E0', transparent: true, opacity: 0.2, roughness: 0.05, clearcoat: 1, depthWrite: false })); pane.renderOrder = 3;
      const grip = add(hub, new CylinderGeometry(0.1, 0.13, 1.05, 20), green); grip.position.set(0.98, -0.98, 0); grip.rotation.z = Math.PI / 4;
      const neck = add(hub, new CylinderGeometry(0.07, 0.07, 0.22, 16), gold); neck.position.set(0.63, -0.63, 0); neck.rotation.z = Math.PI / 4;
    },
  };
};

/** Chats fly in from the left, pass through the middle and turn over on the way out. It leans towards the mouse and turns with a drag. Decoration only. */
const FlowScene = ({ kind, onReady, onLost }: SceneProps & { kind: FlowKind }) => {
  const holder = useRef<HTMLDivElement>(null);
  const told = useRef({ onReady, onLost });
  told.current = { onReady, onLost };

  useEffect(() => {
    const box = holder.current!, { hub: middle, chats } = FLOWS[kind], bad = kind === 'audit', back = kind.startsWith('win-back');
    let stop: (() => void) | undefined, gone = false;

    letters().then(({ text }) => {
      if (gone) return;
      stop = startStage(box, { rest: [0.16, -0.16, 0], near: 8.1, wide: 11.2, lean: 0.5, turn: 1, onLost: () => told.current.onLost(), build: (world) => {
        const gold = new MeshStandardMaterial({ color: '#DDB23A', metalness: 0.9, roughness: 0.26, emissive: '#6B4E08', emissiveIntensity: 0.5 });
        const green = new MeshPhysicalMaterial({ color: '#0D7E66', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
        const hub = new Group(); world.add(hub);
        hubs(gold, green, text)[middle](hub);

        // Two gold rings turn around the middle, each with a small bead of light.
        const rings = [1.34, 1.52].map((r, i) => {
          const ring = new Group(), bead = new Mesh(new CylinderGeometry(0.075, 0.075, 0.16, 16), new MeshStandardMaterial({ color: i ? MINT : IVORY, emissive: i ? MINT : IVORY, emissiveIntensity: 0.5 }));
          bead.position.x = r;
          ring.add(new Mesh(new TorusGeometry(r, i ? 0.018 : 0.034, 12, 120), gold), bead); world.add(ring);
          return ring;
        });
        // A soft stage under it all.
        const floor = new Group(); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.78; world.add(floor);
        floor.add(new Mesh(new RingGeometry(1.1, 1.13, 90), new MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.5, side: DoubleSide })), new Mesh(new RingGeometry(1.85, 1.87, 90), new MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.3, side: DoubleSide })));

        const plate = new ExtrudeGeometry(rounded(WIDE, TALL, 0.16, -WIDE / 2, -TALL / 2), { depth: THICK, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
        plate.translate(0, 0, -THICK / 2);
        const cards = chats.map(([asked, then], i) => {
          const card = new Group(), won = i === chats.length - 1;
          // Ivory on the way in. On the way out: emerald, gold for the last one, or red when it was lost.
          const before = new MeshStandardMaterial({ color: back ? MIST : IVORY, roughness: 0.55 });
          const after = bad ? new MeshStandardMaterial({ color: '#B4452F', roughness: 0.5 }) : won || back ? new MeshStandardMaterial({ color: '#D9AE2B', metalness: 0.25, roughness: 0.5, emissive: '#5A4206', emissiveIntensity: 0.3 }) : green.clone();
          const body = new Mesh(plate, before); card.add(body);
          const words = (map: ReturnType<typeof face>, behind: boolean) => { const m = new Mesh(new PlaneGeometry(WIDE, TALL), new MeshBasicMaterial({ map, transparent: true })); m.position.z = (behind ? -1 : 1) * (THICK / 2 + 0.018); if (behind) m.rotation.y = Math.PI; card.add(m); };
          const dark = !bad && (won || back);
          words(face(asked, NAVY, back ? '#6B7B8C' : '#8A94A0', 'wait', text), false);
          words(face(then, dark ? NAVY : IVORY, dark ? EMERALD : bad ? '#7E2B1B' : '#0A5747', bad ? 'cross' : 'tick', text), true);
          world.add(card);
          return { card, body, before, after };
        });

        return (dt, clock) => {
          rings[0].rotation.set(1.18 + Math.sin(clock * 0.3) * 0.12, clock * 0.32, clock * 0.5);
          rings[1].rotation.set(-0.95, clock * -0.24, clock * -0.38);
          hub.rotation.y = Math.sin(clock * 0.6) * (middle === 'glass' ? 0.25 : 0.42);
          hub.position.y = Math.sin(clock * 1.1) * 0.05;
          cards.forEach(({ card, body, before, after }, i) => {
            const t = (clock * 0.055 + 0.08 + i / cards.length) % 1, over = MathUtils.smootherstep(t, 0.4, 0.6);
            const swing = Math.PI * (0.06 + t * 0.88);
            // Won-back customers come home, so they fly the other way.
            card.position.set(-Math.cos(swing) * 1.86 * (back ? -1 : 1), LANES[i % 3] * (1 - 0.3 * Math.sin(swing)) + Math.sin(clock * 1.2 + i * 2) * 0.04, 0.95 - Math.sin(swing) * 2.35);
            card.rotation.set(0, over * Math.PI + Math.cos(swing) * 0.32, Math.sin(clock * 0.9 + i) * 0.03);
            card.scale.setScalar(Math.max(0.001, MathUtils.smoothstep(t, 0, 0.09) * (1 - MathUtils.smoothstep(t, 0.91, 1))));
            body.material = over < 0.5 ? before : after;
          });
        };
      } });
      if (stop) told.current.onReady();
    }).catch(() => {});
    return () => { gone = true; stop?.(); };
  }, [kind]);

  return <div ref={holder} className="scene-3d-canvas" aria-hidden="true" />;
};

export default FlowScene;
