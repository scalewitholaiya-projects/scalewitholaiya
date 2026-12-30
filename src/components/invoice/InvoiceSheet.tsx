import type { ReactNode } from 'react';
import { BrandLogo, BrandMark } from '@/components/brand/BrandMark';
import { dateText, money } from '@/lib/leads/deal';
import { COMPANY, type InvoiceDoc, type InvoiceView } from '@/lib/leads/invoice';
import type { Bank, Money } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { CopyValue, SaveButton } from './CopyValue';
import { CarePanel } from './CarePanel';

/** On paper, dollars always show their cents. */
const exact = (n: number, c: Money) => (c === 'USD' ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : money(n, c));
// Paper stays paper: these are the brand's own colours, whatever theme the visitor uses.
export const label = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5B6B7C]';
const Meta = ({ name, children, className }: { name: string; children: ReactNode; className?: string }) => <div className={className}><p className={label}>{name}</p><div className="mt-1.5 text-[15px] leading-relaxed">{children}</div></div>;

/** One sheet of paper with the brand's band on top. On a phone it fills the screen, and on paper it fills an A4 page. */
export function Paper({ title, no, mark, children }: { title: string; no: string; mark?: { text: string; tone: 'good' | 'wait' | 'off' }; children: ReactNode }) {
  return (
    <article className="invoice-paper relative mx-auto flex w-full max-w-[820px] flex-col overflow-hidden bg-white font-sans text-[#0F1B2D] shadow-[0_30px_80px_-40px_rgba(15,27,45,0.55)] sm:rounded-2xl">
      <header className="relative overflow-hidden border-b-[3px] border-[#C9A227] bg-[#0F1B2D] px-6 py-8 text-[#FAF8F3] sm:px-12 sm:py-10 print:py-8">
        <BrandMark className="pointer-events-none absolute -bottom-16 -right-8 h-64 w-auto text-[#FAF8F3] opacity-[0.05]" arrowClassName="fill-current" title="" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <BrandLogo className="h-11 w-auto text-[#FAF8F3] sm:h-[52px]" arrowClassName="fill-[#C9A227]" title="Scale with Olaiya" />
          <div className="text-left sm:text-right">
            <h1 className="font-display text-[40px] font-semibold leading-none text-[#FAF8F3] sm:text-5xl">{title}</h1>
            <p className="mt-2 text-sm font-medium tabular-nums tracking-wide text-[#E3C766]">{no}</p>
          </div>
        </div>
      </header>
      {mark && <p className={cn('px-6 py-3 text-sm font-medium sm:px-12', mark.tone === 'good' ? 'bg-[#E3F2EC] text-[#0A5C4C]' : mark.tone === 'wait' ? 'bg-[#FBF3D9] text-[#6B5207]' : 'bg-[#F8E6E3] text-[#8A2A1C]')}>{mark.text}</p>}
      <div className="flex flex-1 flex-col px-6 py-8 sm:px-12 sm:py-10 print:py-8">{children}</div>
      <footer className="border-t border-[#E4DFD2] bg-[#FAF8F3] px-6 py-5 text-[12px] leading-relaxed text-[#5B6B7C] sm:px-12">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <p><span className="font-medium text-[#0F1B2D]">{COMPANY.name}</span>, {COMPANY.rc}<br />{COMPANY.site} · WhatsApp {COMPANY.phone} · {COMPANY.email}</p>
          <p className="font-display text-base font-medium italic text-[#0E7C66]">Practical AI. Principled growth.</p>
        </div>
      </footer>
    </article>
  );
}

const Parties = ({ doc, children }: { doc: InvoiceDoc; children: ReactNode }) => (
  <div className="grid gap-x-10 gap-y-6 sm:grid-cols-[1.25fr_1fr_1fr]">
    <Meta name="For"><p className="font-semibold">{doc.to.business || doc.to.name}</p>{doc.to.business && <p>{doc.to.name}</p>}{doc.to.address && <p className="text-[#4C5A6A]">{doc.to.address}</p>}<p className="break-words text-[#4C5A6A]">{doc.to.email}</p></Meta>
    <Meta name="From"><p className="font-semibold">{COMPANY.name}</p><p className="text-[#4C5A6A]">{doc.address}</p></Meta>
    <div className="space-y-4">{children}</div>
  </div>
);

