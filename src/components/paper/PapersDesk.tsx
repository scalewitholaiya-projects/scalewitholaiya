'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Check, CircleDashed, Loader2 } from 'lucide-react';
import { Box, type Act, type Card as LeadData, type Loaded } from '@/components/leads/shared';
import { useDesk } from '@/components/leads/useDesk';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { SIDE_NAMES, type Pathway } from '@/content/pathways';
import { dateText, priceText, saleName } from '@/lib/leads/deal';
import { pathOf } from '@/lib/leads/pathway';
import { freeGiven, nameOf, paperRows, refsOf, type PaperRow } from '@/lib/leads/papers';
import { lagosDay } from '@/lib/leads/score';
import type { Lead } from '@/lib/leads/types';
import { Agreements } from './Agreements';
import { PaperChip, PapersPanel } from './PapersPanel';

const TABS = { open: 'Waiting for them', make: 'To send', signed: 'Agreed and signed', all: 'Every number', agreements: 'Agreements', settings: 'Settings' } as const;
const Figure = ({ name, n, note }: { name: string; n: number; note: string }) => <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{name}</p><p className="mt-2 font-display text-4xl font-semibold leading-tight lining-nums">{n}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>;

/** Every proposal, quotation and agreement in one place. "ask" talks to the website, or to the practice copy. */
export function PapersDesk({ ask, banner, first }: { ask: Act; banner?: string; /** Opens one client's papers straight away, from a link. */ first?: { id?: string } }) {
  const { data, problem, load, act } = useDesk(ask, banner), [side, setSide] = useSide();
  const [tab, setTab] = useState<keyof typeof TABS>('open');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const card = first?.id && data?.leads.find((l) => l.id === first.id); if (card) { if (card.pathway) setSide(card.pathway); setOpen((o) => o ?? card.id); } }, [data === null, first?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;

  const leads = data.leads as Lead[], every = paperRows(leads), rows = every.filter((r) => pathOf(r.lead, r.sale) === side), month = lagosDay(Date.now()).slice(0, 7), on = data.settings.papers && (data.settings.sending === 'on' || Boolean(banner));
  const waiting = rows.filter((r) => r.state === 'open' || r.state === 'late'), signed = rows.filter((r) => r.state === 'signed' || (r.state === 'agreed' && r.ref.kind === 'quotation'));
  // A sale that is priced, where nothing has gone yet.
  const toMake = leads.filter((l) => l.deal?.service && !['won', 'lost', 'notfit', 'stop', 'agreed', 'later'].includes(l.stage) && !l.deal.sentAt && !refsOf(l.deal).some((r) => !r.stopped)), make = toMake.filter((l) => pathOf(l, l.deal) === side);
  const waits = (p: Pathway) => toMake.filter((l) => pathOf(l, l.deal) === p).length, loose = new Set([...toMake.filter((l) => !pathOf(l, l.deal)).map((l) => l.id), ...every.filter((r) => !pathOf(r.lead, r.sale)).map((r) => r.lead.id)]).size;
  const list: PaperRow[] = { open: waiting, make: [], signed, all: rows, agreements: [], settings: [] }[tab];
  const card = data.leads.find((l) => l.id === open) as LeadData | undefined;
  const says = (r: PaperRow) => (r.ref.signed ? `Signed ${dateText(r.ref.signed.pen ?? lagosDay(r.ref.signed.at))}${r.ref.signed.pen ? ', on paper' : ''}` : r.ref.yes ? `Said yes ${dateText(lagosDay(r.ref.yes.at))}` : (r.state === 'open' || r.state === 'late') && r.ref.pen?.sent ? `It came on ${dateText(lagosDay(r.ref.pen.sent))}` : r.state === 'open' || r.state === 'late' ? `${r.ref.opened ? 'Opened' : 'Not opened yet'}. Until ${dateText(r.ref.until!)}` : r.state === 'replaced' ? `By ${r.ref.replacedBy}` : `Made ${dateText(r.ref.date)}`);
  const button = 'group grid w-full gap-x-4 gap-y-1.5 px-4 py-4 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[9rem_1.5fr_1.4fr_8rem_1.25rem] md:items-center';
  return (
    <div>
      {banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>}
      <SideBar waits={{ dental: waits('dental'), general: waits('general') }} loose={loose} what="client" onChange={() => setOpen(null)} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-bold">Proposals and agreements</h1><p className="mt-1 text-muted-foreground">{waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'paper is' : 'papers are'} waiting for a client.` : 'Nothing on this side is waiting for a client right now.'}</p></div>
        <button onClick={() => setTab('settings')} className="rounded-full border px-3 py-1 text-sm hover:bg-muted">Online papers: <span className="font-semibold">{data.settings.papers ? 'on' : 'off'}</span></button>
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-3"><Figure name="Waiting for a yes" n={waiting.filter((r) => r.ref.kind !== 'agreement').length} note="Proposals and quotations" /><Figure name="Waiting for a signature" n={waiting.filter((r) => r.ref.kind === 'agreement').length} note="You’ve signed these already" /><Figure name="Agreed this month" n={signed.filter((r) => lagosDay(r.ref.signed?.at ?? r.ref.yes!.at).startsWith(month)).length} note="Signed, or a quotation accepted" /></div>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}{t === 'make' && make.length > 0 ? ` (${make.length})` : ''}</Button>)}</div>

      {tab === 'all' && <p className="mb-4 max-w-3xl text-sm text-muted-foreground">These are the papers for {SIDE_NAMES[side].toLowerCase()}. Paper numbers run in one line across both sides, so a number that’s missing here is on the other side.</p>}
      {tab === 'agreements' ? <Agreements key={side} side={side} /> : tab === 'settings' ? <PaperSettings side={side} data={data} act={act} practice={Boolean(banner)} /> : <Card><CardContent className="p-0">
        {tab === 'make' ? (make.length ? <ul className="divide-y">{make.map((l) => <li key={l.id}><button onClick={() => setOpen(l.id)} className={button}>
          <span className="text-sm font-medium text-muted-foreground">To send</span><span className="min-w-0"><span className="block truncate font-medium">{l.business.name || l.name}</span><span className="block truncate text-sm text-muted-foreground">{l.name}</span></span><span className="text-sm text-muted-foreground">{saleName(l.deal)}</span><span className="font-semibold tabular-nums md:text-right">{priceText(l.deal!) ?? 'No price yet'}</span><ArrowRight className="hidden h-4 w-4 text-muted-foreground md:block" aria-hidden /></button></li>)}</ul>
          : <p className="px-6 py-16 text-center text-muted-foreground">Nobody is waiting for a proposal. Choose a service on a client’s card under Leads, and they show here.</p>)
          : !list.length ? <p className="px-6 py-16 text-center text-muted-foreground">{{ open: 'Nothing is waiting for an answer.', signed: 'Nothing signed yet.', all: 'No paper has gone yet.', make: '', settings: '' }[tab]}</p>
            : <ul className="divide-y">{list.map((r) => <li key={r.ref.id}><button onClick={() => setOpen(r.lead.id)} className={button}>
              <span className="text-sm font-medium tabular-nums text-muted-foreground">{r.ref.no}</span>
              <span className="min-w-0"><span className="block truncate font-medium">{r.lead.business.name || r.lead.name}</span><span className="block truncate text-sm text-muted-foreground">{nameOf(r.lead, r.ref)}, {saleName(r.sale)}</span></span>
              <span className="flex flex-wrap items-center gap-2 text-sm md:block"><PaperChip state={r.state} pen={r.ref.pen} /><span className="mt-1 block text-muted-foreground">{says(r)}</span></span>
              <span className="font-semibold tabular-nums md:text-right">{priceText(r.sale)}</span>
              <ArrowRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block" aria-hidden />
            </button></li>)}</ul>}
      </CardContent></Card>}

      {card && <Sheet open onOpenChange={(o) => { if (!o) setOpen(null); }}><SheetContent className="w-full overflow-y-auto outline-none sm:max-w-2xl" onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
        <SheetHeader className="mb-6 pr-8 text-left"><SheetTitle className="text-2xl">{card.business.name || card.name}</SheetTitle><SheetDescription>{saleName(card.deal)}{card.deal?.price ? `, ${priceText(card.deal)}` : ''}. Change the service or price on their card under Leads.</SheetDescription></SheetHeader>
        <PapersPanel card={card} act={act} billing={data.billing} on={on} />
      </SheetContent></Sheet>}
    </div>
  );
}

