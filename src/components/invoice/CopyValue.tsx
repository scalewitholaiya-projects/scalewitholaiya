'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** A small copy button beside a number, so nobody has to type an account number by hand. */
export function CopyValue({ text, what }: { text: string; what: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${what}`} className="ml-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-[#0E7C66]/35 px-3 align-middle text-xs font-medium text-[#0E7C66] transition-colors hover:bg-[#0E7C66]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C66] print:hidden"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { window.prompt('Copy this:', text); } }}>
      {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}{done ? 'Copied' : 'Copy'}
    </button>
  );
}
export const SaveButton = () => (
  <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center rounded-full bg-[#0E7C66] px-6 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-[#0b6553] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C66] focus-visible:ring-offset-2">Save as PDF</button>
);
