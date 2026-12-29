'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { day, type Act, type Card } from '@/components/leads/shared';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { SIGNER } from '@/content/papers';
import { scanPieces } from '@/lib/leads/scan-rules';
import { lagosDay } from '@/lib/leads/score';
import type { PaperRef, ScanFile } from '@/lib/leads/types';

type Kept = { files: ScanFile[]; items: { key: string; text: string }[] };
type At = { id: string; paper: string };

/** The files they sent, opened from the private database one piece at a time. */
export function SignedCopy({ act, at, onLoad, again }: { act: Act; at: At; onLoad?: (k: Kept) => void; again?: string }) {
  const [kept, setKept] = useState<Kept | null>(null);
  const [busy, setBusy] = useState(-1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { let on = true; void act('penSee', at).then((k?: Kept) => { if (on && k) { setKept(k); onLoad?.(k); } }); return () => { on = false; }; }, [at.paper, again]);
  const open = async (f: ScanFile, i: number) => {
    // Opened first, so the browser doesn't stop a window that comes later.
    const tab = window.open('', '_blank'); setBusy(i);
    const parts: BlobPart[] = [];
    for (let n = 0; n < scanPieces(f.size); n++) { const got = await act('penSee', { ...at, file: i, n }) as { data: string } | undefined; if (!got) { tab?.close(); setBusy(-1); return; } parts.push(Uint8Array.from(atob(got.data), (c) => c.charCodeAt(0))); }
    const url = URL.createObjectURL(new Blob(parts, { type: f.type }));
    if (tab) tab.location.href = url; else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 600_000); setBusy(-1);
  };
  if (!kept) return <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Loading" />;
  if (!kept.files.length) return <p className="text-sm text-muted-foreground">No scan is kept here yet.</p>;
  return <ul className="flex flex-wrap gap-2">{kept.files.map((f, i) => <li key={f.hash + i}><Button type="button" size="sm" variant="outline" disabled={busy >= 0} onClick={() => void open(f, i)}>{busy === i ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-1.5 h-4 w-4" />}{f.type === 'application/pdf' ? 'Signed copy' : 'Photo'}{kept.files.length > 1 ? ` ${i + 1}` : ''}</Button></li>)}</ul>;
}

/** Ismail checks the handwriting himself, then records it. The first invoice follows, the same as after a signature online. */
export function PenRecord({ card, act, r, onClose, children }: { card: Card; act: Act; r: PaperRef; onClose: () => void; children: ReactNode }) {
  const at = { id: card.id, paper: r.id }, quote = r.kind === 'quotation', today = lagosDay(Date.now());
  const [kept, setKept] = useState<Kept>();
  const [form, setForm] = useState({ name: '', on: '', mine: '', own: false, checked: false });
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const has = Boolean(kept?.files.length), label = 'block font-medium', box = 'mt-1 font-normal';
  const tick = (on: boolean, change: (on: boolean) => void, words: ReactNode, key?: string) => <label key={key} className="mt-3 flex items-start gap-3"><Checkbox className="mt-0.5" checked={on} onCheckedChange={(v) => change(v === true)} /><span>{words}</span></label>;
  return (
    <form className="mt-4 rounded-xl border border-primary/50 bg-primary/5 p-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); if (await act('penRecord', { ...at, name: form.name, on: form.on, mine: form.mine, checked: form.checked, ticks, came: form.own ? 'paper' : 'scan' })) onClose(); setBusy(false); }}>
      <p className="text-base font-semibold">Check the signed copy, then record it</p>
      <p className="mt-1 text-muted-foreground">{has ? `This came on ${day(r.pen?.sent)}. Look at every page.` : 'Add the scan or photos you got, so they’re kept with the record.'}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">{r.pen?.sent && <SignedCopy act={act} at={at} again={r.pen.sent} onLoad={setKept} />}{children}</div>
      {!r.pen?.sent && tick(form.own, (own) => setForm({ ...form, own }), 'I have the paper itself, and I’m keeping it')}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={label}>The name on the signature<Input className={box} value={form.name} autoComplete="off" placeholder={r.to.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className={label}>The date they wrote<Input type="date" className={box} min={r.date} max={today} value={form.on} onChange={(e) => setForm({ ...form, on: e.target.value })} /></label>
      </div>
      {!quote && <Choices act={act} at={at} kept={kept} ticks={ticks} onTick={(k, on) => setTicks({ ...ticks, [k]: on })} tick={tick} />}
      {!quote && <label className={`${label} mt-4`}>If you signed the same copy by hand too, the date you wrote<Input type="date" className={`${box} sm:max-w-[14rem]`} min={r.date} max={today} value={form.mine} onChange={(e) => setForm({ ...form, mine: e.target.value })} /><span className="mt-1 block font-normal text-muted-foreground">Leave it empty if you didn’t. You, {SIGNER.name}, signed this agreement online when you sent it, and that still counts.</span></label>}
      <div className="border-t pt-1 mt-4">{tick(form.checked, (checked) => setForm({ ...form, checked }), <>I’ve looked at every page. It’s number {r.no}, nothing is missing, crossed out or added by hand, and {r.to.name} signed and dated it.</>)}</div>
      <p className="mt-3 text-muted-foreground">{quote ? 'This records their yes, and their invoice goes by itself.' : 'You both then get a copy by email, and their first invoice goes by itself.'} It can’t be taken back.</p>
      <div className="mt-4 flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy || !form.name.trim() || !form.on || !form.checked || !(has || form.own)}>{busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Record the signature</Button><Button type="button" size="sm" variant="outline" onClick={onClose}>Not now</Button></div>
    </form>
  );
}
/** The boxes they ticked with a pen, copied over by Ismail. */
function Choices({ act, at, kept, ticks, onTick, tick }: { act: Act; at: At; kept?: Kept; ticks: Record<string, boolean>; onTick: (key: string, on: boolean) => void; tick: (on: boolean, change: (on: boolean) => void, words: ReactNode, key?: string) => ReactNode }) {
  const [items, setItems] = useState<Kept['items']>(kept?.items ?? []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { let on = true; void act('penSee', at).then((k?: Kept) => { if (on && k) setItems(k.items); }); return () => { on = false; }; }, [at.paper]);
  return <div className="mt-4"><p className="font-medium">Boxes they ticked on the paper</p>{items.map((x) => tick(Boolean(ticks[x.key]), (on) => onTick(x.key, on), x.text, x.key))}</div>;
}
