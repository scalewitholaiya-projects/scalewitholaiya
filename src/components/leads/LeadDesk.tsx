'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { CAME_FROM } from '@/content/business';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { PATHWAYS, SIDE_NAMES, otherSide, type Pathway } from '@/content/pathways';
import { unsorted } from '@/lib/leads/pathway';
import { todayOf } from '@/lib/leads/today';
import { lagosDay, score, service } from '@/lib/leads/score';
import { monthOf } from '@/lib/leads/deal';
import { GROUPS, RESTING, SALES, STAGES, type Lead, type Stage } from '@/lib/leads/types';
import { labelOf, QUESTIONS } from '../../../tools/free-tools/src/questions/data.v1';
import { BrandList } from './BrandBriefs';
import { LeadCard } from './LeadCard';
import { LeadEmails, LeadSettings } from './LeadSettings';
import { GroupTag, Pick, day, type Act, type Card as LeadData } from './shared';
import { useDesk } from './useDesk';

const TABS = { today: 'Today', all: 'All leads', brands: 'Brands', numbers: 'Numbers', emails: 'Emails', settings: 'Settings' } as const;
const options = (id: string): [string, string][] => QUESTIONS.find((q) => q.id === id)!.options.map((o) => [o.value, o.label]);

function AddLead({ act, side }: { act: Act; side: Pathway }) {
  const [open, setOpen] = useState(false);
  const empty = { name: '', phone: '', email: '', source: CAME_FROM[side][0], contact: '' };
  const [who, setWho] = useState(empty);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [next, setNext] = useState({ what: '', due: '' });
  const text = (key: 'name' | 'phone' | 'email', label: string, type = 'text') => <label className="block text-sm font-medium">{label}<Input type={type} className="mt-1 font-normal" value={who[key]} onChange={(e) => setWho({ ...who, [key]: e.target.value })} /></label>;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />{side === 'dental' ? 'Add a dental lead' : 'Add a lead'}</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{side === 'dental' ? 'Add a dental lead' : 'Add a lead from another business'}</DialogTitle><DialogDescription>They start {side === 'dental' ? 'on the dental side' : 'with every other business'}, because that’s the side you’re on. Fill in only what they told you.</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await act('add', { ...who, pathway: side, answers, next })) { setWho(empty); setAnswers({}); setNext({ what: '', due: '' }); setOpen(false); } }}>
          {text('name', 'Name')}<div className="grid gap-3 sm:grid-cols-2">{text('phone', 'WhatsApp number', 'tel')}{text('email', 'Email, if you have it', 'email')}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Pick label="Came from" value={who.source} onChange={(source) => setWho({ ...who, source })} options={CAME_FROM[side].map((s) => [s, s])} />
            <Pick label="Do they want to talk?" value={who.contact} onChange={(contact) => setWho({ ...who, contact })} options={[['', 'They didn’t say'], ['talk', 'Yes, they asked to talk'], ['email', 'Messages are fine for now']]} />
          </div>
          <label className="block text-sm font-medium">{side === 'dental' ? 'What the practice sells' : 'What the business does'}<Input className="mt-1 font-normal" value={answers.what ?? ''} onChange={(e) => setAnswers({ ...answers, what: e.target.value })} /></label>
          <div className="grid gap-3 sm:grid-cols-2">{QUESTIONS.filter((q) => q.options.length).map((q) => <Pick key={q.id} label={{ team: 'Team', problem: 'Wants help with', often: 'How often it hurts', timing: 'When', decides: 'Who decides', help: 'Help wanted', what: '' }[q.id]} value={answers[q.id] ?? ''} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} options={[['', 'Not answered'], ...options(q.id)]} />)}</div>
          <fieldset className="rounded-lg bg-muted/60 p-4"><legend className="sr-only">Your next step</legend>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]"><label className="text-sm font-medium">What you’ll do next<Input className="mt-1 bg-background font-normal" value={next.what} onChange={(e) => setNext({ ...next, what: e.target.value })} placeholder="Call them" /></label><label className="text-sm font-medium">By<Input type="date" className="mt-1 bg-background font-normal" value={next.due} onChange={(e) => setNext({ ...next, due: e.target.value })} /></label></div>
            <p className="mt-2 text-sm text-muted-foreground">It shows under Today on that day, and in your morning email. Leave both empty to choose it later.</p>
          </fieldset>
          <Button type="submit" disabled={!who.name || (!who.phone && !who.email) || Boolean(next.what) !== Boolean(next.due)}>Add this lead</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Quoted, and kept from running as a formula when opened in Excel or Sheets. */
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

