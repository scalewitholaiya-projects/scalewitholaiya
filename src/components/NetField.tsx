'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { isGeneralPage } from '@/content/general-pages';
import { startPoints, startWires } from '../../tools/free-tools/src/net';
import { cn } from '@/lib/utils';

/** The moving background: a network of points, or the wires of a brace on the dental pages. Decoration only. */
const NetField = ({ className }: { className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const general = isGeneralPage(usePathname());
  useEffect(() => (general ? startPoints : startWires)(ref.current!), [general]);
  return <canvas ref={ref} aria-hidden="true" className={cn('net-field pointer-events-none absolute inset-0 h-full w-full text-[#0E7C66] dark:text-[#7FD8BE]', className)} />;
};

export default NetField;
