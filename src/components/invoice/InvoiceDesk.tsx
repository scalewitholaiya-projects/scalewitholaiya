'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useDesk } from '@/components/leads/useDesk';
import type { Act, Card as LeadData } from '@/components/leads/shared';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { SIDE_NAMES, type Pathway } from '@/content/pathways';
import { dateText, money } from '@/lib/leads/deal';
import { lineUp, register, type Lined } from '@/lib/leads/invoice';
import { lagosDay } from '@/lib/leads/score';
import { pathOfSale } from '@/lib/leads/sides';
import type { Lead, Money } from '@/lib/leads/types';
import { InvoicePanel, StateChip, stateOf, type State } from './InvoicePanel';
import { InvoiceSettings } from './InvoiceSettings';

const TABS = { open: 'To be paid', next: 'Lined up', paid: 'Paid', all: 'Every number', settings: 'Settings' } as const;
interface Item { key: string; path?: Pathway; lead: Lead; no: string; what: string; amount: number; currency: Money; state: State; when: string }

/** Naira and dollars are never added together. */
const sums = (items: { amount: number; currency: Money }[]) => (['NGN', 'USD'] as Money[]).map((c) => [c, items.filter((i) => i.currency === c).reduce((n, i) => n + Math.round(i.amount * 100), 0) / 100] as const).filter(([, n]) => n > 0);
const Figure = ({ name, items, note }: { name: string; items: { amount: number; currency: Money }[]; note: string }) => (
  <div className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{name}</p>
    <div className="mt-2 min-h-[3.5rem] font-display text-3xl font-semibold leading-tight lining-nums">{sums(items).length ? sums(items).map(([c, n]) => <p key={c}>{money(n, c)}</p>) : <p className="text-muted-foreground">Nothing yet</p>}</div><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>
);

