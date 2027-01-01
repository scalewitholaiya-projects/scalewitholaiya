// The moving backgrounds, drawn on a canvas: a net of points, or the wires of a brace on the dental pages. The website and the free tools share them.
// Each stops when it's off screen or the tab is hidden, and stays still for people who ask their device for less motion.

type Place = { w: number; h: number; colour: string; mouse: { x: number; y: number } };
type Net = { draw: (dt: number) => void; lay: (before: { w: number; h: number }) => void };

/** Runs one background on its canvas. Answers with a way to stop it. */
const start = (canvas: HTMLCanvasElement, make: (g: CanvasRenderingContext2D, at: Place) => Net) => {
  const g = canvas.getContext('2d');
  if (!g) return () => {};
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at: Place = { w: 0, h: 0, colour: '#7FD8BE', mouse: { x: -999, y: -999 } };
  const { draw, lay } = make(g, at);
  let frame = 0, last = 0, onScreen = false;
  const loop = (now: number) => {
    frame = 0;
    if (!onScreen || document.hidden) return;
    // A phone draws every second frame, which looks the same and is kinder to the battery.
    if (at.w > 700 || now - last > 28) {
      // On a slow device the first frame can be stamped before "last", so time must never run backwards.
      draw(Math.min(Math.max(now - last, 0) / 1000, 0.05));
      last = now;
    }
    frame = requestAnimationFrame(loop);
  };
  const run = () => { if (!still && !frame && onScreen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio, 1.5), before = { w: at.w, h: at.h };
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    at.w = canvas.clientWidth; at.h = canvas.clientHeight;
    canvas.width = at.w * ratio; canvas.height = at.h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    lay(before);
    draw(0);
  };
  const tint = () => { at.colour = getComputedStyle(canvas).color || at.colour; if (!frame && at.w) draw(0); };
  const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const box = canvas.getBoundingClientRect(); at.mouse.x = e.clientX - box.left; at.mouse.y = e.clientY - box.top; };

  tint(); resize();
  const sizes = new ResizeObserver(resize); sizes.observe(canvas);
  // A background that was taken off the page cleans up after itself.
  const watcher = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (canvas.isConnected) run(); else stop(); }); watcher.observe(canvas);
  // Dark or light mode can change while the page is open.
  const themes = new MutationObserver(() => setTimeout(tint, 60)); themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('pointermove', move);
  document.addEventListener('visibilitychange', run);
  const stop = () => {
    cancelAnimationFrame(frame); onScreen = false;
    sizes.disconnect(); watcher.disconnect(); themes.disconnect();
    window.removeEventListener('pointermove', move);
    document.removeEventListener('visibilitychange', run);
  };
  return stop;
};

