'use client';

import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type SceneProps = { onReady: () => void; onLost: () => void };

/** A 3D piece over its flat drawing. The drawing shows until the piece is ready, and stays for anyone who asks their device for less motion. */
const Scene3D = ({ Scene, flat, className }: { Scene: ComponentType<SceneProps>; flat: ReactNode; className?: string }) => {
  const [move, setMove] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const check = () => { setMove(!calm.matches); if (calm.matches) setReady(false); };
    check();
    calm.addEventListener('change', check);
    return () => calm.removeEventListener('change', check);
  }, []);

  return (
    <div className={cn('scene-3d', ready && 'is-ready', className)}>
      <div className="scene-3d-flat">{flat}</div>
      {move && <Scene onReady={() => setReady(true)} onLost={() => { setReady(false); setMove(false); }} />}
    </div>
  );
};

export default Scene3D;
