'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { isGeneralPage } from '@/content/general-pages';
import { PointField } from './PointField';
import { cn } from '@/lib/utils';

const GAP = 84;

/** Quiet rows of wire and brackets on the curve of a smile. They flex, lean towards the mouse, and carry small lights along. Decoration only. */
const WireField = ({ className }: { className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d');
    if (!g) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, frame = 0, last = 0, clock = 0, onScreen = false, colour = '#7FD8BE';
    let rows: { y: number; bow: number; phase: number; lights: { at: number; speed: number }[] }[] = [];
    const mouse = { x: -999, y: -999 }, pull = { x: -999, y: -999, on: 0 };

    /** The height of a wire at x. */
    const level = (row: (typeof rows)[number], x: number) => {
      const across = (x / w) * 2 - 1;
      const y = row.y + row.bow * (1 - across * across) + Math.sin(clock * 0.5 + row.phase + across * 2.2) * 5;
      if (pull.on < 0.01) return y;
      const near = Math.exp(-(((x - pull.x) / 130) ** 2)) * Math.exp(-(((y - pull.y) / 110) ** 2));
      return y + (pull.y - y) * near * 0.45 * pull.on;
    };
    const draw = (dt: number) => {
      clock += dt;
      const over = mouse.x > 0 && mouse.x < w && mouse.y > 0 && mouse.y < h;
      if (over) { if (pull.on < 0.05) { pull.x = mouse.x; pull.y = mouse.y; } pull.x += (mouse.x - pull.x) * Math.min(1, dt * 6); pull.y += (mouse.y - pull.y) * Math.min(1, dt * 6); }
      pull.on += ((over ? 1 : 0) - pull.on) * Math.min(1, dt * 4);
      g.clearRect(0, 0, w, h);
      for (const row of rows) {
        g.strokeStyle = g.fillStyle = colour;
        g.globalAlpha = 0.34; g.lineWidth = 1.3;
        g.beginPath();
        for (let x = -10; x <= w + 10; x += 14) g.lineTo(x, level(row, x));
        g.stroke();
        for (let x = (w % GAP) / 2 - GAP / 2; x < w + GAP; x += GAP) {
          const y = level(row, x), turn = Math.atan2(level(row, x + 6) - level(row, x - 6), 12);
          const lit = row.lights.reduce((most, l) => Math.max(most, 1 - Math.abs(l.at - x) / 46), 0);
          g.save();
          g.translate(x, y); g.rotate(turn);
          g.globalAlpha = 0.42 + lit * 0.5; g.lineWidth = 1.4;
          g.strokeStyle = g.fillStyle = lit > 0.05 ? '#E0B93A' : colour;
          g.beginPath(); g.roundRect(-5.5, -5.5, 11, 11, 3); g.stroke();
          for (const sx of [-4.4, 1.6]) { g.fillRect(sx, -8.6, 2.8, 2.4); g.fillRect(sx, 6.2, 2.8, 2.4); }
          g.restore();
        }
        g.fillStyle = '#E0B93A';
        for (const l of row.lights) {
          l.at += l.speed * dt;
          if (l.at > w + 60) l.at = -60 - Math.random() * w * 0.6;
          g.globalAlpha = 0.9;
          g.beginPath(); g.arc(l.at, level(row, l.at), 2.8, 0, 7); g.fill();
        }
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
      const bow = Math.min(90, w * 0.09), count = Math.max(2, Math.round(h / 170));
      rows = Array.from({ length: count }, (_, i) => rows[i] && rows[i].bow === bow ? { ...rows[i], y: ((i + 0.5) / count) * h - bow * 0.6 } : {
        y: ((i + 0.5) / count) * h - bow * 0.6, bow, phase: i * 1.7,
        lights: [{ at: Math.random() * w, speed: 46 + (i % 3) * 14 }],
      });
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

/** The moving background: a network of points, or the wires of a brace on the dental pages. */
const NetField = ({ className }: { className?: string }) => (isGeneralPage(usePathname()) ? <PointField className={className} /> : <WireField className={className} />);

export default NetField;
