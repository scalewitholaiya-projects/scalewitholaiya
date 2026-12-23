'use client';

import { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PMREMGenerator, PointLight, Points,
  PointsMaterial, Raycaster, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { MARK } from '../../tools/free-tools/src/brand';

type Props = {
  step: number;
  /** Simple line drawings for the four coins, on a 24 by 24 grid. */
  icons: string[];
  onTurn: (by: number) => void;
  onPick: (index: number) => void;
  onReady: () => void;
};

const GOLD = '#C9A227', EMERALD = '#0E7C66', IVORY = '#FAF8F3', NAVY = '#0F1B2D', MINT = '#7FD8BE';
const RADIUS = 2.75;
const SPARKS = 44;

/** Draws an icon for the face of a coin. */
function iconTexture(path: string, ink: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.translate(58, 58);
  g.scale(140 / 24, 140 / 24);
  g.strokeStyle = ink;
  g.lineWidth = 2.1;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(path));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The A mark as a solid sculpture, with the four steps turning around it. Drag to turn, or tap a coin. */
const HeroScene = ({ step, icons, onTurn, onPick, onReady }: Props) => {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef({ step, onTurn, onPick, onReady, draw: () => {} });
  live.current = { ...live.current, step, onTurn, onPick, onReady };

  useEffect(() => { live.current.draw(); }, [step]);

  useEffect(() => {
    const box = holder.current!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: WebGLRenderer;
    // Without 3D graphics the flat logo underneath simply stays.
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    box.append(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 60);
    const pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const surroundings = pmrem.fromScene(room, 0.03);
    scene.environment = surroundings.texture;
    scene.environmentIntensity = 0.62;
    const key = new DirectionalLight('#fff4d6', 1.7); key.position.set(4, 6, 6);
    const green = new PointLight(MINT, 40, 14); green.position.set(-4, -1.5, 2);
    const warm = new PointLight(GOLD, 34, 12); warm.position.set(3.5, 2, -3);
    scene.add(key, green, warm);

    const world = new Group();
    scene.add(world);

    // The mark, cut from the same drawing as the logo.
    const gold = new MeshStandardMaterial({ color: '#DDB23A', metalness: 1, roughness: 0.24, emissive: '#6B4E08', emissiveIntensity: 0.55 });
    const pearl = new MeshPhysicalMaterial({ color: IVORY, metalness: 0.25, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
    const mark = new Group();
    const arrow = new Group();
    const size = 3.1 / MARK.height;
    const solid = (d: string, material: Material, depth: number, z: number, parent: Group) => {
      const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`);
      const shapes = paths.flatMap((p) => SVGLoader.createShapes(p));
      const bevel = 0.035 / size;
      const geometry = new ExtrudeGeometry(shapes, { depth: depth / size, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.55, bevelSegments: 4, curveSegments: 14 });
      geometry.translate(-MARK.width / 2, -MARK.height / 2, -depth / size / 2);
      const mesh = new Mesh(geometry, material);
      // The drawing's y runs downwards, so it is turned over rather than mirrored.
      mesh.scale.set(size, -size, size);
      mesh.position.z = z;
      parent.add(mesh);
    };
    [gold, pearl].forEach((m) => { m.side = 2; });
    solid(MARK.letter, pearl, 0.42, 0, mark);
    solid(MARK.arrow, gold, 0.5, 0.12, arrow);
    mark.add(arrow);
    mark.position.y = 0.35;
    world.add(mark);

    // The path around it, with one coin for each step.
    const tilt = new Group();
    tilt.rotation.x = 0.3;
    tilt.position.y = -0.35;
    const ring = new Group();
    tilt.add(ring);
    world.add(tilt);
    const circle = (radius: number, tube: number, material: Material) => { const mesh = new Mesh(new TorusGeometry(radius, tube, 12, 160), material); mesh.rotation.x = Math.PI / 2; tilt.add(mesh); };
    circle(RADIUS, 0.022, gold);
    circle(RADIUS + 0.32, 0.007, new MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.45 }));

    const coinShape = new CylinderGeometry(0.47, 0.47, 0.15, 56);
    coinShape.rotateX(Math.PI / 2);
    const rimShape = new TorusGeometry(0.47, 0.038, 14, 64);
    const coins = icons.map((path, i) => {
      const coin = new Group();
      const body = new MeshPhysicalMaterial({ color: EMERALD, metalness: 0.35, roughness: 0.25, clearcoat: 1 });
      const pale = iconTexture(path, IVORY), dark = iconTexture(path, NAVY);
      const face = new MeshBasicMaterial({ map: pale, transparent: true, toneMapped: false });
      const plate = new Mesh(new CylinderGeometry(0.44, 0.44, 0.002, 48, 1), face);
      // Lay the picture flat on the front, the right way up.
      plate.geometry.rotateY(Math.PI / 2); plate.geometry.rotateX(Math.PI / 2);
      plate.position.z = 0.079;
      const disc = new Mesh(coinShape, body);
      disc.userData.index = i;
      const rim = new Mesh(rimShape, gold);
      rim.position.z = 0.05;
      coin.add(disc, rim, plate);
      const angle = (i / icons.length) * Math.PI * 2;
      coin.position.set(Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS);
      ring.add(coin);
      return { coin, disc, body, face, pale, dark };
    });

    // Enquiries running along the path, and quiet dust behind.
    const sparks = new InstancedMesh(new SphereGeometry(0.032, 10, 10), new MeshBasicMaterial({ toneMapped: false }), SPARKS);
    const seeds = Array.from({ length: SPARKS }, (_, i) => ({ at: (i / SPARKS) * Math.PI * 2 + Math.random() * 0.12, speed: 0.22 + (i % 4) * 0.045, lift: (Math.random() - 0.5) * 0.22, out: (Math.random() - 0.5) * 0.3 }));
    const mint = new MeshBasicMaterial({ color: MINT }).color, sun = new MeshBasicMaterial({ color: '#F0D98A' }).color;
    seeds.forEach((_, i) => sparks.setColorAt(i, i % 3 ? mint : sun));
    tilt.add(sparks);
    const dots = new Float32Array(170 * 3);
    for (let i = 0; i < 170; i++) { dots[i * 3] = (Math.random() - 0.5) * 11; dots[i * 3 + 1] = (Math.random() - 0.5) * 7; dots[i * 3 + 2] = -1 - Math.random() * 5; }
    const cloud = new BufferGeometry(); cloud.setAttribute('position', new BufferAttribute(dots, 3));
    const dust = new Points(cloud, new PointsMaterial({ color: '#F0D98A', size: 0.028, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }));
    scene.add(dust);

    const look = { x: 0, y: 0 };
    const quarter = (Math.PI * 2) / icons.length;
    let pull = 0, begin = still ? 1 : 0, last = 0, clock = 0, frame = 0, onScreen = true;
    const helper = new Object3D();
    ring.rotation.y = -live.current.step * quarter;

    const draw = (dt: number) => {
      clock += dt;
      const ease = still ? 1 : 1 - Math.exp(-dt * 4.5);
      begin = Math.min(1, begin + dt / 1.6);
      const entry = 1 - Math.pow(1 - begin, 4);
      ring.rotation.y = MathUtils.lerp(ring.rotation.y, -live.current.step * quarter + pull, ease);
      world.rotation.y = MathUtils.lerp(world.rotation.y, look.x * 0.32, ease);
      world.rotation.x = MathUtils.lerp(world.rotation.x, look.y * 0.16, ease);
      world.scale.setScalar(0.7 + entry * 0.3);
      mark.rotation.y = -0.38 + Math.sin(clock * 0.55) * 0.3 + (1 - entry) * -2.6;
      mark.position.y = 0.35 + Math.sin(clock * 0.9) * 0.05;
      arrow.position.z = 0.06 + Math.sin(clock * 1.3) * 0.06;
      dust.rotation.z = clock * 0.012;
      const front = ((live.current.step % icons.length) + icons.length) % icons.length;
      coins.forEach(({ coin, body, face, pale, dark }, i) => {
        const on = i === front;
        coin.quaternion.copy(ring.quaternion).premultiply(tilt.quaternion).premultiply(world.quaternion).invert();
        coin.scale.setScalar(MathUtils.lerp(coin.scale.x, on ? 1.35 : 0.88, ease));
        body.color.lerp(helperColor(on), ease);
        body.metalness = on ? 0.85 : 0.35;
        face.map = on ? dark : pale;
      });
      seeds.forEach((s, i) => {
        const a = s.at + clock * s.speed;
        helper.position.set(Math.sin(a) * (RADIUS + s.out), s.lift, Math.cos(a) * (RADIUS + s.out));
        helper.scale.setScalar(0.6 + 0.5 * Math.sin(clock * 2 + i));
        helper.updateMatrix();
        sparks.setMatrixAt(i, helper.matrix);
      });
      sparks.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
    };
    const bright = new MeshBasicMaterial({ color: '#E0B93A' }).color, deep = new MeshBasicMaterial({ color: EMERALD }).color;
    const helperColor = (on: boolean) => (on ? bright : deep);

    const loop = (now: number) => {
      frame = 0;
      if (!onScreen || document.hidden) return;
      // On a slow device the first frame can be stamped before "last", so time must never run backwards.
      draw(Math.min(Math.max(now - last, 0) / 1000, 0.05));
      last = now;
      frame = requestAnimationFrame(loop);
    };
    const run = () => { if (!still && !frame && onScreen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
    live.current.draw = () => { if (still) draw(1); };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Step back on narrow screens so the whole path stays in view.
      camera.position.set(0, 1.1, Math.max(10.6, 11.6 / camera.aspect));
      camera.lookAt(0, -0.32, 0);
      camera.updateProjectionMatrix();
      if (!frame) draw(0);
    };
    const sizes = new ResizeObserver(resize); sizes.observe(box);
    const watcher = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }); watcher.observe(box);
    document.addEventListener('visibilitychange', run);

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || still) return;
      look.x = (e.clientX / window.innerWidth) * 2 - 1;
      look.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move);
    let from: number | null = null;
    const canvas = renderer.domElement;
    const down = (e: PointerEvent) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); };
    const drag = (e: PointerEvent) => { if (from !== null) { pull = ((e.clientX - from) / box.clientWidth) * Math.PI; if (still) draw(1); } };
    const up = (e: PointerEvent) => {
      if (from === null) return;
      const moved = e.clientX - from, turned = -Math.round(pull / quarter);
      from = null; pull = 0;
      if (Math.abs(moved) > 8) { if (turned) live.current.onTurn(turned); else live.current.draw(); return; }
      const area = canvas.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(((e.clientX - area.left) / area.width) * 2 - 1, -((e.clientY - area.top) / area.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(coins.map((c) => c.disc))[0];
      if (hit) live.current.onPick(hit.object.userData.index);
    };
    const cancel = () => { from = null; pull = 0; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);

    resize();
    run();
    live.current.onReady();

    return () => {
      cancelAnimationFrame(frame);
      onScreen = false;
      live.current.draw = () => {};
      sizes.disconnect(); watcher.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('pointermove', move);
      scene.traverse((o) => {
        const mesh = o as Mesh;
        mesh.geometry?.dispose();
        [mesh.material].flat().forEach((m) => m?.dispose());
      });
      coins.forEach((c) => { c.pale.dispose(); c.dark.dispose(); });
      room.dispose(); surroundings.dispose(); pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [icons]);

  return <div ref={holder} className="hero-3d-canvas" />;
};

export default HeroScene;
