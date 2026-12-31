'use client';

import { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping, AdditiveBlending, CanvasTexture, CatmullRomCurve3, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, NormalBlending,
  PerspectiveCamera, PMREMGenerator, PointLight, Scene, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bracketGeometry, frontAt, pearlMaterial, toothGeometry } from './pieces';
import { BACK, edgeOf, frameOf, onWire, slideFor, type RowTooth } from './row';

type Props = { teeth: RowTooth[]; at: number; light: boolean; onReady: () => void };
const GOLD = '#C9A227', EMERALD = '#0E7C66';
/** Where the bracket sits on a tooth, measured down from the gum line. */
const LEVEL = 0.5;
const smooth = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

/**
 * One ceramic tooth for each review, on one gold wire. Choosing a review sends a bead along the wire to its tooth,
 * which comes forward and bends the wire with it. It draws only while something moves, so it costs nothing while someone reads.
 */
const ReviewArch = ({ teeth, at, light, onReady }: Props) => {
  const holder = useRef<HTMLDivElement>(null);
  const live = useRef({ at, light, onReady, go: () => {}, paint: () => {} });
  live.current = { ...live.current, at, light, onReady };
  useEffect(() => { live.current.go(); }, [at]);
  useEffect(() => { live.current.paint(); }, [light]);

  useEffect(() => {
    const box = holder.current!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: WebGLRenderer;
    // Without 3D graphics the flat drawing underneath simply stays.
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = ACESFilmicToneMapping;
    const canvas = renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    box.append(canvas);

    const scene = new Scene(), camera = new PerspectiveCamera(20, 1, 1, 400);
    camera.position.z = BACK;
    const pmrem = new PMREMGenerator(renderer), room = new RoomEnvironment(), around = pmrem.fromScene(room, 0.03);
    scene.environment = around.texture;
    const key = new DirectionalLight('#fff8ea', 2.1); key.position.set(-30, 45, 90);
    const cool = new PointLight('#7FD8BE', 1, 0, 0.8); cool.position.set(-50, -20, 40);
    scene.add(key, cool);

    const gold = new MeshStandardMaterial({ color: '#DDB23A', metalness: 1, roughness: 0.24, emissive: '#6B4E08', emissiveIntensity: 0.55 });
    const steel = new MeshStandardMaterial({ color: '#E8EDEF', metalness: 0.9, roughness: 0.2, emissive: '#8FA3AD', emissiveIntensity: 0.12 });
    const { pearl, edge } = pearlMaterial();
    const world = new Group();
    scene.add(world);

    const bracket = bracketGeometry(true), loop = new TorusGeometry(2.1, 0.34, 10, 48);
    const emerald = new Color(EMERALD), sun = new Color('#B98A0C');
    const shapes = new Map<string, ReturnType<typeof toothGeometry>>();
    const row = teeth.map((tooth) => {
      const name = `${tooth.kind}${tooth.width}`;
      if (!shapes.has(name)) shapes.set(name, toothGeometry({ ...tooth, at: 0 }));
      const shape = shapes.get(name)!, level = tooth.height * LEVEL, out = frontAt(shape, level);
      // The middle of the bracket is the middle of the group, so the tooth grows from there when it comes forward.
      const one = new Group(), body = new Mesh(shape, pearl), tie = new MeshStandardMaterial({ color: EMERALD, roughness: 0.35, emissive: '#C9A227', emissiveIntensity: 0 });
      body.rotation.z = Math.PI;
      body.position.set(0, level, -out - 1.2);
      const base = new Mesh(bracket, steel), ring = new Mesh(loop, tie);
      base.position.z = -1.45; ring.position.z = -0.4;
      one.add(body, base, ring);
      world.add(one);
      return { one, tie, out: 0 };
    });

    const glow = document.createElement('canvas'); glow.width = glow.height = 64;
    const g = glow.getContext('2d')!, ray = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    ray.addColorStop(0, 'rgba(255,255,255,.9)'); ray.addColorStop(0.3, 'rgba(255,255,255,.28)'); ray.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = ray; g.fillRect(0, 0, 64, 64);
    const halo = new Sprite(new SpriteMaterial({ map: new CanvasTexture(glow), color: '#E0B93A', transparent: true, depthWrite: false }));
    halo.scale.setScalar(9);
    const bead = new Mesh(new SphereGeometry(0.95, 20, 14), new MeshBasicMaterial({ color: '#D9A91E', toneMapped: false }));
    bead.add(halo);
    world.add(bead);
    const wire = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(), new Vector3(1, 0, 0)]), 1, 0.1, 3), gold);
    world.add(wire);

    let frame = frameOf(teeth, 1, 1), slide = 0, entry = still ? 1 : 0, run = 1, from = live.current.at, timer = 0, last = 0, seen = still, begun = false;
    const look = { x: 0, y: 0 };

    /** Moves everything on by dt seconds. Says whether anything still has to move. */
    const draw = (dt: number): boolean => {
      const now = live.current.at, count = teeth.length;
      if (seen) entry = Math.min(1, entry + dt / 1.5);
      run = Math.min(1, run + dt / 0.55);
      const aim = slideFor(teeth, now, frame), ease = still ? 1 : 1 - Math.exp(-dt * 7);
      slide += (aim - slide) * ease;
      if (Math.abs(aim - slide) < 0.01) slide = aim;
      world.rotation.y += (look.x * 0.09 - world.rotation.y) * ease;
      world.rotation.x += (look.y * 0.06 - world.rotation.x) * ease;
      let moving = entry < 1 && seen || run < 1 || slide !== aim || Math.abs(look.x * 0.09 - world.rotation.y) + Math.abs(look.y * 0.06 - world.rotation.x) > 0.0006;

      // Each tooth comes in along the wire, the far one first. The chosen one comes forward once the bead has reached it.
      const brink = edgeOf(frame), far = brink + 12;
      const places = teeth.map((t, i) => {
        const arrive = 1 - (1 - Math.max(0, Math.min(1, (entry * 1.5 - (count - 1 - i) * (0.7 / count)) / 0.8))) ** 3;
        return -far - 8 + (t.at - slide + far + 8) * arrive;
      });
      row.forEach((r, i) => {
        const goal = i === now && entry === 1 && run > 0.7 ? 1 : 0;
        r.out = still ? goal : r.out + (goal - r.out) * (1 - Math.exp(-dt * 8));
        if (Math.abs(goal - r.out) < 0.002) r.out = goal; else moving = true;
      });
      const pull = (s: number) => row.reduce((sum, r, i) => (r.out ? sum + r.out * Math.exp(-(((s - places[i]) / 6.8) ** 2)) : sum), 0);
      const spot = (s: number) => {
        const p = onWire(s, frame), out = pull(s) * 6;
        return new Vector3(p.x + Math.sin(p.turn) * out, p.y - pull(s) * 0.7, p.z + Math.cos(p.turn) * out);
      };
      const steps = 120, reach = brink + 1, line: Vector3[] = [];
      for (let i = 0; i <= steps; i++) line.push(spot(-reach + (2 * reach * i) / steps));
      wire.geometry.dispose();
      // About three pixels thick at any size, like the gold line that joins the sections.
      wire.geometry = new TubeGeometry(new CatmullRomCurve3(line), steps, 1.7 / frame.scale, 7);

      row.forEach(({ one, tie, out }, i) => {
        const p = onWire(places[i], frame);
        one.visible = Math.abs(places[i]) < far;
        one.position.copy(spot(places[i]));
        one.rotation.set(-0.1 * out, p.turn, 0);
        one.scale.setScalar(1 + 0.2 * out);
        tie.color.copy(emerald).lerp(sun, out);
        tie.emissiveIntensity = out * 0.1;
      });
      bead.visible = run < 1 && !still;
      if (bead.visible) { const s = places[from] + (places[now] - places[from]) * smooth(run / 0.8); bead.position.copy(spot(s)); bead.position.z += 0.6; }
      renderer.render(scene, camera);
      return moving;
    };

    const tick = (time: number) => {
      timer = 0;
      const more = draw(Math.min(Math.max(time - last, 0) / 1000, 0.05));
      last = time;
      if (more && !document.hidden) timer = requestAnimationFrame(tick);
    };
    const wake = () => { if (still) { draw(1); draw(1); } else if (!timer) { last = performance.now(); timer = requestAnimationFrame(tick); } };
    let before = live.current.at;
    live.current.go = () => { if (before !== live.current.at) { from = before; before = live.current.at; run = entry < 1 || still ? 1 : 0; } wake(); };
    live.current.paint = () => {
      const { light } = live.current;
      renderer.toneMappingExposure = light ? 1.2 : 0.95;
      scene.environmentIntensity = light ? 0.8 : 0.62;
      edge.value = light ? 0.66 : 0;
      cool.intensity = light ? 0.5 : 1.4;
      halo.material.blending = light ? NormalBlending : AdditiveBlending;
      halo.material.needsUpdate = true;
      wake();
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      frame = frameOf(teeth, w, h);
      slide = slideFor(teeth, live.current.at, frame);
      camera.aspect = w / h;
      camera.fov = (2 * Math.atan(h / frame.scale / 2 / BACK) * 180) / Math.PI;
      camera.updateProjectionMatrix();
      draw(0);
      if (!begun) { begun = true; live.current.onReady(); }
      wake();
    };
    const sizes = new ResizeObserver(resize); sizes.observe(box);
    // The teeth come in when the row is really in view.
    const watcher = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; wake(); } }, { threshold: 0.35 }); watcher.observe(box);
    const area = box.closest('section') ?? box;
    const lean = (e: Event) => {
      const { clientX, clientY, pointerType } = e as PointerEvent;
      if (pointerType !== 'mouse' || still) return;
      look.x = (clientX / window.innerWidth) * 2 - 1; look.y = (clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    area.addEventListener('pointermove', lean);
    resize();
    live.current.paint();

    return () => {
      cancelAnimationFrame(timer);
      live.current.go = live.current.paint = () => {};
      sizes.disconnect(); watcher.disconnect();
      area.removeEventListener('pointermove', lean);
      scene.traverse((o) => { const mesh = o as Mesh; mesh.geometry?.dispose(); [mesh.material].flat().forEach((m) => m?.dispose()); });
      halo.material.map?.dispose();
      room.dispose(); around.dispose(); pmrem.dispose(); renderer.dispose();
      canvas.remove();
    };
  }, [teeth]);

  return <div ref={holder} className="review-arch-canvas" />;
};

export default ReviewArch;