const WAY: [string, string][] = [
  ['You sign and send', 'Fill in the client’s details once, read both papers, type your name and press. The proposal goes to their email.'],
  ['They say yes', 'They press “Yes, go ahead” on their private page. The agreement you signed goes to them by itself.'],
  ['They sign', 'Online, with their name and a code from their own email. Or on paper, and then you check the signed copy and record it.'],
  ['The rest follows', 'You both get the signed copy as a PDF, and their first invoice goes by itself.'],
];
function PaperSettings({ data, act, practice, side }: { side: Pathway; data: Loaded; act: Act; practice: boolean }) {
  const { settings: s, billing } = data, [sure, setSure] = useState(false);
  const row = (ok: boolean, text: string) => <li className="flex gap-2.5">{ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}<span className={ok ? '' : 'text-muted-foreground'}>{text}</span></li>;
  return (
    <div className="grid gap-6">
      <Card><CardContent className="flex flex-wrap items-start justify-between gap-6 pt-6">
        <div className="max-w-xl"><h2 className="text-lg font-semibold">{s.papers ? 'Online papers are on, for both sides' : 'Online papers are off, for both sides'}</h2><p className="mt-1 text-sm text-muted-foreground">{s.papers ? 'You can sign and send from a client’s card, and you get an email at every step.' : 'Nothing can go to anyone until you turn them on. Try the sample first.'}</p>
          <ul className="mt-4 space-y-2 text-sm">{row(s.sales, 'Sales steps, in your lead settings')}{row(s.sending === 'on', 'Sending, in your lead settings')}{row(billing.on, 'Invoices, so the first one follows the signature')}</ul></div>
        <div className="flex flex-wrap gap-2">{!practice && <Button variant="outline" onClick={() => void act('paperSample')}>Email me a sample to try</Button>}{s.papers ? <Button variant="outline" onClick={() => void act('settings', { papers: false })}>Turn online papers off</Button> : <Button onClick={() => setSure(true)}>Turn online papers on</Button>}</div>
        {sure && !s.papers && <div className="w-full rounded-lg border border-amber-500/60 p-4 text-sm"><p>From now on, you can sign and send real proposals and agreements from a client’s card. Have you read how signing works, and tried the sample from start to finish?</p><div className="mt-3 flex gap-2"><Button size="sm" onClick={() => { setSure(false); void act('settings', { papers: true }); }}>Yes, turn them on</Button><Button size="sm" variant="ghost" onClick={() => setSure(false)}>Not yet</Button></div></div>}
      </CardContent></Card>
      {side === 'dental' && <Card><CardContent className="grid gap-6 pt-6 sm:grid-cols-[1fr_12rem]">
        <div><h2 className="text-lg font-semibold">Free audits for your first dental practices</h2><p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">Each one is the same audit, for an honest review and the results as numbers. {freeGiven(data.leads as Lead[])} of {s.freeAudits} {freeGiven(data.leads as Lead[]) === 1 ? 'has' : 'have'} been offered or signed. When they’re all gone, the card stops you before you send another one. Raise the number whenever you like.</p></div>
        <Box type="number" label="How many, in all" value={String(s.freeAudits)} save={(freeAudits) => act('settings', { freeAudits })} />
      </CardContent></Card>}
      <Card><CardContent className="pt-6"><h2 className="text-lg font-semibold">What happens, in order</h2><ol className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{WAY.map(([t, w], i) => <li key={t}><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span><p className="mt-3 font-medium">{t}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{w}</p></li>)}</ol>
        <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">A session, a workshop or a paid audit needs no agreement, so its invoice goes as soon as they say yes to the quotation. {side === 'dental' && 'A free audit has its own short agreement and no invoice. '}Turning this off stops new papers and new signatures. Papers that are signed can still be opened.</p></CardContent></Card>
    </div>
  );
}
