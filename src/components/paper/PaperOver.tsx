'use client';

import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { SaveButton } from '@/components/invoice/CopyValue';
import { Paper, label } from '@/components/invoice/InvoiceSheet';
import type { Block } from '@/content/papers';
import { Blocks, type Shown } from './PaperSheet';

export interface OverProps { title: string; no: string; to: string; person?: string; side: { name: string; text: string }; blocks: Block[]; note?: ReactNode }
/** One page on the brand's own paper, for something he sends himself. */
export const OwnPaper = ({ title, no, to, person, side, blocks }: OverProps) => (
  <Paper title={title} no={no}>
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DFD2] pb-6"><div><p className={label}>{title === 'Client story' ? 'Client' : 'For'}</p><p className="mt-1.5 text-lg font-semibold leading-snug">{to}</p>{person && to !== person && <p className="text-[15px] text-[#4C5A6A]">{person}</p>}</div><div className="sm:text-right"><p className={label}>{side.name}</p><p className="mt-1.5 text-[15px]">{side.text}</p></div></div>
    <Blocks view={{ blocks } as Shown} ticks={{}} />
  </Paper>
);
/** The same page, opened over the desk. Saving it as a PDF is the browser's own print, so nothing leaves by itself. */
export function PaperOver({ onClose, ...paper }: OverProps & { onClose: () => void }) {
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; document.body.style.overflow = 'hidden'; window.addEventListener('keydown', esc); return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc); }; }, [onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${paper.title}, ${paper.no}`} className="own-paper fixed inset-0 z-50 overflow-y-auto bg-[#EFE9DB] pb-12 sm:px-6 sm:pt-8">
      <style>{`@page{size:A4;margin:0}@media print{html,body{background:#fff!important;overflow:visible!important}body>*:not(.own-paper){display:none!important}.own-paper{position:static!important;overflow:visible!important;background:#fff!important;padding:0!important}.invoice-paper{zoom:.78;max-width:none!important;min-height:calc(296mm / .78);box-shadow:none!important;border-radius:0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}`}</style>
      <div className="mx-auto flex max-w-[820px] flex-wrap items-center justify-between gap-3 px-6 py-4 sm:px-0 sm:pt-0 print:hidden"><SaveButton /><button autoFocus className="inline-flex h-11 items-center rounded-full border border-[#0F1B2D]/25 px-6 text-sm font-semibold text-[#0F1B2D] hover:bg-[#0F1B2D]/5" onClick={onClose}>Close</button></div>
      <OwnPaper {...paper} />
    </div>, document.body);
}
