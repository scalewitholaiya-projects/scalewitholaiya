'use client';

import dynamic from 'next/dynamic';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { STEPS, asked, briefText, filled, missing, offerGaps, words } from '@/content/brand-brief';
import type { Brand } from '@/lib/leads/types';
import { CopyButton, day, type Card as LeadData } from './shared';

/** The ideas it draws on are a big file, so it loads only when a card with a brand is open. */
const OfferDraft = dynamic(() => import('./OfferDraft').then((m) => m.OfferDraft), { loading: () => <p className="text-sm text-muted-foreground">Writing the draft offer…</p> });

const nameOf = (b: Brand) => String(b.answers.brand ?? 'No name yet');
const Badge = ({ brand }: { brand: Brand }) => <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 font-sans text-xs font-semibold ${brand.doneAt ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200' : 'bg-muted text-muted-foreground'}`}>{brand.doneAt ? 'Finished' : 'Not finished'}</span>;
/** Only a normal web address becomes a link. Anyone can type anything into a form. */
const web = (v: string) => { try { const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`); return u.hostname.includes('.') && /^https?:$/.test(u.protocol) ? u.href : undefined; } catch { return undefined; } };

/** Every brand someone registered on /build-my-brand, newest first. */
export function BrandList({ leads, onOpen }: { leads: LeadData[]; onOpen: (id: string) => void }) {
  const rows = leads.flatMap((lead) => (lead.brands ?? []).map((brand) => ({ lead, brand }))).sort((a, b) => (b.brand.doneAt ?? b.brand.at).localeCompare(a.brand.doneAt ?? a.brand.at));
  return (
    <Card><CardContent className="p-0">
      {!rows.length ? <p className="px-6 py-16 text-center text-muted-foreground">No brands yet. They appear here when someone registers on scalewitholaiya.com/build-my-brand.</p> : (
        <ul className="divide-y">{rows.map(({ lead, brand }) => { const blank = missing(brand.answers).length, gaps = offerGaps(brand.answers).length; return (
          <li key={brand.id}><button onClick={() => onOpen(lead.id)} className="grid w-full gap-x-4 gap-y-1 px-4 py-3.5 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr] md:items-center">
            <span className="min-w-0"><span className="flex items-center gap-2 font-medium"><span className="truncate">{nameOf(brand)}</span><Badge brand={brand} /></span><span className="block truncate text-sm text-muted-foreground">{String(brand.answers.does ?? '')}</span></span>
            <span className="text-sm">{lead.name}<span className="block text-muted-foreground">{brand.doneAt ? `Sent ${day(brand.doneAt)}` : `Registered ${day(brand.at)}`}</span></span>
            <span className="text-sm text-muted-foreground">{brand.doneAt ? (blank ? `${blank} ${blank === 1 ? 'detail' : 'details'} missing for print` : 'Nothing missing for print') : 'Still answering'}<span className="block">{gaps ? `Draft offer inside, ${gaps} ${gaps === 1 ? 'answer' : 'answers'} empty` : 'Draft offer inside, every answer given'}</span></span>
          </button></li>
        ); })}</ul>
      )}
    </CardContent></Card>
  );
}

/** One brand's answers, as they stand on the lead card. */
export function BrandAnswers({ brand, lead, open }: { brand: Brand; lead: LeadData; open?: boolean }) {
  const a = brand.answers;
  const blank = missing(a);
  return (
    <details open={open} className="rounded-lg border p-4">
      <summary className="cursor-pointer"><span className="inline-flex max-w-[90%] flex-wrap items-center gap-2 align-middle font-semibold">{nameOf(brand)}<Badge brand={brand} /></span></summary>
      <p className="mt-2 text-sm text-muted-foreground">Registered {day(brand.at)}{brand.doneAt && `, sent ${day(brand.doneAt)}`}. Last saved {day(brand.savedAt)}.</p>
      <div className="mt-4"><OfferDraft answers={a} name={lead.name} greet={lead.greet} /></div>
      <h4 className="mt-6 font-sans text-base font-semibold">Their brand answers</h4>
      <div className="mt-3"><CopyButton text={briefText(a, lead)} label="Copy the whole brief" /></div>
      {blank.length > 0 && <div className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"><p className="font-semibold">Missing before you print</p><p className="mt-1">{blank.map((q) => q.short).join(', ')}</p></div>}
      <div className="mt-4 space-y-5">{STEPS.map((s) => { const rows = s.questions.filter((q) => asked(q, a) && filled(a[q.id])); return rows.length > 0 && (
        <div key={s.id}><h4 className="mb-2 font-sans text-sm font-semibold text-primary">{s.name}</h4>
          <dl className="space-y-2.5 text-sm">{rows.map((q) => { const w = words(q, a); const link = q.id === 'folder' ? web(w) : undefined; return (
            <div key={q.id} className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4"><dt className="text-muted-foreground">{q.short}</dt><dd className="whitespace-pre-line break-words">{link ? <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 underline">{w}<ExternalLink className="h-3.5 w-3.5" /></a> : w}</dd></div>
          ); })}</dl></div>
      ); })}</div>
    </details>
  );
}
