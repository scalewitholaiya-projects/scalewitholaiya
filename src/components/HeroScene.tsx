'use client';

import { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, ExtrudeGeometry, Group,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, Object3D, Path, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, Points, PointsMaterial, Raycaster, Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
  WebGLRenderer, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { onArch, TEETH } from './dental/arch';
import { abutmentGeometry, alignerEdge, alignerGeometry, bracketGeometry, bracketSpots, implantGeometry, standGeometry, standLine, toothGeometry } from './dental/pieces';

type Props = {
  step: number;
  /** White mode. The scene changes its colours without starting again. */
  light: boolean;
  /** Simple line drawings for the four steps, on a 24 by 24 grid. */
  icons: string[];
  onTurn: (by: number) => void;
  onPick: (index: number) => void;
  onReady: () => void;
};

const GOLD = '#C9A227', EMERALD = '#0E7C66', IVORY = '#FAF8F3', NAVY = '#0F1B2D', MINT = '#7FD8BE';
const RADIUS = 2.75;
const SPARKS = 44;
/** One millimetre in the scene, and how high the arch floats above the path. */
const MM = 0.073, LIFT = 0.42;

/** Draws an icon for the face of a step. */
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

/** A soft round light. */
function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!, light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, 'rgba(255,255,255,.9)'); light.addColorStop(0.3, 'rgba(255,255,255,.28)'); light.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = light; g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

/** A gold frame with round corners for the front of a step. */
function rimGeometry() {
  const round = <T extends Path>(path: T, half: number, r: number) => {
    path.moveTo(-half + r, -half); path.lineTo(half - r, -half); path.absarc(half - r, -half + r, r, -Math.PI / 2, 0, false);
    path.lineTo(half, half - r); path.absarc(half - r, half - r, r, 0, Math.PI / 2, false);
    path.lineTo(-half + r, half); path.absarc(-half + r, half - r, r, Math.PI / 2, Math.PI, false);
    path.lineTo(-half, -half + r); path.absarc(-half + r, -half + r, r, Math.PI, Math.PI * 1.5, false);
    return path;
  };
  const shape = round(new Shape(), 0.44, 0.15);
  shape.holes.push(round(new Path(), 0.385, 0.11));
  return new ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
}

/**
 * The top of the homepage: a dental arch that shows the four steps. Brackets light up (answer), a bead runs the wire (track),
 * aligners follow one another (follow up), and an implant crown settles (book). Drag to turn, or tap a step.
 */
