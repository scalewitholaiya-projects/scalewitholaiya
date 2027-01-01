'use client';

import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { leanBy } from '@/lib/lean';
import { cn } from '@/lib/utils';

export type SceneProps = { onReady: () => void; onLost: () => void };

/** A 3D piece over its flat drawing. The drawing shows until the piece is ready. It stays, turning gently, in browsers without 3D graphics, and stays still for anyone who asks their device for less motion. */
const Scene3D = ({ Scene, flat, className }: { Scene: ComponentType<SceneProps>; flat: ReactNode; className?: string }) => {
  const [still, setStill] = useState(true);
  const [move, setMove] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const check = () => { setStill(calm.matches); setMove(!calm.matches); if (calm.matches) setReady(false); };
    check();
    calm.addEventListener('change', check);
    return () => calm.removeEventListener('change', check);
  }, []);

  return (
    <div className={cn('scene-3d', still || 'is-moving', ready && 'is-ready', className)}>
      <div className="scene-3d-flat" {...leanBy(26, 16)}><div>{flat}</div></div>
      {move && <Scene onReady={() => setReady(true)} onLost={() => { setReady(false); setMove(false); }} />}
    </div>
  );
};

export default Scene3D;