function AllLeads({ leads, everyone, side, toSide, act, sales, onOpen }: { leads: LeadData[]; everyone: LeadData[]; side: Pathway; toSide: (s: Pathway) => void; act: Act; sales: boolean; onOpen: (id: string) => void }) {
  const [search, setSearch] = useState('');
  const [f, setF] = useState({ group: '', stage: '', problem: '', team: '', source: '', sector: '' });
  const set = (key: keyof typeof f) => (v: string) => setF({ ...f, [key]: v });
  const values = (get: (l: LeadData) => string | undefined): [string, string][] => [...new Set(leads.map(get).filter((v): v is string => Boolean(v)))].sort().map((v) => [v, v]);
  const finds = (lead: LeadData) => [lead.name, lead.email, lead.phone, lead.business.name, lead.answers.what].some((v) => v?.toLowerCase().includes(search.trim().toLowerCase()));
  const across = search.trim() ? everyone.filter((l) => l.pathway === otherSide(side) && finds(l)).length : 0;
  const rows = useMemo(() => leads.map((lead) => ({ lead, ...score(lead as Lead) })).filter(({ lead, group }) =>
    (!search || [lead.name, lead.email, lead.phone, lead.business.name, lead.answers.what].some((v) => v?.toLowerCase().includes(search.trim().toLowerCase())))
    && (!f.group || group === f.group) && (f.stage ? lead.stage === f.stage : lead.stage !== 'stop' || Boolean(search)) && (!f.problem || lead.answers.problem === f.problem)
    && (!f.team || lead.answers.team === f.team) && (!f.source || lead.source.first === f.source) && (!f.sector || lead.business.sector === f.sector))
    .sort((a, b) => ['hot', 'warm', 'unknown', 'learning'].indexOf(a.group) - ['hot', 'warm', 'unknown', 'learning'].indexOf(b.group) || b.points - a.points), [leads, search, f]);

  const exportCsv = () => {
    const head = ['Name', 'Email', 'WhatsApp', 'Business', 'Pathway', 'Sector', 'Group', 'Points', 'Stage', 'Wants help with', 'When', 'Next step', 'Due', 'First source', 'Tips by email', 'WhatsApp messages', 'Added'];
    const yes = (p?: { stoppedAt?: string }) => (p && !p.stoppedAt ? 'Yes' : 'No');
    const body = rows.map(({ lead: l, group, points }) => [l.name, l.email, l.phone ?? '', l.business.name ?? '', l.pathway ? PATHWAYS[l.pathway] : 'Not set', l.business.sector ?? '', GROUPS[group], String(points), STAGES[l.stage], labelOf('problem', l.answers.problem), labelOf('timing', l.answers.timing), l.next?.what ?? '', day(l.next?.due), l.source.first, yes(l.may.tips), yes(l.may.whatsapp), day(l.createdAt)]);
    const url = URL.createObjectURL(new Blob(['\ufeff' + [head, ...body].map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: side === 'dental' ? 'dental-leads.csv' : 'other-business-leads.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-56 flex-1 text-sm font-medium">Find someone<Input className="mt-1 font-normal" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email, number or business" /></label>
        <Button size="sm" variant="outline" onClick={exportCsv} disabled={!rows.length}><Download className="mr-2 h-4 w-4" />Export</Button><AddLead key={side} act={act} side={side} />
      </div>
      {across > 0 && <p className="text-sm">{across === 1 ? '1 match is' : `${across} matches are`} on the other side. <button type="button" className="font-semibold text-primary underline underline-offset-4" onClick={() => toSide(otherSide(side))}>Look under {SIDE_NAMES[otherSide(side)]}</button></p>}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <Pick label="Group" value={f.group} onChange={set('group')} options={[['', 'All'], ...Object.entries(GROUPS)]} />
        <Pick label="Stage" value={f.stage} onChange={set('stage')} options={[['', 'All but Do not contact'], ...Object.entries(STAGES).filter(([s]) => sales || !(SALES as string[]).includes(s) || leads.some((l) => l.stage === s))]} />
        <Pick label="Problem" value={f.problem} onChange={set('problem')} options={[['', 'All'], ...options('problem')]} />
        <Pick label="Team" value={f.team} onChange={set('team')} options={[['', 'All'], ...options('team')]} />
        <Pick label="Source" value={f.source} onChange={set('source')} options={[['', 'All'], ...values((l) => l.source.first)]} />
        <Pick label="Sector" value={f.sector} onChange={set('sector')} options={[['', 'All'], ...values((l) => l.business.sector)]} />
      </div>
      <Card><CardContent className="p-0">
        {!rows.length ? <p className="px-6 py-16 text-center text-muted-foreground">{leads.length ? 'Nobody matches that.' : side === 'dental' ? 'No dentists yet. They appear here from your adverts and your cold outreach, when they do the Lost Patient Check, answer your questions or book a call.' : 'Nobody yet. They appear here from your warm outreach and your content, when they do the Lost Customer Check, use a free tool or book a call.'}</p> : (
          <ul className="divide-y">{rows.map(({ lead, group, points }) => (
            <li key={lead.id}><button onClick={() => onOpen(lead.id)} className="grid w-full gap-x-4 gap-y-1 px-4 py-3.5 text-left hover:bg-muted/60 sm:px-6 md:grid-cols-[1.4fr_9rem_1fr_1.6fr] md:items-center">
              <span className="min-w-0"><span className="block truncate font-medium">{lead.name}</span><span className="block truncate text-sm text-muted-foreground">{lead.business.name || lead.answers.what || lead.email || lead.phone}</span></span>
              <span className="flex flex-wrap gap-1.5 md:flex-col md:items-start"><GroupTag group={group} points={points} /></span>
              <span className="text-sm"><span className="block">{STAGES[lead.stage]}</span><span className="block text-muted-foreground">{lead.brands?.length ? 'A brand' : labelOf('problem', lead.answers.problem) || 'Problem not known yet'}</span></span>
              <span className="text-sm">{lead.next && !lead.next.who.startsWith('Website') ? <><span className="block">{lead.next.what}</span><span className="block text-muted-foreground">by {day(lead.next.due)}</span></> : <span className="text-muted-foreground">{RESTING.includes(lead.stage) ? 'Nothing planned' : 'Nothing for you to do'}</span>}</span>
            </button></li>
          ))}</ul>
        )}
      </CardContent></Card>
    </div>
  );
}

/** One month of sales, so he can see why people buy and why they don't. */
function SalesNumbers({ leads }: { leads: LeadData[] }) {
  const thisMonth = lagosDay(Date.now()).slice(0, 7);
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(`${thisMonth}-15T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i); return d.toISOString().slice(0, 7); });
  const [month, setMonth] = useState(thisMonth);
  const m = monthOf(leads as Lead[], month);
  const name = (v: string) => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${v}-15T12:00:00Z`));
  const big: [string, number, string][] = [['Calls held', m.held, ''], ['Proposals sent', m.proposals, ''], ['Sales won', m.won, 'Signed and paid'], ['Sales lost', m.lost, '']];
  const list = (title: string, rows: [string, number][], none: string) => <div><h3 className="mb-2 font-semibold">{title}</h3>{rows.length ? <ul className="space-y-1.5 text-sm">{rows.map(([k, n]) => <li key={k} className="flex justify-between gap-4"><span>{k}</span><span className="font-medium">{n}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">{none}</p>}</div>;
  return (
    <Card className="lg:col-span-2"><CardContent className="pt-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Sales, month by month</h2><p className="text-sm text-muted-foreground">Don’t change your prices or your words on fewer than about 20 calls.</p></div><Pick label="Month" value={month} onChange={setMonth} options={months.map((v) => [v, name(v)])} /></div>
      <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">{big.map(([k, n, more]) => <div key={k} className="rounded-lg bg-muted/60 p-4"><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-3xl font-semibold tabular-nums">{n}</dd>{more && <dd className="text-xs text-muted-foreground">{more}</dd>}</div>)}</dl>
      <div className="grid gap-6 sm:grid-cols-2">{list('The doubts you heard most', m.doubts, 'None recorded this month.')}{list('Why sales were lost', m.reasons, 'None lost this month.')}</div>
    </CardContent></Card>
  );
}

function Numbers({ leads, sales }: { leads: LeadData[]; sales: boolean }) {
  const now = Date.now();
  const open = leads.filter((l) => !RESTING.includes(l.stage) && l.stage !== 'won');
  const shown = (Object.keys(STAGES) as Stage[]).filter((s) => sales || !SALES.includes(s) || leads.some((l) => l.stage === s));
  const days = (l: LeadData) => (now - Date.parse(l.stageAt)) / 86_400_000;
  const stay = (average: number) => { const n = Math.round(average); return `${n < 1 ? 'less than a day' : n === 1 ? '1 day' : `${n} days`} on average`; };
  const share = (part: number, whole: number) => (whole ? `${part} of ${whole}` : 'No one yet');
  const hot = leads.filter((l) => l.hotAt);
  const inTime = hot.filter((l) => (l.answeredHotAt && Date.parse(l.answeredHotAt) - Date.parse(l.hotAt!) < 86_400_000) || l.call).length;
  const reached = leads.filter((l) => l.hotAt || ['qualified', 'booked', 'held', 'ready', ...SALES.filter((s) => s !== 'notfit')].includes(l.stage));
  const measures: [string, string, string][] = [
    ['Hot leads answered within a day, or booked', share(inTime, hot.length), 'All'],
    ['Open leads with a next step and a date', share(open.filter((l) => l.next).length, open.length), 'All'],
    ['Leads who turn out qualified', share(reached.length, leads.length), '1 in 5'],
    ['Qualified leads who book a call', share(reached.filter((l) => l.call).length, reached.length), '2 in 5'],
  ];
  const sources = [...leads.reduce((m, l) => m.set(l.source.first, (m.get(l.source.first) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const most = Math.max(1, ...Object.keys(STAGES).map((s) => leads.filter((l) => l.stage === s).length));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {sales && <SalesNumbers leads={leads} />}
      <Card className="lg:row-span-2"><CardContent className="pt-6"><h2 className="mb-4 text-lg font-semibold">Where everyone stands</h2>
        <ul className="space-y-3">{shown.map((s) => { const here = leads.filter((l) => l.stage === s); return (
          <li key={s} className="text-sm"><div className="mb-1 flex justify-between gap-3"><span className="font-medium">{STAGES[s]}</span><span className="text-muted-foreground">{here.length}{here.length > 0 && ` (${stay(here.reduce((n, l) => n + days(l), 0) / here.length)})`}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${(100 * here.length) / most}%` }} /></div></li>
        ); })}</ul></CardContent></Card>
      <Card><CardContent className="pt-6"><h2 className="mb-1 text-lg font-semibold">Your weekly check</h2><p className="mb-4 text-sm text-muted-foreground">The aims are starting points from your Module 4 plan.</p>
        <ul className="divide-y text-sm">{measures.map(([name, now, aim]) => <li key={name} className="flex items-baseline justify-between gap-4 py-2.5"><span>{name}</span><span className="shrink-0 text-right"><span className="font-semibold">{now}</span><span className="block text-xs text-muted-foreground">Aim: {aim}</span></span></li>)}</ul></CardContent></Card>
      <Card><CardContent className="pt-6"><h2 className="mb-4 text-lg font-semibold">Where they came from</h2>{sources.length ? <ul className="space-y-2 text-sm">{sources.map(([s, n]) => <li key={s} className="flex justify-between gap-4"><span>{s}</span><span className="font-medium">{n}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No one yet.</p>}</CardContent></Card>
    </div>
  );
}

/** The whole lead desk. "ask" talks to the website, or explains that this is only practice. */
export function LeadDesk({ ask, banner, first }: { ask: Act; banner?: string; /** Opens one card straight away, from a link. */ first?: { id?: string } }) {
  const [side, setSide] = useSide();
  const { data, problem, load, act } = useDesk(ask, banner);
  const [tab, setTab] = useState<keyof typeof TABS>('today');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const card = first?.id && data?.leads.find((l) => l.id === first.id); if (card) { if (card.pathway) setSide(card.pathway); setOpen((o) => o ?? card.id); } }, [data === null, first?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;
  const leads = data.leads.filter((l) => l.pathway === side), all = todayOf(data.leads as Lead[]), of = (k: string) => all.find((s) => s.key === k)!.count;
  const today = all.find((s) => s.key === side)!.people, waiting = of(side), other = of(otherSide(side)), loose = of('none'), people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;
  const card = data.leads.find((l) => l.id === open);

  return (
    <div>
      {banner && <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{banner}</p>}
      <SideBar waits={{ dental: of('dental'), general: of('general') }} loose={unsorted(data.leads).length} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-bold">Leads</h1><p className="mt-1 text-muted-foreground">{waiting ? `${people(waiting)} to contact today ${side === 'dental' ? 'on the dental side' : 'on this side'}` : 'Nobody to contact today on this side'}{other || loose ? `, and ${people(waiting + other + loose)} in all.` : '.'}</p></div>
        <button onClick={() => setTab('settings')} className="rounded-full border px-3 py-1 text-sm hover:bg-muted">Sending: <span className="font-semibold">{{ off: 'off', test: 'test', on: 'on' }[data.settings.sending]}</span></button>
      </div>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</Button>)}</div>

      {tab === 'today' && (today.length ? <div className="grid items-start gap-6 lg:grid-cols-2">{today.map((s) => (
        <Card key={s.title}><CardContent className="pt-6"><h2 className="mb-3 text-lg font-semibold">{s.title}</h2><ul className="divide-y">{s.items.map((i) => { const l = data.leads.find((x) => x.id === i.id)!; return (
          <li key={i.id}><button onClick={() => setOpen(i.id)} className="-mx-2 block w-[calc(100%+1rem)] rounded-md px-2 py-3 text-left hover:bg-muted/60"><span className="flex items-center gap-2 font-medium">{l.name}<GroupTag {...score(l as Lead)} /></span><span className="mt-0.5 block text-sm">{i.text}</span>{!i.text.includes(service(l as Lead)) && <span className="block text-sm text-muted-foreground">{service(l as Lead) === 'Not known yet' ? 'Service not known yet' : `Service to discuss: ${service(l as Lead)}`}</span>}</button></li>
        ); })}</ul></CardContent></Card>
      ))}</div> : <Card><CardContent className="py-16 text-center text-muted-foreground">No hot leads, calls or late steps on this side today.</CardContent></Card>)}
      {tab === 'all' && <AllLeads key={side} leads={leads} everyone={data.leads} side={side} toSide={setSide} act={act} sales={data.settings.sales} onOpen={setOpen} />}
      {tab === 'brands' && <BrandList leads={leads} onOpen={setOpen} />}
      {tab === 'numbers' && <Numbers leads={leads} sales={data.settings.sales} />}
      {tab === 'emails' && <LeadEmails key={side} side={side} act={act} sending={data.settings.sending} />}
      {tab === 'settings' && <LeadSettings key={side} side={side} data={data} act={act} />}
      {card && <LeadCard key={card.id} card={card} others={data.leads.filter((l) => l.id !== card.id)} act={act} sales={data.settings.sales} payOn={data.settings.pay && Boolean(data.ready.pay)} papersOn={data.settings.papers} billing={data.billing} onClose={() => setOpen(null)} />}
    </div>
  );
}