function Lines({ doc }: { doc: InvoiceDoc }) {
  const m = (n: number) => exact(n, doc.currency);
  const many = doc.lines.some((l) => l.many !== 1);
  const th = `${label} pb-2.5 font-semibold`;
  const sum = (name: string, value: string, big?: boolean) => <div className={cn('flex items-baseline justify-between gap-6 py-2', big && 'mt-1 border-t border-[#0F1B2D] pt-3')}><dt className={big ? 'font-semibold' : 'text-[#4C5A6A]'}>{name}</dt><dd className={cn('tabular-nums', big ? 'text-lg font-semibold' : 'font-medium')}>{value}</dd></div>;
  return (
    <div className="mt-9 print:mt-7">
      <table className="w-full border-collapse text-[15px]">
        <thead><tr className="border-b border-[#0F1B2D] text-left"><th className={th}>What it’s for</th>{many && <><th className={cn(th, 'hidden px-4 text-right sm:table-cell print:table-cell')}>Price of one</th><th className={cn(th, 'px-3 text-right')}>How many</th></>}<th className={cn(th, 'text-right')}>Amount</th></tr></thead>
        <tbody>{doc.lines.map((l, i) => <tr key={i} className="border-b border-[#E4DFD2] align-top"><td className="py-3.5 pr-4 leading-relaxed">{l.what}</td>{many && <><td className="hidden px-4 py-3.5 text-right tabular-nums sm:table-cell print:table-cell">{m(l.each)}</td><td className="px-3 py-3.5 text-right tabular-nums">{l.many}</td></>}<td className="whitespace-nowrap py-3.5 text-right font-medium tabular-nums">{m((Math.round(l.each * 100) * l.many) / 100)}</td></tr>)}</tbody>
      </table>
      <dl className="ml-auto mt-2 w-full max-w-xs text-[15px]">{doc.less && <>{sum('Subtotal', m(doc.subtotal))}{sum(doc.less.what, `−${m(doc.less.amount)}`)}</>}{sum('Total', m(doc.total), true)}</dl>
    </div>
  );
}

