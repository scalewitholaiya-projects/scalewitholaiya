'use client';

import type { CSSProperties, ReactNode } from 'react';
import { leanBy } from '@/lib/lean';
import { cn } from '@/lib/utils';

/** Holds something flat, such as a photo or a picture, in 3D. It leans towards the mouse or a finger. "turn" and "tip" say how it sits at rest, in degrees. */
const Lean = ({ children, turn = 0, tip = 0, across = 22, down = 14, className }: { children: ReactNode; turn?: number; tip?: number; across?: number; down?: number; className?: string }) => (
  <div {...leanBy(across, down)} className={cn('lean-3d', className)} style={{ '--ry': `${turn}deg`, '--rx': `${tip}deg` } as CSSProperties}>{children}</div>
);

export default Lean;