/** A quiet network of points that link up near the mouse, with small signals passing along the lines. */
export const startPoints = (canvas: HTMLCanvasElement) => start(canvas, (g, at) => {
  const REACH = 150;
  let dots: { x: number; y: number; vx: number; vy: number }[] = [];
  let signals: { a: number; b: number; t: number }[] = [];

  const draw = (dt: number) => {
    g.clearRect(0, 0, at.w, at.h);
    g.strokeStyle = g.fillStyle = at.colour;
    for (const d of dots) {
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.x < 0 || d.x > at.w) d.vx *= -1;
      if (d.y < 0 || d.y > at.h) d.vy *= -1;
      d.x = Math.max(0, Math.min(at.w, d.x)); d.y = Math.max(0, Math.min(at.h, d.y));
    }
    const near: [number, number][] = [];
    dots.forEach((a, i) => {
      for (let j = i + 1; j < dots.length; j++) {
        const gap = Math.hypot(a.x - dots[j].x, a.y - dots[j].y);
        if (gap > REACH) continue;
        near.push([i, j]);
        g.globalAlpha = (1 - gap / REACH) * 0.32;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(dots[j].x, dots[j].y); g.stroke();
      }
      const toMouse = Math.hypot(a.x - at.mouse.x, a.y - at.mouse.y);
      if (toMouse < 200) { g.globalAlpha = (1 - toMouse / 200) * 0.7; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(at.mouse.x, at.mouse.y); g.stroke(); }
      g.globalAlpha = 0.6;
      g.beginPath(); g.arc(a.x, a.y, 1.8, 0, 7); g.fill();
    });
    if (signals.length < 5 && near.length && Math.random() < dt * 2) { const [a, b] = near[Math.floor(Math.random() * near.length)]; signals.push({ a, b, t: 0 }); }
    g.fillStyle = '#E0B93A';
    signals = signals.filter((s) => (s.t += dt * 0.9) < 1);
    for (const s of signals) {
      const a = dots[s.a], b = dots[s.b];
      g.globalAlpha = Math.sin(s.t * Math.PI);
      g.beginPath(); g.arc(a.x + (b.x - a.x) * s.t, a.y + (b.y - a.y) * s.t, 2.8, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  };
  return { draw, lay: (before) => {
    const wanted = Math.min(64, Math.round((at.w * at.h) / 13000));
    const sx = before.w ? at.w / before.w : 1, sy = before.h ? at.h / before.h : 1;
    for (const d of dots) { d.x *= sx; d.y *= sy; }
    dots = Array.from({ length: wanted }, (_, i) => dots[i] ?? { x: Math.random() * at.w, y: Math.random() * at.h, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 });
    signals = [];
  } };
});

const GAP = 84;

/** Quiet rows of wire and brackets on the curve of a smile. They flex, lean towards the mouse, and carry small lights along. */
export const startWires = (canvas: HTMLCanvasElement) => start(canvas, (g, at) => {
  let rows: { y: number; bow: number; phase: number; lights: { at: number; speed: number }[] }[] = [];
  const pull = { x: -999, y: -999, on: 0 };

  let clock = 0;
  /** The height of a wire at x. */
  const level = (row: (typeof rows)[number], x: number) => {
    const across = (x / at.w) * 2 - 1;
    const y = row.y + row.bow * (1 - across * across) + Math.sin(clock * 0.5 + row.phase + across * 2.2) * 5;
    if (pull.on < 0.01) return y;
    const near = Math.exp(-(((x - pull.x) / 130) ** 2)) * Math.exp(-(((y - pull.y) / 110) ** 2));
    return y + (pull.y - y) * near * 0.45 * pull.on;
  };
  const draw = (dt: number) => {
    clock += dt;
    const over = at.mouse.x > 0 && at.mouse.x < at.w && at.mouse.y > 0 && at.mouse.y < at.h;
    if (over) { if (pull.on < 0.05) { pull.x = at.mouse.x; pull.y = at.mouse.y; } pull.x += (at.mouse.x - pull.x) * Math.min(1, dt * 6); pull.y += (at.mouse.y - pull.y) * Math.min(1, dt * 6); }
    pull.on += ((over ? 1 : 0) - pull.on) * Math.min(1, dt * 4);
    g.clearRect(0, 0, at.w, at.h);
    for (const row of rows) {
      g.strokeStyle = g.fillStyle = at.colour;
      g.globalAlpha = 0.34; g.lineWidth = 1.3;
      g.beginPath();
      for (let x = -10; x <= at.w + 10; x += 14) g.lineTo(x, level(row, x));
      g.stroke();
      for (let x = (at.w % GAP) / 2 - GAP / 2; x < at.w + GAP; x += GAP) {
        const y = level(row, x), turn = Math.atan2(level(row, x + 6) - level(row, x - 6), 12);
        const lit = row.lights.reduce((most, l) => Math.max(most, 1 - Math.abs(l.at - x) / 46), 0);
        g.save();
        g.translate(x, y); g.rotate(turn);
        g.globalAlpha = 0.42 + lit * 0.5; g.lineWidth = 1.4;
        g.strokeStyle = g.fillStyle = lit > 0.05 ? '#E0B93A' : at.colour;
        g.beginPath(); g.roundRect(-5.5, -5.5, 11, 11, 3); g.stroke();
        for (const sx of [-4.4, 1.6]) { g.fillRect(sx, -8.6, 2.8, 2.4); g.fillRect(sx, 6.2, 2.8, 2.4); }
        g.restore();
      }
      g.fillStyle = '#E0B93A';
      for (const l of row.lights) {
        l.at += l.speed * dt;
        if (l.at > at.w + 60) l.at = -60 - Math.random() * at.w * 0.6;
        g.globalAlpha = 0.9;
        g.beginPath(); g.arc(l.at, level(row, l.at), 2.8, 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
  };
  return { draw, lay: () => {
    const bow = Math.min(90, at.w * 0.09), count = Math.max(2, Math.round(at.h / 170));
    rows = Array.from({ length: count }, (_, i) => rows[i] && rows[i].bow === bow ? { ...rows[i], y: ((i + 0.5) / count) * at.h - bow * 0.6 } : {
      y: ((i + 0.5) / count) * at.h - bow * 0.6, bow, phase: i * 1.7,
      lights: [{ at: Math.random() * at.w, speed: 46 + (i % 3) * 14 }],
    });
  } };
});