function HowToPay({ doc, bank }: { doc: InvoiceDoc; bank?: Bank }) {
  const rows: [string, string | undefined, boolean?][] = bank ? [['Bank', bank.bank], ['Account name', bank.name], ['Account number', bank.number, true], ['Account type', bank.kind], ['Routing number', bank.routing, true], ['Routing number for wires', bank.wire, true], ['SWIFT code', bank.swift, true], ['Bank address', bank.address], ['Payment reference', doc.no, true]] : [];
  return (
    <section className="mt-9 print:mt-7 break-inside-avoid rounded-2xl border border-[#E4DFD2] bg-[#FAF8F3] p-5 sm:p-7 print:p-5">
      <h2 className="font-display text-2xl font-semibold text-[#0F1B2D]">How to pay</h2>
      {bank ? <>
        <p className="mt-1 text-sm text-[#4C5A6A]">By bank transfer, in {doc.currency === 'NGN' ? 'naira' : 'United States dollars'}.</p>
        <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">{rows.filter(([, v]) => v).map(([name, value, copy]) => <div key={name} className="flex min-h-14 print:min-h-0 flex-col justify-center border-t border-[#E4DFD2] py-2.5"><dt className="text-xs text-[#5B6B7C]">{name}</dt><dd className={cn('font-medium', copy ? 'text-lg tabular-nums' : 'text-[15px]')}>{value}{copy && <CopyValue text={value!} what={name.toLowerCase()} />}</dd></div>)}</dl>
      </> : <p className="mt-2 text-sm">Please message Ismail on WhatsApp, {COMPANY.phone}, for how to pay.</p>}
      <p className="mt-5 border-t border-[#E4DFD2] pt-4 text-[13px] leading-relaxed text-[#4C5A6A]"><span className="font-semibold text-[#0F1B2D]">We never change our bank details by email or message.</span> If someone tells you they’ve changed, call or WhatsApp {COMPANY.phone} before you pay. We’ll never ask for your card number.</p>
    </section>
  );
}

export function InvoiceSheet({ view }: { view: Extract<InvoiceView, { doc: InvoiceDoc }> }) {
  const { doc, state } = view;
  const next = view.care ? view.care.next : doc.next && { from: doc.next.from, price: money(doc.next.amount, doc.currency) };
  const mark = view.draft ? { text: 'A preview. It gets its number when it goes.', tone: 'wait' as const }
    : state === 'paid' ? { text: `Paid on ${dateText(doc.paid!.on)}. Thank you.`, tone: 'good' as const }
      : state === 'paused' ? { text: 'This invoice is on hold. Please don’t pay it yet. Ismail will write to you.', tone: 'wait' as const }
        : state === 'cancelled' ? { text: doc.replacedBy ? `This invoice was replaced by ${doc.replacedBy.no}. Please don’t pay this one.` : 'This invoice is cancelled. Please don’t pay it.', tone: 'off' as const } : undefined;
  return (
    <Paper title="Invoice" no={doc.no} mark={mark}>
      <Parties doc={doc}><Meta name="Date">{dateText(doc.date)}</Meta><Meta name="Pay by"><span className="font-semibold">{dateText(doc.due)}</span></Meta></Parties>
      <div className="mt-9 print:mt-7 border-l-[3px] border-[#C9A227] pl-5">
        <p className={label}>{state === 'paid' ? 'Paid' : 'To pay'}</p>
        <p className={cn('mt-2 font-display text-5xl font-semibold leading-none lining-nums text-[#0E7C66] sm:text-6xl', state === 'cancelled' && 'text-[#8A97A8] line-through')}>{exact(doc.total, doc.currency)}</p>
        {doc.why && <p className="mt-3 text-[15px] text-[#4C5A6A]">Due {doc.why}.</p>}
      </div>
      <Lines doc={doc} />
      <p className="mt-4 text-[13px] text-[#5B6B7C]">{doc.currency === 'NGN' ? 'This invoice is in naira. The amount is fixed, and it doesn’t change with the exchange rate.' : 'This invoice is in United States dollars.'}{doc.replaces ? ` It replaces ${doc.replaces}.` : ''}</p>
      {next && state !== 'cancelled' && <p className="mt-2 text-[13px] text-[#5B6B7C]">Monthly Care carries on month by month until you stop. The month after this one begins on {dateText(next.from)}, at {next.price}. You can stop on any day before it begins, with no fee.</p>}
      {state === 'open' && <HowToPay doc={doc} bank={view.bank} />}
    </Paper>
  );
}

export function ReceiptSheet({ doc }: { doc: InvoiceDoc }) {
  const paid = doc.paid!, r = doc.receipt!;
  const row = (name: string, value: ReactNode) => <div className="flex items-baseline justify-between gap-8 border-b border-[#E4DFD2] py-3.5 text-[15px]"><dt className="shrink-0 text-[#4C5A6A]">{name}</dt><dd className="text-right font-medium">{value}</dd></div>;
  return (
    <Paper title="Receipt" no={r.no} mark={{ text: 'Paid. Thank you for your trust.', tone: 'good' }}>
      <Parties doc={doc}><Meta name="Date">{dateText(r.date)}</Meta><Meta name="Invoice">{doc.no}</Meta></Parties>
      <div className="mt-9 print:mt-7 border-l-[3px] border-[#C9A227] pl-5">
        <p className={label}>Received</p>
        <p className="mt-2 font-display text-5xl font-semibold leading-none lining-nums text-[#0E7C66] sm:text-6xl">{exact(paid.amount, doc.currency)}</p>
        <p className="mt-3 text-[15px] text-[#4C5A6A]">On {dateText(paid.on)}.</p>
      </div>
      <dl className="mt-9 print:mt-7 border-t border-[#0F1B2D]">
        {doc.lines.map((l, i) => <div key={i}>{row(i ? 'And for' : 'For', <>{l.what}{l.many > 1 ? `, ${l.many} times` : ''}</>)}</div>)}
        {row('Total on the invoice', <span className="tabular-nums">{exact(doc.total, doc.currency)}</span>)}
        {row('How it was paid', paid.how)}
        {row('Payment reference', <span className="break-all">{paid.ref}</span>)}
        {r.left !== undefined && row('Still to pay', r.left ? <><span className="tabular-nums">{exact(r.left, doc.currency)}</span>{r.next && <span className="block text-sm font-normal text-[#4C5A6A]">{r.next}</span>}</> : 'Nothing. It’s paid in full')}
      </dl>
      <p className="mt-6 text-[13px] leading-relaxed text-[#5B6B7C]">Keep this receipt for your records. If you’re ever due a refund, it goes back in the currency you paid.</p>
    </Paper>
  );
}

export const PLAIN: Record<'gone' | 'error', [string, string]> = {
  gone: ['This link isn’t open', 'It may have been copied without its last letters. Message Ismail and he’ll send you the right one.'],
  error: ['This page didn’t load', 'Please open your link once more in a few minutes, or message Ismail.'],
};
export const quiet = 'inline-flex h-11 items-center rounded-full border border-[#0F1B2D]/25 px-6 text-sm font-semibold text-[#0F1B2D] transition-colors hover:bg-[#0F1B2D]/5';

/** The whole page at a client's private link. "here" is that link, so the invoice and its receipt can point to each other. */
export function InvoicePage({ view, here, receipt, replaced }: { view: InvoiceView; here: string; receipt?: boolean; replaced?: string }) {
  return (
    <main className="invoice-page min-h-screen bg-[#EFE9DB] pb-12 sm:px-6 sm:pt-10">
      <style>{`@page{size:A4;margin:0}@media print{html,body{background:#fff!important}body>*:not(.invoice-page){display:none!important}.invoice-page{background:#fff!important;padding:0!important;min-height:0!important}.invoice-paper{zoom:.78;max-width:none!important;min-height:calc(296mm / .78);box-shadow:none!important;border-radius:0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}`}</style>
      {'doc' in view ? <>
        {receipt && view.doc.receipt && view.doc.paid ? <ReceiptSheet doc={view.doc} /> : <InvoiceSheet view={view} />}
        <nav aria-label="Invoice" className="mx-auto mt-7 flex max-w-[820px] flex-wrap items-center gap-3 px-6 sm:px-0 print:hidden">
          {(view.state === 'open' || view.state === 'paid') && <SaveButton />}
          {view.doc.receipt && !receipt && <a className={quiet} href={`${here}/receipt`}>See the receipt</a>}
          {receipt && <a className={quiet} href={here}>See the invoice</a>}
          {replaced && <a className={quiet} href={replaced}>Open the new invoice</a>}
          <a className={quiet} href={COMPANY.whatsapp}>Ask Ismail on WhatsApp</a>
        </nav>
        {view.care && <CarePanel care={view.care} here={here} practice={here.startsWith('/practice')} />}
      </> : <div className="mx-auto max-w-xl px-6 py-20 text-[#0F1B2D]">
        <BrandLogo className="mb-12 h-12 w-auto text-[#0F1B2D]" arrowClassName="fill-[#0E7C66]" title="Scale with Olaiya" />
        <h1 className="font-display text-4xl font-semibold">{PLAIN[view.state][0]}</h1><p className="mb-8 mt-4 text-[#4C5A6A]">{PLAIN[view.state][1]}</p><a className={quiet} href={COMPANY.whatsapp}>Message Ismail on WhatsApp</a>
      </div>}
    </main>
  );
}
