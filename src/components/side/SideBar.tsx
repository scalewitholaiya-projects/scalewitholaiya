'use client';

import { ArrowRight } from 'lucide-react';
import { BOTH, SIDE_NAMES, type Pathway } from '@/content/pathways';
import { cn } from '@/lib/utils';
import { useSide } from './useSide';

/** Green is always dental, and gold is always every other business. */
export const SIDE_LOOK: Record<Pathway, { on: string; dot: string; line: string; soft: string }> = {
  dental: { on: 'bg-[#0E7C66] text-white', dot: 'bg-[#0E7C66]', line: 'border-[#0E7C66]', soft: 'bg-[#0E7C66]/10 text-[#0B5E4E] dark:text-[#5FD0B5]' },
  general: { on: 'bg-[#C9A227] text-[#0F1B2D]', dot: 'bg-[#C9A227]', line: 'border-[#C9A227]', soft: 'bg-[#C9A227]/15 text-[#6E5710] dark:text-[#E3C35B]' },
};
export const SideTag = ({ side, className }: { side?: Pathway; className?: string }) => <span className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 font-sans text-xs font-semibold', side ? SIDE_LOOK[side].soft : 'bg-muted text-muted-foreground', className)}>{side ? (side === 'dental' ? 'Dental' : 'Other business') : 'Not sorted'}</span>;

/** The two sides of the business, above everything that belongs to only one of them. "waits": what needs him on each side of this page. "loose": how many are on neither side yet. */
export function SideBar({ waits, loose = 0, what = 'person', onChange }: { waits?: Record<Pathway, number>; loose?: number; what?: string; onChange?: () => void }) {
  const [side, setSide] = useSide();
  return (
    <div className="mb-8">
      <div role="group" aria-label="Which side of your business" className="grid grid-cols-2 gap-1.5 rounded-2xl border bg-card p-1.5">
        {BOTH.map((p) => { const on = p === side, n = waits?.[p] ?? 0; return (
          <button key={p} type="button" aria-pressed={on} onClick={() => { if (on) return; onChange?.(); setSide(p); }} className={cn('flex min-h-12 items-center justify-center gap-2.5 rounded-xl px-3 py-2 text-center text-sm font-semibold leading-tight transition-colors sm:text-base', on ? SIDE_LOOK[p].on : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
            {!on && <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', SIDE_LOOK[p].dot)} />}<span>{SIDE_NAMES[p]}</span>
            {n > 0 && <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs tabular-nums', on ? 'bg-black/15' : 'bg-muted text-foreground')}>{n}<span className="sr-only"> waiting for you</span></span>}
          </button>); })}
      </div>
      {loose > 0 && <a href="/admin-olaiya/sort" className="group mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-dashed border-amber-600/70 px-4 py-2.5 text-sm"><span>{loose} {loose === 1 ? `${what} isn’t` : `${{ person: 'people', business: 'businesses', client: 'clients' }[what] ?? what} aren’t`} on either side yet, so this page doesn’t show {loose === 1 ? (what === 'business' ? 'it' : 'them') : 'them'}.</span><span className="inline-flex items-center gap-1.5 font-semibold text-primary">Sort {loose === 1 && what === 'business' ? 'it' : 'them'}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span></a>}
    </div>
  );
}
