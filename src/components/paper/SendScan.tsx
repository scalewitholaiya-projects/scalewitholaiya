'use client';

import { useRef, useState, type ReactNode } from 'react';
import { SCAN, scanPieces } from '@/lib/leads/scan-rules';

/** Asks the website for one step of sending files: "start", "piece" or "done". It throws words that can be shown. */
export type SendStep = (step: 'start' | 'piece' | 'done', b: Record<string, unknown>) => Promise<unknown>;

/** A phone photo is far bigger than a page needs. This keeps it sharp enough to read and small enough to send. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  try {
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' }), scale = Math.min(1, 2000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const small = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.75));
    return small && (small.size < file.size || !['image/jpeg', 'image/png'].includes(file.type)) ? small : file;
  } catch { return file; }
}
const text = (b: Blob) => new Promise<string>((yes, no) => { const r = new FileReader(); r.onload = () => yes(String(r.result).split(',')[1] ?? ''); r.onerror = no; r.readAsDataURL(b); });

async function sendAll(files: File[], step: SendStep, tell: (share: number) => void): Promise<void> {
  const small: Blob[] = [];
  for (const f of files) small.push(await shrink(f));
  const { set } = await step('start', { files: small.map((b, i) => ({ name: files[i].name, size: b.size })) }) as { set: string };
  const pieces = small.flatMap((b, file) => Array.from({ length: scanPieces(b.size) }, (_, n) => ({ file, n, b })));
  let done = 0;
  for (const { file, n, b } of pieces) {
    const data = await text(b.slice(n * SCAN.piece, (n + 1) * SCAN.piece));
    // A weak connection gets a second try before anything is said about it.
    await step('piece', { set, file, n, data }).catch(() => step('piece', { set, file, n, data }));
    tell(++done / pieces.length);
  }
  await step('done', { set });
}

/** One button that chooses a scan or photos and sends them. The look comes from where it stands. */
export function SendScan({ step, className, children, onProblem }: { step: SendStep; className: string; children: ReactNode; onProblem: (words: string) => void }) {
  const box = useRef<HTMLInputElement>(null);
  const [share, setShare] = useState<number | null>(null);
  const go = async (list: FileList | null) => {
    const files = [...(list ?? [])];
    if (!files.length) return;
    onProblem(''); setShare(0);
    try { await sendAll(files, step, setShare); } catch (e) { onProblem(e instanceof Error ? e.message : 'The files didn’t go. Please try again.'); }
    setShare(null);
    if (box.current) box.current.value = '';
  };
  return <>
    <input ref={box} type="file" multiple accept="application/pdf,image/jpeg,image/png" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void go(e.target.files)} />
    <button type="button" className={className} disabled={share !== null} onClick={() => box.current?.click()} aria-live="polite">{share === null ? children : `Sending, ${Math.round(share * 100)}%`}</button>
  </>;
}
