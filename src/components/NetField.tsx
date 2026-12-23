'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/** A quiet network of points that link up near the mouse, with small signals passing along the lines. Decoration only. */
const NetField = ({ className }: { className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d');
    if (!g) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const REACH = 150;
    let w = 0, h = 0, frame = 0, last = 0, onScreen = false, colour = '#7FD8BE';
    let dots: { x: number; y: number; vx: number; vy: number }[] = [];
    let signals: { a: number; b: number; t: number }[] = [];
    const mouse = { x: -999, y: -999 };

    const draw = (dt: number) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = g.fillStyle = colour;
      for (const d of dots) {
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.x < 0 || d.x > w) d.vx *= -1;
        if (d.y < 0 || d.y > h) d.vy *= -1;
        d.x = Math.max(0, Math.min(w, d.x)); d.y = Math.max(0, Math.min(h, d.y));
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
        const toMouse = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (toMouse < 200) { g.globalAlpha = (1 - toMouse / 200) * 0.7; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mouse.x, mouse.y); g.stroke(); }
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
    const loop = (now: number) => {
      frame = 0;
      if (!onScreen || document.hidden) return;
      // On a slow device the first frame can be stamped before "last", so time must never run backwards.
      draw(Math.min(Math.max(now - last, 0) / 1000, 0.05));
      last = now;
      frame = requestAnimationFrame(loop);
    };
    const run = () => { if (!still && !frame && onScreen && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 1.5);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      const wanted = Math.min(64, Math.round((w * h) / 13000));
      dots = Array.from({ length: wanted }, (_, i) => dots[i] ?? { x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 });
      signals = [];
      draw(0);
    };
    const tint = () => { colour = getComputedStyle(canvas).color; if (!frame) draw(0); };
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const box = canvas.getBoundingClientRect(); mouse.x = e.clientX - box.left; mouse.y = e.clientY - box.top; };

    tint(); resize();
    const sizes = new ResizeObserver(resize); sizes.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }); watcher.observe(canvas);
    // Dark or light mode can change while the page is open.
    const themes = new MutationObserver(() => setTimeout(tint, 60)); themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('pointermove', move);
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelAnimationFrame(frame); onScreen = false;
      sizes.disconnect(); watcher.disconnect(); themes.disconnect();
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn('net-field pointer-events-none absolute inset-0 h-full w-full text-[#0E7C66] dark:text-[#7FD8BE]', className)} />;
};

export default NetField;
