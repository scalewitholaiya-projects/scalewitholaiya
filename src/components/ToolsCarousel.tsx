'use client';

import { ArrowDown } from 'lucide-react';
import { toolsFor, type ToolId } from '@/content/free-tools';
import type { Pathway } from '@/content/pathways';
import { useAutoStep } from '@/hooks/use-auto-step';
import { leanBy } from '@/lib/lean';
import { cn } from '@/lib/utils';

/** The free tools on a turning 3D ring. The one in front shows the problem, then what the tool gives you. */
const ToolsCarousel = ({ side, order }: { side: Pathway; order: ToolId[] }) => {
  const tools = [...toolsFor(side)].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // Every tool twice, so the ring still looks full from the front.
  const ring = [...tools, ...tools], COUNT = ring.length;
  const { ref, step, choose } = useAutoStep<HTMLDivElement>(3800);
  const active = ((step % COUNT) + COUNT) % COUNT;

  /** Turn the short way round. */
  const goTo = (i: number) => choose((now) => {
    const move = (((i - now) % COUNT) + COUNT) % COUNT;
    return now + (move > COUNT / 2 ? move - COUNT : move);
  });

  return (
    <div ref={ref} className="tools-3d">
      <div className="tools-3d-stage" aria-hidden="true" {...leanBy(18, 10)}>
        <div className="tools-3d-floor"><span /><span /><span /></div>
        <div className="tools-3d-room">
        <div className="tools-3d-ring" style={{ transform: `translateZ(calc(var(--r) * -1)) rotateY(${step * (-360 / COUNT)}deg)` }}>
          {ring.map((tool, i) => (
            <div key={i} onClick={() => goTo(i)} className={cn('tools-3d-card', active === i && 'is-front')} style={{ transform: `rotateY(${(360 / COUNT) * i}deg) translateZ(var(--r))` }}>
              <span className="tools-3d-icon"><tool.icon className="h-7 w-7" /></span>
              <p className="mt-3 font-display text-2xl font-semibold leading-tight">{tool.title}</p>
              <p className="tools-3d-before">{tool.before}</p>
              <ArrowDown className="tools-3d-arrow h-5 w-5" />
              <p className="tools-3d-after">{tool.after}</p>
            </div>
          ))}
        </div>
        </div>
      </div>
      <div className="mt-2 flex justify-center gap-2">
        {tools.map((tool, i) => (
          <button key={tool.id} type="button" onClick={() => goTo(active < tools.length ? i : i + tools.length)} aria-pressed={active % tools.length === i} aria-label={`Show ${tool.title}: ${tool.after}`} className={cn('grid h-10 w-10 place-items-center rounded-full border transition-colors', active % tools.length === i ? 'border-[#C9A227] bg-[#C9A227] text-[#0F1B2D]' : 'border-foreground/20 text-quiet hover:border-[#C9A227] hover:text-foreground')}>
            <tool.icon className="h-4 w-4" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ToolsCarousel;
