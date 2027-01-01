import type { PointerEvent } from 'react';

const move = (across: number, down: number) => (event: PointerEvent<HTMLElement>) => {
  const { currentTarget: at } = event, box = at.getBoundingClientRect();
  at.style.setProperty('--ly', `${((event.clientX - box.left) / box.width - 0.5) * across}deg`);
  at.style.setProperty('--lx', `${((event.clientY - box.top) / box.height - 0.5) * -down}deg`);
};
const rest = ({ currentTarget: at }: PointerEvent<HTMLElement>) => { at.style.removeProperty('--ly'); at.style.removeProperty('--lx'); };

/** Leans a CSS 3D piece towards the mouse, or a finger sliding sideways. The numbers are how many degrees it may turn across and down. */
export const leanBy = (across: number, down: number) => ({ onPointerMove: move(across, down), onPointerLeave: rest, onPointerUp: (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== 'mouse') rest(e); }, onPointerCancel: rest });
