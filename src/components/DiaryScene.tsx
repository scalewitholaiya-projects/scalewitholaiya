'use client';

import { useEffect, useRef } from 'react';
import {
  BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, Shape, type CanvasTexture, type Material,
} from 'three';
import { diaryHabits, diaryTabs } from './SeriesArt';
import { EMERALD, GOLD, IVORY, MIST, NAVY, canvasOf, letters, rounded, startStage, textureOf } from './three/stage';

/** One page, and how thick each half of the book is. */
const W = 1.84, H = 3, THICK = 0.27, COVER = 0.07;
/** The flat drawing's page is 233 wide, so both can be written with the same numbers. */
const PAGE = 1024, UNIT = PAGE / 233;

/** How high the paper lies at this distance from the spine. */
const rise = (x: number) => 0.015 + THICK * (1 - Math.exp(-x / 0.15)) * (1 - 0.28 * (x / W) ** 2);

/** The curved top sheet of one side. */
const sheet = (side: 1 | -1) => {
  const g = new PlaneGeometry(W, H, 36, 14), at = g.attributes.position;
  g.translate((side * W) / 2, 0, 0);
  for (let i = 0; i < at.count; i++) at.setZ(i, rise(Math.abs(at.getX(i))) + 0.006);
  g.computeVertexNormals();
  return g;
};

/** All the paper under it. */
const block = () => {
  const s = new Shape();
  s.moveTo(0, 0); s.lineTo(W, 0);
  for (let i = 40; i >= 0; i--) s.lineTo((i / 40) * W, rise((i / 40) * W));
  const g = new ExtrudeGeometry(s, { depth: H, bevelEnabled: false });
  g.rotateX(Math.PI / 2); g.translate(0, H / 2, 0);
  return g;
};

/** The cut edge of many sheets. */
const edges = (across: boolean) => {
  const [c, g] = canvasOf(32, 32);
  g.fillStyle = '#EFE8D8'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#C9BFA8';
  for (let i = 0; i < 32; i += 8) { if (across) g.fillRect(0, i, 32, 2); else g.fillRect(i, 0, 2, 32); }
  const t = textureOf(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(across ? 1 : 12, across ? 12 : 1);
  return t;
};

/** One page, written with the flat drawing's numbers. */
const page = (left: number, tint: string, write: (g: CanvasRenderingContext2D) => void) => {
  const [c, g] = canvasOf(PAGE, Math.round((PAGE * H) / W));
  g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height);
  g.save(); g.scale(UNIT, UNIT); g.translate(-left, -64); g.lineCap = g.lineJoin = 'round';
  write(g);
  g.restore();
  // The paper gets darker as it goes down into the spine.
  const spine = left < 200 ? PAGE : 0, shade = g.createLinearGradient(spine, 0, spine ? PAGE * 0.8 : PAGE * 0.2, 0);
  shade.addColorStop(0, 'rgba(70,58,32,.42)'); shade.addColorStop(0.35, 'rgba(70,58,32,.12)'); shade.addColorStop(1, 'rgba(70,58,32,0)');
  g.fillStyle = shade; g.fillRect(0, 0, c.width, c.height);
  return textureOf(c);
};

const photoPage = (photo: HTMLImageElement, display: string) => page(42, IVORY, (g) => {
  g.save(); g.translate(156, 190); g.rotate(-0.087);
  g.shadowColor = 'rgba(15,27,45,.28)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
  g.fillStyle = '#FFFFFF'; g.fillRect(-86, -96, 172, 194);
  g.shadowColor = 'transparent';
  g.save(); g.beginPath(); g.rect(-74, -84, 148, 140); g.clip(); g.drawImage(photo, -84, -84, 168, 168); g.restore();
  g.fillStyle = NAVY; g.font = `600 21px ${display}`; g.textAlign = 'center'; g.fillText('Ismail', 0, 83);
  g.globalAlpha = 0.78; g.fillStyle = GOLD; g.fillRect(-30, -108, 60, 22);
  g.restore();
  g.strokeStyle = MIST; g.lineWidth = 3.6;
  [326, 352, 378, 404].forEach((y, i) => { const w = [172, 156, 166, 104][i]; g.beginPath(); g.moveTo(70, y); g.quadraticCurveTo(160, y - 6, 70 + w, y + 4); g.stroke(); });
});

