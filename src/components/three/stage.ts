import {
  BufferAttribute, BufferGeometry, CanvasTexture, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, PerspectiveCamera, PMREMGenerator, PointLight, Points, PointsMaterial, Scene,
  SRGBColorSpace, Shape, WebGLRenderer, type MeshStandardMaterial,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const NAVY = '#0F1B2D', EMERALD = '#0E7C66', MINT = '#7FD8BE', GOLD = '#C9A227', IVORY = '#FAF8F3', MIST = '#B9C4D0';

export const rounded = (w: number, h: number, r: number, x = 0, y = 0) => {
  const s = new Shape();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
export const canvasOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
export const textureOf = (c: HTMLCanvasElement) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };

/** The website's own letters, ready to draw with. */
export const letters = async () => {
  const probe = document.createElement('span'); probe.className = 'font-display'; document.body.append(probe);
  const display = getComputedStyle(probe).fontFamily, text = getComputedStyle(document.body).fontFamily; probe.remove();
  await Promise.all([`600 24px ${display}`, `500 15px ${text}`, `700 15px ${text}`].map((font) => document.fonts.load(font)));
  return { display, text };
};

type Look = {
  /** How the piece sits when nobody touches it: turned up or down, left or right, and tilted. */
  rest: [number, number, number];
  /** The camera's closest place, and how wide a view the piece needs. */
  near: number; wide: number;
  /** How far the mouse and a drag may turn it. */
  lean?: number; turn?: number;
  onLost: () => void;
  /** Puts the piece in the world, and answers with what moves. */
  build: (world: Group, scene: Scene) => (dt: number, clock: number) => void;
};

/** The one place where the website's 3D pieces are lit, turned, paused and cleaned up. Answers with a way to stop, or nothing without 3D graphics. */
export const startStage = (box: HTMLElement, { rest, near, wide, lean = 0.42, turn = 1.25, onLost, build }: Look) => {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  box.append(canvas);

  const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 0.1, 40), world = new Group();
  const pmrem = new PMREMGenerator(renderer), room = new RoomEnvironment(), around = pmrem.fromScene(room, 0.04);
  scene.environment = around.texture; scene.environmentIntensity = 0.3;
  const key = new DirectionalLight('#FFF6E0', 1.45); key.position.set(-2.5, 4, 6);
  const green = new PointLight(MINT, 11, 12); green.position.set(3.4, -2.2, 2.4);
  const warm = new PointLight('#F0D98A', 9, 12); warm.position.set(-3.4, -1, 2);
  scene.add(world, key, green, warm, new HemisphereLight('#FFFFFF', '#2C4059', 0.75));

  const spots = new Float32Array(70 * 3);
  for (let i = 0; i < 70; i++) { spots[i * 3] = (Math.random() - 0.5) * 7; spots[i * 3 + 1] = (Math.random() - 0.5) * 5; spots[i * 3 + 2] = Math.random() * 2.4 - 1.2; }
  const cloud = new BufferGeometry(); cloud.setAttribute('position', new BufferAttribute(spots, 3));
  const dust = new Points(cloud, new PointsMaterial({ color: '#F0D98A', size: 0.03, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(dust);

  const step = build(world, scene);
  const look = { x: 0, y: 0 };
  let pull = 0, lift = 0, from: { x: number; y: number } | null = null, held = { pull: 0, lift: 0 };
  let clock = 0, last = 0, frame = 0, onScreen = false;

  const draw = (dt: number) => {
    clock += dt;
    const ease = 1 - Math.exp(-dt * 5), back = 1 - Math.exp(-dt * 1.8);
    if (!from) { pull = MathUtils.lerp(pull, 0, back); lift = MathUtils.lerp(lift, 0, back); }
    world.rotation.y = MathUtils.lerp(world.rotation.y, rest[1] + look.x * lean + pull + Math.sin(clock * 0.55) * 0.07, ease);
    world.rotation.x = MathUtils.lerp(world.rotation.x, rest[0] + look.y * lean * 0.52 + lift + Math.sin(clock * 0.42) * 0.03, ease);
    world.rotation.z = rest[2] + Math.sin(clock * 0.38) * 0.012;
    world.position.y = Math.sin(clock * 0.9) * 0.05;
    dust.rotation.y = clock * 0.03;
    step(dt, clock);
    renderer.render(scene, camera);
  };
  const loop = (now: number) => {
    frame = 0;
    if (!onScreen || document.hidden) return;
    // On a slow device the first frame can be stamped before "last", so time must never run backwards.
    draw(Math.min(Math.max(now - last, 0) / 1000, 0.05));
    last = now;
    frame = requestAnimationFrame(loop);
  };
  const run = () => { if (!frame && onScreen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, Math.max(near, wide / camera.aspect));
    camera.updateProjectionMatrix();
    if (!frame) draw(0);
  };
  const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; look.x = (e.clientX / window.innerWidth) * 2 - 1; look.y = (e.clientY / window.innerHeight) * 2 - 1; };
  // A drag turns the piece. Up and down still scrolls the page on a phone.
  const down = (e: PointerEvent) => { from = { x: e.clientX, y: e.clientY }; held = { pull, lift }; canvas.setPointerCapture(e.pointerId); };
  const drag = (e: PointerEvent) => {
    if (!from) return;
    pull = MathUtils.clamp(held.pull + ((e.clientX - from.x) / box.clientWidth) * 3, -turn, turn);
    if (e.pointerType === 'mouse') lift = MathUtils.clamp(held.lift + ((e.clientY - from.y) / box.clientHeight) * 1.4, -0.45, 0.45);
  };
  const up = () => { from = null; };
  const lost = (e: Event) => { e.preventDefault(); onScreen = false; onLost(); };

  const sizes = new ResizeObserver(resize); sizes.observe(box);
  const watcher = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }); watcher.observe(box);
  window.addEventListener('pointermove', move);
  document.addEventListener('visibilitychange', run);
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', drag);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('webglcontextlost', lost);
  world.rotation.set(...rest);
  resize();

  return () => {
    cancelAnimationFrame(frame); onScreen = false;
    sizes.disconnect(); watcher.disconnect();
    window.removeEventListener('pointermove', move);
    document.removeEventListener('visibilitychange', run);
    canvas.removeEventListener('webglcontextlost', lost);
    scene.traverse((o) => {
      const mesh = o as Mesh;
      mesh.geometry?.dispose();
      [mesh.material].flat().forEach((m) => { (m as MeshStandardMaterial | undefined)?.map?.dispose(); m?.dispose(); });
    });
    room.dispose(); around.dispose(); pmrem.dispose(); renderer.dispose();
    canvas.remove();
  };
};
