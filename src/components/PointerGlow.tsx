'use client';

import { useEffect } from 'react';

/** Tells every card marked "glow" where the mouse is, so its light can follow. The look is in globals.css. */
const PointerGlow = () => {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    const move = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>('.glow');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--gx', `${e.clientX - box.left}px`);
      card.style.setProperty('--gy', `${e.clientY - box.top}px`);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return null;
};

export default PointerGlow;