const listPage = (display: string, text: string) => page(275, '#F5F0E4', (g) => {
  g.fillStyle = NAVY; g.font = `600 24px ${display}`; g.fillText('In every episode', 304, 122);
  diaryHabits.forEach((habit, i) => {
    const y = 166 + i * 52;
    g.fillStyle = EMERALD; g.beginPath(); g.arc(318, y, 12, 0, 7); g.fill();
    g.strokeStyle = IVORY; g.lineWidth = 3; g.beginPath(); g.moveTo(313, y); g.lineTo(317, y + 4); g.lineTo(324, y - 4); g.stroke();
    g.fillStyle = NAVY; g.font = `500 15px ${text}`; g.fillText(habit, 339, y + 5.5);
    g.strokeStyle = MIST; g.lineWidth = 1.2; g.beginPath(); g.moveTo(340, y + 20); g.lineTo(484, y + 20); g.stroke();
  });
  g.strokeStyle = NAVY; g.lineWidth = 2.6; g.beginPath(); g.moveTo(312, 412); g.quadraticCurveTo(352, 398, 388, 410); g.stroke();
});

const label = (name: string, ink: string, text: string) => {
  const [c, g] = canvasOf(256, 128);
  g.fillStyle = ink; g.font = `700 40px ${text}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 66, 236);
  return textureOf(c);
};

const coverFace = (display: string) => {
  const [c, g] = canvasOf(640, 1024);
  g.strokeStyle = g.fillStyle = '#E0B93A'; g.lineWidth = 7; g.strokeRect(44, 44, 552, 936); g.lineWidth = 2; g.strokeRect(62, 62, 516, 900);
  g.textAlign = 'center'; g.font = `600 150px ${display}`; g.fillText('Diary', 320, 520);
  return textureOf(c);
};

/** The open diary at the top of the Diary page. It opens by itself, leans towards the mouse and turns with a drag. Decoration only. */
const DiaryScene = ({ onReady, onLost }: { onReady: () => void; onLost: () => void }) => {
  const holder = useRef<HTMLDivElement>(null);
  const told = useRef({ onReady, onLost });
  told.current = { onReady, onLost };

  useEffect(() => {
    const box = holder.current!;
    let stop: (() => void) | undefined, gone = false;

    const start = (photo: HTMLImageElement, display: string, text: string) => startStage(box, { rest: [-0.5, -0.2, 0.05], near: 8.4, wide: 11.6, onLost: () => told.current.onLost(), build: (world) => {
      const book = new Group();
      world.add(book);
      const cloth = new MeshPhysicalMaterial({ color: '#0D7E66', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
      const gold = new MeshStandardMaterial({ color: '#DDB23A', metalness: 0.9, roughness: 0.28, emissive: '#6B4E08', emissiveIntensity: 0.5 });
      const paper = [new MeshStandardMaterial({ map: edges(true), roughness: 0.95 }), new MeshStandardMaterial({ map: edges(false), roughness: 0.95 })];
      const pages = block();
      const board = new ExtrudeGeometry(rounded(W + 0.13, H + 0.24, 0.1, 0, -(H + 0.24) / 2), { depth: COVER, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
      const corner = new Shape(); corner.moveTo(0, 0); corner.lineTo(-0.34, 0); corner.lineTo(0, 0.34); corner.closePath();
      const metal = new ExtrudeGeometry(corner, { depth: COVER + 0.045, bevelEnabled: false });

      const half = (side: 1 | -1) => {
        const g = new Group(), mirrored = new Group();
        mirrored.scale.x = side;
        const cover = new Mesh(board, cloth); cover.position.z = -COVER - 0.012;
        mirrored.add(cover, new Mesh(pages, paper));
        for (const up of [1, -1]) { const m = new Mesh(metal, gold); m.scale.y = -up; m.position.set(W + 0.147, (up * (H + 0.265)) / 2, -COVER - 0.034); mirrored.add(m); }
        g.add(mirrored); book.add(g);
        return g;
      };
      const left = half(-1), right = half(1);
      const face = (map: CanvasTexture) => new MeshStandardMaterial({ map, roughness: 0.9, side: DoubleSide });
      left.add(new Mesh(sheet(-1), face(photoPage(photo, display))));
      const loose = sheet(1), flat = Float32Array.from(loose.attributes.position.array);
      right.add(new Mesh(loose, face(listPage(display, text))));
      const spine = new Mesh(new CylinderGeometry(0.16, 0.16, H + 0.24, 20, 1, false, Math.PI / 2, Math.PI), cloth);
      spine.scale.z = 0.5; spine.position.z = -COVER + 0.03; book.add(spine);
      const front = new Mesh(new PlaneGeometry(W - 0.05, H - 0.05), new MeshStandardMaterial({ map: coverFace(display), transparent: true, metalness: 0.5, roughness: 0.4, emissive: '#6B4E08', emissiveIntensity: 0.3 }));
      front.rotation.y = Math.PI; front.position.set(-(W + 0.13) / 2, 0, -COVER - 0.034); left.add(front);

      // A tab for each series, with its name.
      const tab = new ExtrudeGeometry(rounded(0.9, 0.42, 0.09, 0, -0.21), { depth: 0.025, bevelEnabled: false, curveSegments: 8 });
      diaryTabs.forEach(([name, colour, ink], i) => {
        const g = new Group(), body = new Mesh(tab, new MeshStandardMaterial({ color: colour, roughness: 0.6 }));
        const words = new Mesh(new PlaneGeometry(0.58, 0.29), new MeshBasicMaterial({ map: label(name, ink, text), transparent: true }));
        words.position.set(0.58, 0, 0.032);
        g.add(body, words); g.position.set(W - 0.02, 1.02 - i * 0.62, 0.02 + (3 - i) * 0.012); right.add(g);
      });

      // The pencil, resting above the line it wrote.
      const pencil = new Group(), wood = new MeshStandardMaterial({ color: '#EBD9B4', roughness: 0.8 }), lead = new MeshStandardMaterial({ color: NAVY, roughness: 0.5 });
      const part = (g: BufferGeometry, m: Material, y: number) => { const mesh = new Mesh(g, m); mesh.position.y = y; pencil.add(mesh); };
      part(new CylinderGeometry(0.058, 0.058, 0.95, 6), new MeshStandardMaterial({ color: '#D9AE2B', roughness: 0.4, emissive: '#5A4206', emissiveIntensity: 0.35 }), 0.66);
      part(new CylinderGeometry(0.058, 0.02, 0.14, 12), wood, 0.115);
      part(new ConeGeometry(0.02, 0.05, 12).rotateX(Math.PI), lead, 0.022);
      part(new CylinderGeometry(0.06, 0.06, 0.08, 16), new MeshStandardMaterial({ color: '#E8EDEF', metalness: 0.9, roughness: 0.3 }), 1.17);
      part(new CylinderGeometry(0.055, 0.055, 0.08, 16), cloth, 1.25);
      right.add(pencil);

      // A ribbon to keep the place.
      const ribbon = new PlaneGeometry(0.15, 1, 1, 16), silk = new MeshStandardMaterial({ color: GOLD, roughness: 0.45, side: DoubleSide, emissive: '#4A3604', emissiveIntensity: 0.4 });
      const tail = new Mesh(ribbon, silk); tail.position.set(0.03, -H / 2 - 0.3, 0.06); book.add(tail);

      let opened = 0;
      const paperAt = loose.attributes.position as BufferAttribute, silkAt = ribbon.attributes.position as BufferAttribute;
      return (dt, clock) => {
        opened = Math.min(1, opened + dt / 2.1);
        const open = MathUtils.smootherstep(opened, 0.08, 1), shut = (1 - open) * 2.95;
        left.rotation.y = shut;
        left.position.z = THICK * (1 - Math.cos(shut));
        world.position.x = -0.18 - (1 - open) * 0.75;
        // The cover needs room in front of it while it swings open.
        world.position.z = -1.9 * Math.sin(Math.min(shut, Math.PI / 2 + 1.38)) - 0.15;
        // The top corner of the page moves as if there were a little air.
        const air = 0.16 + Math.sin(clock * 1.1) * 0.1 + Math.sin(clock * 2.3) * 0.03;
        for (let i = 0; i < paperAt.count; i++) {
          const u = flat[i * 3] / W, v = flat[i * 3 + 1] / H + 0.5, bend = u * u * u * v * v;
          paperAt.setX(i, flat[i * 3] - bend * air * 0.35); paperAt.setZ(i, flat[i * 3 + 2] + bend * air * 1.5);
        }
        paperAt.needsUpdate = true; loose.computeVertexNormals();
        for (let i = 0; i < silkAt.count; i++) { const down = 0.5 - silkAt.getY(i); silkAt.setZ(i, -down * 0.16 + Math.sin(clock * 1.4 + down * 4) * 0.05 * down); }
        silkAt.needsUpdate = true;
        pencil.position.set(0.93 + Math.sin(clock * 0.8) * 0.03, -1.17 + Math.sin(clock * 1.6) * 0.015, rise(0.93) + 0.06 + Math.abs(Math.sin(clock * 0.8)) * 0.05);
        pencil.rotation.set(0.5, 0, -0.78 + Math.sin(clock * 0.8) * 0.04);
        pencil.scale.setScalar(Math.max(0.001, MathUtils.smoothstep(opened, 0.6, 1)));
      };
    } });

    // The pages are written with the website's own letters, so those and the photo come first.
    const photo = new Image(); photo.src = '/images/about-smile.jpg';
    Promise.all([letters(), photo.decode()]).then(([{ display, text }]) => {
      if (gone) return;
      stop = start(photo, display, text);
      if (stop) told.current.onReady();
    }).catch(() => {});
    return () => { gone = true; stop?.(); };
  }, []);

  return <div ref={holder} className="scene-3d-canvas" aria-hidden="true" />;
};

export default DiaryScene;