const HeroScene = ({ step, light, icons, onTurn, onPick, onReady }: Props) => {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef({ step, light, onTurn, onPick, onReady, draw: () => {}, paint: () => {} });
  live.current = { ...live.current, step, light, onTurn, onPick, onReady };

  useEffect(() => { live.current.draw(); }, [step]);
  useEffect(() => { live.current.paint(); }, [light]);

  useEffect(() => {
    const box = holder.current!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: WebGLRenderer;
    // Without 3D graphics the flat drawing underneath simply stays.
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

    // Everything in the middle is drawn in millimetres, then brought down to size.
    const gold = new MeshStandardMaterial({ color: '#DDB23A', metalness: 1, roughness: 0.24, emissive: '#6B4E08', emissiveIntensity: 0.55 });
    const pearl = new MeshPhysicalMaterial({ color: '#F4EFE4', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14 });
    // On white, each tooth is shaded a little at its edge, so its shape stays clear.
    const edge = { value: 0 };
    pearl.onBeforeCompile = (shader) => {
      shader.uniforms.edge = edge;
      shader.fragmentShader = `uniform float edge;\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(0.20, 0.42, 0.40), edge * pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.2));\n#include <opaque_fragment>');
    };
    const steel = new MeshStandardMaterial({ color: '#E8EDEF', metalness: 0.85, roughness: 0.3, emissive: '#8FA3AD', emissiveIntensity: 0.22 });
    const jade = new MeshPhysicalMaterial({ color: '#0B5E4E', roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, side: DoubleSide });
    const mark = new Group();
    mark.position.y = LIFT;
    world.add(mark);
    const sized = (parent: Group) => { const g = new Group(); g.scale.setScalar(MM); parent.add(g); return g; };

    // The arch: fourteen teeth on a polished stand.
    const smile = sized(mark);
    smile.rotation.x = 0.4;
    smile.add(new Mesh(standGeometry(), jade), new Mesh(new TubeGeometry(standLine(), 200, 0.28, 8), gold));
    const shapes = TEETH.map((tooth) => toothGeometry(tooth));
    TEETH.forEach((tooth, i) => {
      const mesh = new Mesh(shapes[i], pearl), p = onArch(tooth.at);
      mesh.position.set(p.x, 0, p.z);
      mesh.rotation.y = Math.atan2(p.nx, p.nz);
      smile.add(mesh);
    });

    // Braces: a bracket on each tooth, each with its own light, and one wire through them all.
    const { middle, wire } = bracketSpots(shapes);
    const bracketShape = bracketGeometry(), tieShape = new TorusGeometry(1.95, 0.36, 8, 32);
    const braces = middle.map(({ place, turn, nx, nz }) => {
      const one = new Group(), tie = new MeshStandardMaterial({ color: EMERALD, roughness: 0.35, emissive: MINT, emissiveIntensity: 0 });
      const loop = new Mesh(tieShape, tie);
      loop.position.z = 1.05;
      one.add(new Mesh(bracketShape, steel), loop);
      one.position.copy(place).add(new Vector3(nx * -0.25, 0, nz * -0.25));
      one.rotation.y = turn;
      smile.add(one);
      return { one, tie };
    });
    const wireShape = new TubeGeometry(wire, 220, 0.34, 8), wireLength = wireShape.index!.count;
    const archwire = new Mesh(wireShape, gold);
    smile.add(archwire);
    const bead = new Mesh(new SphereGeometry(1.25, 20, 14), new MeshBasicMaterial({ color: '#FFE9A8', toneMapped: false }));
    const halo = new Sprite(new SpriteMaterial({ map: glowTexture(), color: '#F0D98A', transparent: true, depthWrite: false, blending: AdditiveBlending }));
    halo.scale.setScalar(11);
    bead.add(halo);
    smile.add(bead);

    // Three clear aligners. Clear plastic shows most at its edges, so it is drawn stronger where it turns away.
    const trayShape = alignerGeometry(), lips = ([1, -1] as const).map((side) => new TubeGeometry(alignerEdge(side), 200, 0.13, 6));
    const trays = [0, 1, 2].map(() => {
      const tray = new Group(), strength = { value: 0 };
      const clear = new MeshPhysicalMaterial({ color: '#BFEFE0', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, depthWrite: false, side: DoubleSide, envMapIntensity: 1.6 });
      clear.onBeforeCompile = (shader) => {
        shader.uniforms.strength = strength;
        shader.fragmentShader = `uniform float strength;\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', 'diffuseColor.a = strength * mix(0.16, 0.92, pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 1.7));\n#include <opaque_fragment>');
      };
      const line = new MeshBasicMaterial({ color: '#D6FFF2', transparent: true, depthWrite: false, toneMapped: false });
      tray.add(new Mesh(trayShape, clear), ...lips.map((lip) => new Mesh(lip, line)));
      smile.add(tray);
      return { tray, strength, line, clear };
    });

    // The implant: post, gold joint and crown, which comes down to fill the space.
    const implant = sized(mark);
    implant.position.y = 0.35;
    const molar = TEETH[TEETH.length - 2];
    const crown = new Mesh(toothGeometry({ ...molar, width: 11, depth: 10.6, height: 9 }, 1.5), pearl);
    const joint = new Mesh(abutmentGeometry(), gold);
    joint.position.y = 1.5;
    const post = new Mesh(implantGeometry(), steel);
    post.position.y = -6.5;
    const seat = new Mesh(new TorusGeometry(1, 0.05, 8, 72), new MeshBasicMaterial({ color: '#F0D98A', transparent: true, toneMapped: false, depthWrite: false }));
    seat.rotation.x = Math.PI / 2;
    seat.position.y = 1.7;
    implant.add(crown, joint, post, seat);

    // The path around it, with one coin for each step.
    const tilt = new Group();
    tilt.rotation.x = 0.3;
    tilt.position.y = -0.95;
    const ring = new Group();
    tilt.add(ring);
    world.add(tilt);
    const circle = (radius: number, tube: number, material: Material) => { const mesh = new Mesh(new TorusGeometry(radius, tube, 12, 160), material); mesh.rotation.x = Math.PI / 2; tilt.add(mesh); };
    // The wire turns with the steps and stops at each one, so it never crosses a picture.
    icons.forEach((_, i) => {
      const gap = 0.17, piece = new Mesh(new TorusGeometry(RADIUS, 0.026, 12, 60, Math.PI * 2 / icons.length - gap * 2), gold);
      piece.rotation.set(Math.PI / 2, 0, (i / icons.length) * Math.PI * 2 + gap);
      ring.add(piece);
    });
    const outer = new MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.3 });
    circle(RADIUS + 0.42, 0.007, outer);

    // Each step is a large brace bracket sliding along the wire.
    const padShape = new RoundedBoxGeometry(0.86, 0.86, 0.17, 4, 0.13);
    const wingShape = new RoundedBoxGeometry(0.24, 0.2, 0.2, 3, 0.06);
    const rimShape = rimGeometry();
    const coins = icons.map((path, i) => {
      const coin = new Group();
      const body = new MeshPhysicalMaterial({ color: EMERALD, metalness: 0.35, roughness: 0.25, clearcoat: 1 });
      const pale = iconTexture(path, IVORY), dark = iconTexture(path, NAVY);
      const face = new MeshBasicMaterial({ map: pale, transparent: true, toneMapped: false });
      const plate = new Mesh(new PlaneGeometry(0.88, 0.88), face);
      plate.position.z = 0.1;
      const disc = new Mesh(padShape, body);
      disc.userData.index = i;
      const rim = new Mesh(rimShape, gold);
      rim.position.z = 0.05;
      [-1, 1].forEach((x) => [-1, 1].forEach((y) => { const wing = new Mesh(wingShape, gold); wing.position.set(x * 0.24, y * 0.48, 0.02); coin.add(wing); }));
      coin.add(disc, rim, plate);
      const angle = (i / icons.length) * Math.PI * 2;
      coin.position.set(Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS);
      ring.add(coin);
      return { coin, disc, body, face, pale, dark };
    });

    // Enquiries running along the path, and quiet dust behind.
    const sparks = new InstancedMesh(new SphereGeometry(0.032, 10, 10), new MeshBasicMaterial({ toneMapped: false }), SPARKS);
    const seeds = Array.from({ length: SPARKS }, (_, i) => ({ at: (i / SPARKS) * Math.PI * 2 + Math.random() * 0.12, speed: 0.22 + (i % 4) * 0.045, lift: (Math.random() - 0.5) * 0.22, out: (Math.random() - 0.5) * 0.3 }));
    const mint = new Color(MINT), sun = new Color('#F0D98A'), leaf = new Color('#14A084'), honey = new Color('#C9A227');
    seeds.forEach((_, i) => sparks.setColorAt(i, i % 3 ? mint : sun));
    tilt.add(sparks);
    const dots = new Float32Array(170 * 3);
    for (let i = 0; i < 170; i++) { dots[i * 3] = (Math.random() - 0.5) * 11; dots[i * 3 + 1] = (Math.random() - 0.5) * 7; dots[i * 3 + 2] = -1 - Math.random() * 5; }
    const cloud = new BufferGeometry(); cloud.setAttribute('position', new BufferAttribute(dots, 3));
    const dust = new Points(cloud, new PointsMaterial({ color: '#F0D98A', size: 0.028, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }));
    scene.add(dust);

    // A soft shadow keeps the arch on the ground when the page is white.
    const shade = new Mesh(new PlaneGeometry(6.4, 4.6), new MeshBasicMaterial({ map: halo.material.map, color: '#0B4F42', transparent: true, opacity: 0.34, depthWrite: false }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -0.02;
    tilt.add(shade);
    const paint = () => {
      const { light } = live.current;
      renderer.toneMappingExposure = light ? 1.02 : 0.92;
      scene.environmentIntensity = light ? 0.8 : 0.62;
      edge.value = light ? 0.72 : 0;
      green.intensity = light ? 14 : 40; warm.intensity = light ? 18 : 34;
      outer.color.set(light ? EMERALD : MINT);
      seeds.forEach((_, i) => sparks.setColorAt(i, i % 3 ? (light ? leaf : mint) : light ? honey : sun));
      sparks.instanceColor!.needsUpdate = true;
      dust.material.color.set(light ? '#14A084' : '#F0D98A'); dust.material.opacity = light ? 0.35 : 0.6;
      dust.material.blending = halo.material.blending = light ? NormalBlending : AdditiveBlending;
      dust.material.needsUpdate = halo.material.needsUpdate = true;
      halo.material.color.set(light ? '#E0B93A' : '#F0D98A');
      (bead.material as MeshBasicMaterial).color.set(light ? '#D9A91E' : '#FFE9A8');
      trays.forEach(({ clear, line }) => { clear.color.set(light ? '#5FBFA9' : '#BFEFE0'); line.color.set(light ? '#0E7C66' : '#D6FFF2'); });
      shade.visible = light;
      live.current.draw();
      if (!frame) draw(0);
    };

    const look = { x: 0, y: 0 };
    const quarter = (Math.PI * 2) / icons.length;
    let pull = 0, begin = still ? 1 : 0, last = 0, clock = 0, frame = 0, onScreen = true;
    const helper = new Object3D();
    let shown = -1, since = 0, archIn = still ? 1 : 0.001, implantIn = 0, wired = 1;
    const show = (thing: Group, now: number, size: number) => { thing.visible = now > 0.002; thing.scale.setScalar(Math.max(0.001, MathUtils.smootherstep(now, 0, 1)) * size); };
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
      const front = ((live.current.step % icons.length) + icons.length) % icons.length;
      if (front !== shown) { shown = front; since = 0; }
      since += dt;
      const pose = still ? 9 : since;
      mark.rotation.y = -0.3 + Math.sin(clock * 0.5) * 0.34 + pull * 0.6 + (1 - entry) * -2.2;
      mark.position.y = LIFT + Math.sin(clock * 0.9) * 0.05;
      // Three steps use the arch, and the last one the implant.
      const swap = (now: number, on: boolean) => (still ? Number(on) : MathUtils.clamp(now + (on ? dt : -dt) * 2.6, 0, 1));
      archIn = swap(archIn, front !== 3 && (implantIn === 0 || still)); implantIn = swap(implantIn, front === 3 && (archIn === 0 || still));
      show(smile, archIn, MM); show(implant, implantIn, MM * 1.5);
      // Answer: the brackets light up one after another. Track: one bead runs the wire. Follow up: braces make way for aligners.
      wired = still ? Number(front < 2) : MathUtils.clamp(wired + (front < 2 ? dt : -dt) * 1.1, 0, 1);
      const run = (pose * 0.34) % 1.25, beadOn = front === 1 && wired > 0.98;
      braces.forEach(({ one, tie }, i) => {
        const place = i / (braces.length - 1), size = MathUtils.smoothstep(wired, place * 0.6, place * 0.6 + 0.3);
        one.visible = size > 0.01; one.scale.setScalar(Math.max(size, 0.01));
        const wave = still ? 0.6 : Math.max(0, 1 - Math.abs(((pose * 0.55) % 1.4) - place) * 6);
        const pass = still ? 0.25 : Math.max(0, 1 - Math.abs(run - place) * 9);
        tie.emissiveIntensity = front === 0 ? wave * 1.5 : beadOn ? pass * 1.5 : 0;
      });
      wireShape.setDrawRange(0, Math.floor((wireLength / 48) * MathUtils.smoothstep(wired, 0.1, 0.95)) * 48);
      bead.visible = beadOn && (still || run <= 1);
      if (bead.visible) wire.getPointAt(still ? 0.5 : run, bead.position);
      trays.forEach(({ tray, strength, line }, i) => {
        // Each tray settles on time, then the next one follows.
        const turn = still ? 1.62 - i * 0.31 : ((pose - 0.7) / 3.3 - i / 3 + 3) % 1 * 3;
        const down = 1 - Math.pow(1 - Math.min(turn, 1), 3);
        tray.position.y = still ? i * 6.2 : (1 - down) * 13;
        const seen = still ? 1 - i * 0.22 : Math.min(1, turn * 1.6) * (1 - MathUtils.smoothstep(turn, 1.35, 2));
        const on = front === 2 && (still || (pose > 0.7 && pose - 0.7 > (i / 3) * 3.3)) ? seen : 0;
        strength.value = still ? on : MathUtils.lerp(strength.value, on, Math.min(1, dt * 9));
        line.opacity = strength.value * 0.75;
        tray.visible = strength.value > 0.01;
      });
      // Book: the crown comes down and settles.
      const drop = still ? 1 : 1 - Math.pow(1 - MathUtils.clamp((pose - 0.5) / 1.5, 0, 1), 3);
      crown.position.y = 2.6 + (1 - drop) * 9;
      const ripple = still ? 0.35 : MathUtils.clamp((pose - 1.75) / 1.5, 0, 1);
      seat.scale.setScalar(4 + ripple * 8);
      (seat.material as MeshBasicMaterial).opacity = ripple > 0 && ripple < 1 ? 1 - ripple : 0;
      dust.rotation.z = clock * 0.012;
      coins.forEach(({ coin, body, face, pale, dark }, i) => {
        const on = i === front;
        coin.quaternion.copy(ring.quaternion).premultiply(tilt.quaternion).premultiply(world.quaternion).invert();
        coin.scale.setScalar(MathUtils.lerp(coin.scale.x, on ? 1.08 : 0.74, ease));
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
    live.current.paint = paint;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Step back on narrow screens so the whole path stays in view.
      camera.position.set(0, 1.1, Math.max(10.6, 11.6 / camera.aspect));
      camera.lookAt(0, -0.42, 0);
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
    paint();
    run();
    live.current.onReady();

    return () => {
      cancelAnimationFrame(frame);
      onScreen = false;
      live.current.draw = live.current.paint = () => {};
      sizes.disconnect(); watcher.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('pointermove', move);
      scene.traverse((o) => {
        const mesh = o as Mesh;
        mesh.geometry?.dispose();
        [mesh.material].flat().forEach((m) => m?.dispose());
      });
      coins.forEach((c) => { c.pale.dispose(); c.dark.dispose(); });
      halo.material.map?.dispose();
      room.dispose(); surroundings.dispose(); pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [icons]);

  return <div ref={holder} className="hero-3d-canvas" />;
};

export default HeroScene;