/** The invoices page: what is owed, what goes next, and every number ever used. "ask" talks to the website, or to the practice copy. */
export function InvoiceDesk({ ask, banner, first }: { ask: Act; banner?: string; /** Opens one client's invoices straight away, from a link. */ first?: { id?: string } }) {
  const { data, problem, load, act } = useDesk(ask, banner), [side, setSide] = useSide();
  const [tab, setTab] = useState<keyof typeof TABS>('open');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const card = first?.id && data?.leads.find((l) => l.id === first.id); if (card) { if (card.pathway) setSide(card.pathway); setOpen((o) => o ?? card.id); } }, [data === null, first?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;

  const { billing, settings } = data, leads = data.leads as Lead[], month = lagosDay(Date.now()).slice(0, 7);
  const every: Item[] = register(leads).map(({ lead, pay }) => { const state = stateOf(pay); return { key: pay.id, path: pathOfSale(lead, pay.sale), lead, no: pay.bill.no, what: pay.what, amount: pay.amount, currency: pay.currency, state, when: state === 'paid' || state === 'check' ? `Paid ${dateText(lagosDay(pay.paid!.at))}` : state === 'cancelled' ? (pay.bill.replacedBy ? `Replaced by ${pay.bill.replacedBy.no}` : 'Cancelled') : `Due ${dateText(pay.due!)}` }; });
  const coming: Item[] = leads.flatMap((lead) => lineUp(lead, billing).filter((l) => l.begun).map((l: Lined) => ({ key: `${lead.id}-${l.sale}-${l.part}`, path: pathOfSale(lead, l.sale), lead, no: 'Next', what: l.what, amount: l.amount, currency: l.currency, state: (l.hold ? 'held' : 'next') as State, when: l.hold ? 'Waits for you' : l.ready ? 'Ready to go' : `Goes ${l.when}` })));
  const mine = (i: Item) => i.path === side, rows = every.filter(mine), next = coming.filter(mine), loose = new Set([...every, ...coming].filter((i) => !i.path).map((i) => i.lead.id)).size;
  const waits = (p: Pathway) => every.filter((i) => i.path === p && ['late', 'check'].includes(i.state)).length + coming.filter((i) => i.path === p && i.state === 'held').length;
  const owed = rows.filter((r) => ['open', 'late', 'paused', 'check'].includes(r.state));
  const paid = rows.filter((r) => r.state === 'paid');
  const thisMonth = register(leads).filter(({ lead, pay }) => pathOfSale(lead, pay.sale) === side && stateOf(pay) === 'paid' && lagosDay(pay.paid!.at).startsWith(month)).map(({ pay }) => ({ amount: pay.paid!.amount, currency: pay.currency }));
  const list = { open: owed.sort((a, b) => Number(b.state === 'late' || b.state === 'check') - Number(a.state === 'late' || a.state === 'check')), next, paid, all: rows, settings: [] }[tab];
  const blocked = !billing.on ? 'Invoices are switched off. Turn them on in Settings here when you’re ready.' : settings.sending !== 'on' && !banner ? 'Sending isn’t on, so no invoice can go. Turn it on under Leads, Settings.' : undefined;
  const card = data.leads.find((l) => l.id === open) as LeadData | undefined;
  const late = rows.filter((r) => r.state === 'late').length;

  return (
    <div>
      {banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>}
      <SideBar waits={{ dental: waits('dental'), general: waits('general') }} loose={loose} what="client" onChange={() => setOpen(null)} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-bold">Invoices</h1><p className="mt-1 text-muted-foreground">{late ? `${late} ${late === 1 ? 'invoice is' : 'invoices are'} late.` : owed.length ? `${owed.length} waiting for payment, and none is late.` : `Nobody on this side owes you anything right now.`}</p></div>
        <button onClick={() => setTab('settings')} className="rounded-full border px-3 py-1 text-sm hover:bg-muted">Invoices: <span className="font-semibold">{billing.on ? 'on' : 'off'}</span></button>
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-3"><Figure name="Waiting to be paid" items={owed.filter((r) => r.state !== 'check')} note={late ? `${owed.length} open, ${late} late` : `${owed.length} open`} /><Figure name="Received this month" items={thisMonth} note={`${thisMonth.length} ${thisMonth.length === 1 ? 'payment' : 'payments'} recorded`} /><Figure name="Lined up next" items={next} note="Each one goes by itself when its moment comes" /></div>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</Button>)}</div>

      {tab === 'all' && <p className="mb-4 max-w-3xl text-sm text-muted-foreground">These are the numbers for {SIDE_NAMES[side].toLowerCase()}. Invoice numbers run in one line across both sides, so a number that’s missing here is on the other side.</p>}
      {tab === 'settings' && <p className="mb-4 text-sm text-muted-foreground">These settings are the same for both sides, because the money goes to one bank account.</p>}
      {tab === 'settings' ? <InvoiceSettings key={`${billing.address}${billing.days}`} data={data} act={act} /> : <Card><CardContent className="p-0">
        {!list.length ? <p className="px-6 py-16 text-center text-muted-foreground">{{ open: 'Nothing is waiting to be paid.', next: 'Nothing is lined up. An invoice lines up here once a client says yes.', paid: 'No payments recorded yet.', all: 'No invoice has gone yet.' }[tab]}</p>
          : <ul className="divide-y">{list.map((r) => <li key={r.key}><button onClick={() => setOpen(r.lead.id)} className="group grid w-full gap-x-4 gap-y-1.5 px-4 py-4 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[8.5rem_1.6fr_1.3fr_9.5rem_1.25rem] md:items-center">
            <span className="text-sm font-medium tabular-nums text-muted-foreground">{r.no}</span>
            <span className="min-w-0"><span className="block truncate font-medium">{r.lead.business.name || r.lead.name}</span><span className="block truncate text-sm text-muted-foreground">{r.what}</span></span>
            <span className="flex flex-wrap items-center gap-2 text-sm md:block"><StateChip state={r.state} /><span className="mt-1 block text-muted-foreground">{r.when}</span></span>
            <span className="text-lg font-semibold tabular-nums md:text-right">{money(r.amount, r.currency)}</span>
            <ArrowRight className="hidden h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 md:block" aria-hidden />
          </button></li>)}</ul>}
      </CardContent></Card>}

      {card && <Sheet open onOpenChange={(o) => { if (!o) setOpen(null); }}><SheetContent className="w-full overflow-y-auto outline-none sm:max-w-2xl" onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
        <SheetHeader className="mb-6 pr-8 text-left"><SheetTitle className="text-2xl">{card.business.name || card.name}</SheetTitle><SheetDescription>Every invoice for this client, in the order they go</SheetDescription></SheetHeader>
        <InvoicePanel card={card} act={act} billing={billing} payOn={settings.pay && Boolean(data.ready.pay)} blocked={blocked} />
      </SheetContent></Sheet>}
    </div>
  );
}
