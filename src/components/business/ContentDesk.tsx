'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { CopyButton, Pick, type Act } from '@/components/leads/shared';
import { short } from '@/components/project/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PLACES, type Place } from '@/content/business';
import { GOES, KINDS, SHOWS, STAGES, TOOL_WORDS, type Kind, type Shows, type Stage } from '@/content/calendar';
import { PUBLIC, openTool } from '@/content/tool-state';
import { hoursText } from '@/lib/leads/business';
import { mayGoOut, peopleIn, toTakeDown, weekToShow, type Filmed, type Post, type PostWeek } from '@/lib/leads/content-plan';
import { add, mondayOf } from '@/lib/leads/days';
import { lagosDay } from '@/lib/leads/score';
import { cn } from '@/lib/utils';
import { linkFor } from './LinksDesk';
import { Empty, Panel, Title, Warn, WithBusiness } from './shared';
import type { Business } from './useBusiness';

const TABS = { week: 'One week', all: 'All the weeks', interviews: 'Interviews' } as const;
export type ContentTab = keyof typeof TABS;
export const isContentTab = (v: unknown): v is ContentTab => typeof v === 'string' && Object.hasOwn(TABS, v);
const nameOf = (w: PostWeek) => (w.tool ? TOOL_WORDS[openTool(w.tool)].name : w.about ?? 'No tool yet');
const left = (w: PostWeek) => w.posts.filter((p) => p.stage === 'todo' || p.stage === 'made').length;
/** Where a link can be pressed. On Instagram, TikTok and YouTube Shorts it can't, so those posts say "link in my profile". */
const LINKS: Record<Kind, Place> = { picture: 'whatsapp', short: 'whatsapp', street: 'whatsapp', lesson: 'youtube', trailer: 'youtube', newsletter: 'newsletter' };

/** What he posts each week, how far each piece is, and who said yes to being filmed. */
export function ContentDesk({ ask, banner, first = 'week' }: { ask: Act; banner?: string; first?: ContentTab }) {
  const [tab, setTab] = useState<ContentTab>(first);
  return <WithBusiness ask={ask} banner={banner}>{(b, act) => <Content_ b={b} act={act} tab={tab} setTab={setTab} />}</WithBusiness>;
}
/** The same page, with its records already loaded. */
export function Content_({ b, act, tab, setTab }: { b: Business; act: Act; tab: ContentTab; setTab: (t: ContentTab) => void }) {
  const { weeks } = b.records.content, [monday, setMonday] = useState(() => weekToShow(b.records.content)), at = Math.max(0, weeks.findIndex((w) => w.monday === monday)), week = weeks[at];
  return (
    <div>
      <Title name="Content">One free tool each week, and every post leads to it.</Title>
      <div role="group" aria-label="Choose a view" className="mb-6 flex flex-wrap gap-2">{(Object.keys(TABS) as ContentTab[]).map((t) => <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</Button>)}</div>
      {tab === 'interviews' ? <Interviews list={b.records.content.filmed} act={act} />
        : tab === 'all' ? <All weeks={weeks} open={(m) => { setMonday(m); setTab('week'); }} />
          : week ? <OneWeek key={week.monday} b={b} act={act} week={week} back={weeks[at - 1] && (() => setMonday(weeks[at - 1].monday))} next={weeks[at + 1] && (() => setMonday(weeks[at + 1].monday))} toInterviews={() => setTab('interviews')} /> : <Panel><Empty>There are no weeks yet.</Empty></Panel>}
    </div>
  );
}

// ---------- one week ----------

function OneWeek({ b, act, week: w, back, next, toInterviews }: { b: Business; act: Act; week: PostWeek; back?: () => void; next?: () => void; toInterviews: () => void }) {
  const [open, setOpen] = useState<string>(), [adding, setAdding] = useState(false), today = lagosDay(Date.now()), now = mondayOf(today) === w.monday;
  const people = w.tool && w.monday <= today ? peopleIn(b.leads, openTool(w.tool), w.monday) : undefined;
  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#0F1B2D] p-6 text-[#FAF8F3] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#B9C4D0]">{now ? 'This week, from ' : 'The week from '}{short(w.monday)}</p>
          <div className="flex gap-2">{([['The week before', back, ArrowLeft], ['The week after', next, ArrowRight]] as const).map(([label, go, Icon]) => <button key={label} type="button" aria-label={label} disabled={!go} onClick={go} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 hover:bg-white/10 disabled:opacity-30"><Icon className="h-4 w-4" aria-hidden /></button>)}</div>
        </div>
        <h2 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">{nameOf(w)}</h2>
        <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-4 text-sm">
          {w.film && <div><dt className="text-[#B9C4D0]">To film</dt><dd className="mt-0.5 max-w-md">{w.film}</dd></div>}
          {w.min !== undefined && <div><dt className="text-[#B9C4D0]">Your time</dt><dd className="mt-0.5">{hoursText(w.min)}</dd></div>}
          {people && <div><dt className="text-[#B9C4D0]">People who used the tool</dt><dd className="mt-0.5">{people.started ? `${people.started} opened it, and ${people.finished} finished` : 'Nobody yet'}</dd></div>}
        </dl>
        {!TOOL_WEEKS(w) && <label className="mt-6 block max-w-xs text-sm text-[#B9C4D0]">Which free tool will it lead to?<select className="mt-1 h-10 w-full rounded-md border border-white/25 bg-[#0F1B2D] px-3 text-[#FAF8F3]" value={w.tool ?? ''} onChange={(e) => void act('weekTool', { week: w.monday, tool: e.target.value })}><option value="">Choose later</option>{PUBLIC.map((t) => <option key={t} value={t}>{TOOL_WORDS[t].name}</option>)}</select></label>}
      </section>

      <Panel title="Posts" note="Change a stage as you go. Open a post for its words and its link." action={<Button size="sm" variant="outline" onClick={() => setAdding(!adding)} aria-expanded={adding}><Plus className="mr-1.5 h-4 w-4" aria-hidden />Add a post</Button>}>
        {adding && <AddPost on={now ? today : w.monday} save={async (body) => { if (await act('postAdd', body)) setAdding(false); }} />}
        {w.posts.length ? <ul className="divide-y border-t">{w.posts.map((p) => <OnePost key={p.id} post={p} week={w} act={act} filmed={b.records.content.filmed} today={today} open={open === p.id} toggle={() => setOpen(open === p.id ? undefined : p.id)} toInterviews={toInterviews} />)}</ul> : <Empty>There are no posts in this week.</Empty>}
        {w.gone && <Button size="sm" variant="ghost" className="mt-3" onClick={() => void act('postBack', { week: w.monday })}>Bring back the posts from the plan</Button>}
      </Panel>

      {w.tool && <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="What to say on camera" note="About 45 seconds. Say it in your own words, as if to one owner." action={<CopyButton text={TOOL_WORDS[w.tool].script} />}><p className="whitespace-pre-line border-t pt-4 leading-relaxed">{TOOL_WORDS[w.tool].script}</p></Panel>
        <Panel title="Links for this week" note="Your profile links stay the same. They open your free tools page, where this week’s tool comes first.">
          <ul className="divide-y border-t">{(['whatsapp', 'youtube', 'newsletter'] as Place[]).map((p) => <li key={p} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"><span className="min-w-0"><span className="block font-medium">{p === 'whatsapp' ? 'WhatsApp status and messages' : p === 'youtube' ? 'Under a YouTube lesson' : PLACES[p]}</span><span className="block break-all text-sm text-muted-foreground">{linkFor(p, openTool(w.tool!)).replace('https://www.', '')}</span></span><CopyButton text={linkFor(p, openTool(w.tool!))} /></li>)}</ul>
        </Panel>
      </div>}
    </div>
  );
}
/** The plan gave this week its tool, so there is nothing to choose. */
const TOOL_WEEKS = (w: PostWeek) => (Boolean(w.tool) && !w.chosen) || w.film === undefined;

const COLOUR: Record<Stage, string> = { todo: 'bg-muted-foreground/40', made: 'bg-[#C9A227]', posted: 'bg-[#0E7C66]', skipped: 'bg-muted-foreground/20' };
function OnePost({ post: p, week, act, filmed, today, open, toggle, toInterviews }: { post: Post; week: PostWeek; act: Act; filmed: Filmed[]; today: string; open: boolean; toggle: () => void; toInterviews: () => void }) {
  const [edit, setEdit] = useState(false), late = p.on < today && (p.stage === 'todo' || p.stage === 'made'), place = LINKS[p.kind], link = linkFor(place, week.tool ? openTool(week.tool) : 'shop'), can = mayGoOut(filmed), whose = filmed.find((f) => f.id === p.who);
  const status = place === 'whatsapp' && week.tool ? `${TOOL_WORDS[week.tool].status} ${link}` : link;
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="w-24 shrink-0 text-sm text-muted-foreground">{short(p.on)}{late && <span className="block font-medium text-amber-700 dark:text-amber-400">Not out yet</span>}</span>
        <button type="button" aria-expanded={open} onClick={toggle} className="min-w-0 flex-1 basis-52 text-left hover:text-primary"><span className={cn('block font-medium leading-snug', p.stage === 'skipped' && 'text-muted-foreground line-through')}>{p.title}</span><span className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground"><span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', COLOUR[p.stage])} />{KINDS[p.kind]}{p.out && `, out on ${short(p.out)}`}{whose && `, ${whose.name}`}</span></button>
        <select aria-label={`Stage of “${p.title}”`} className="h-10 w-32 rounded-md border border-input bg-background px-3 text-sm" value={p.stage} onChange={(e) => void act('postStage', { id: p.id, stage: e.target.value })}>{(Object.keys(STAGES) as Stage[]).map((s) => <option key={s} value={s} disabled={s === 'posted' && p.kind === 'street' && !can.some((f) => f.id === p.who)}>{STAGES[s]}</option>)}</select>
      </div>
      {open && <div className="mt-4 space-y-5 rounded-2xl bg-muted p-4 sm:p-5">
        <p className="text-sm"><strong>Goes to:</strong> {GOES[p.kind]}</p>
        {p.kind === 'street' && (can.length ? <Pick label="Whose interview is it?" className="max-w-sm" value={p.who ?? ''} onChange={(who) => void act('postStage', { id: p.id, stage: p.stage === 'posted' ? 'made' : p.stage, who })} options={[['', 'Choose a person'], ...can.map((f): [string, string] => [f.id, f.business ? `${f.name}, ${f.business}` : f.name])]} /> : <p className="text-sm">Before it goes out, they need to sign the form and see the finished video. <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={toInterviews}>Open interviews</button></p>)}
        {edit ? <EditPost post={p} close={() => setEdit(false)} save={async (body) => { if (await act('postSave', { id: p.id, ...body })) setEdit(false); }} />
          : <>
            {p.words ? <div><div className="mb-2 flex items-center justify-between gap-3"><h4 className="text-sm font-semibold">The words</h4><CopyButton text={p.words} /></div><p className="whitespace-pre-line text-sm leading-relaxed">{p.words}</p></div> : <p className="text-sm text-muted-foreground">{p.kind === 'newsletter' ? 'Write it in Newsletter. One idea of about 150 words, then this one link.' : 'No words yet. Press “Change it” to write them.'}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"><span className="min-w-0 text-sm"><span className="block font-semibold">{place === 'whatsapp' ? 'For your WhatsApp status' : place === 'youtube' ? 'Link to put under the video' : 'Link for the newsletter'}</span><span className="block break-words text-muted-foreground">{status}</span></span><CopyButton text={status} /></div>
            <div className="flex flex-wrap gap-2 border-t pt-4"><Button size="sm" variant="outline" onClick={() => setEdit(true)}><Pencil className="mr-1.5 h-4 w-4" aria-hidden />Change it</Button><Button size="sm" variant="ghost" onClick={() => void act('postDrop', { id: p.id })}><Trash2 className="mr-1.5 h-4 w-4" aria-hidden />Remove it</Button></div>
          </>}
      </div>}
    </li>
  );
}
function EditPost({ post, save, close }: { post: Post; save: (b: Record<string, unknown>) => Promise<void>; close: () => void }) {
  const [title, setTitle] = useState(post.title), [on, setOn] = useState(post.on), [words, setWords] = useState(post.words), [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await save({ ...(title !== post.title && { title }), ...(on !== post.on && { on }), ...(words !== post.words && { words }) }); setBusy(false); }}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]"><label className="text-sm font-medium">What it’s about<Input className="mt-1 bg-background font-normal" value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} /></label><label className="text-sm font-medium">Day<Input type="date" className="mt-1 bg-background font-normal" value={on} onChange={(e) => setOn(e.target.value)} /></label></div>
      <label className="block text-sm font-medium">The words<Textarea rows={8} maxLength={3000} className="mt-1 bg-background font-normal" value={words} onChange={(e) => setWords(e.target.value)} /></label>
      <div className="flex flex-wrap items-center gap-2"><Button type="submit" size="sm" disabled={busy}>Save</Button><Button type="button" size="sm" variant="ghost" onClick={close}>Cancel</Button>{!post.mine && <span className="text-sm text-muted-foreground">Empty a box to get the plan’s own words back.</span>}</div>
    </form>
  );
}
function AddPost({ on: first, save }: { on: string; save: (b: Record<string, unknown>) => Promise<void> }) {
  const [title, setTitle] = useState(''), [kind, setKind] = useState<Kind>('short'), [on, setOn] = useState(first);
  return (
    <form className="mb-5 grid items-end gap-4 rounded-2xl bg-muted p-4 sm:grid-cols-[minmax(0,1fr)_11rem_11rem_auto]" onSubmit={(e) => { e.preventDefault(); void save({ title, kind, on }); }}>
      <label className="text-sm font-medium">What it’s about<Input className="mt-1 bg-background font-normal" value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} /></label>
      <Pick label="Kind" value={kind} onChange={(v) => setKind(v as Kind)} options={Object.entries(KINDS)} />
      <label className="text-sm font-medium">Day<Input type="date" className="mt-1 bg-background font-normal" value={on} onChange={(e) => setOn(e.target.value)} /></label>
      <Button type="submit" disabled={!title.trim() || !on}>Add</Button>
    </form>
  );
}

// ---------- all the weeks ----------

function All({ weeks, open }: { weeks: PostWeek[]; open: (monday: string) => void }) {
  const today = mondayOf(lagosDay(Date.now()));
  return (
    <Panel title="All the weeks" note="Press a week to open it. If you miss a post, leave it. Don’t add it to the next week.">
      <ol className="divide-y border-t">{weeks.map((w) => { const out = w.posts.filter((p) => p.stage === 'posted').length; return (
        <li key={w.monday}><button type="button" onClick={() => open(w.monday)} className="flex w-full flex-wrap items-center gap-x-5 gap-y-1 py-4 text-left hover:text-primary">
          <span className="w-24 shrink-0 text-sm text-muted-foreground">{short(w.monday)}</span>
          <span className="min-w-0 flex-1 basis-52"><span className="block font-medium">{nameOf(w)}{w.monday === today && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">This week</span>}</span>{w.film && <span className="mt-0.5 block text-sm text-muted-foreground">{w.film}</span>}</span>
          <span className="text-sm tabular-nums text-muted-foreground">{out ? `${out} of ${w.posts.length} out` : `${w.posts.length} ${w.posts.length === 1 ? 'post' : 'posts'}`}{add(w.monday, 7) <= today && left(w) > 0 && `, ${left(w)} missed`}</span>
        </button></li>); })}</ol>
    </Panel>
  );
}

// ---------- interviews ----------

function Interviews({ list, act }: { list: Filmed[]; act: Act }) {
  const today = lagosDay(Date.now()), down = toTakeDown(list), [name, setName] = useState(''), [business, setBusiness] = useState(''), [on, setOn] = useState(today), [shows, setShows] = useState<Shows[]>([]), [signed, setSigned] = useState(false);
  const box = (label: string, yes: boolean, set: (v: boolean) => void) => <label key={label} className="flex min-h-10 items-center gap-2.5 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#0E7C66]" checked={yes} onChange={(e) => set(e.target.checked)} />{label}</label>;
  return (
    <div>
      {down.map((f) => <Warn key={f.id}>{f.name} asked you to take their interview down. You promised to do it by {short(f.by)}.</Warn>)}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="People you’ve filmed" note="An interview can go out after two yeses: they signed the form, and they’ve seen the finished video.">
          {list.length ? <ul className="divide-y border-t">{list.map((f) => (
            <li key={f.id} className="py-4"><p className="font-medium">{f.name}{f.business && <span className="font-normal text-muted-foreground">, {f.business}</span>}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Signed on {short(f.on)}. {f.shows.length ? `You may show: ${f.shows.map((s) => SHOWS[s].toLowerCase()).join(', ')}.` : 'Don’t show their face or name.'}</p>
              <p className="mt-1 text-sm">{f.down ? `Taken down on ${short(f.down)}.` : f.ask ? 'They asked for it to come down.' : f.seen ? `They saw it on ${short(f.seen)}, and it can go out.` : 'They haven’t seen the finished video yet.'}</p>
              {!f.down && <div className="mt-3 flex flex-wrap gap-2">{f.ask ? <><Button size="sm" onClick={() => void act('filmedDown', { id: f.id })}><Check className="mr-1.5 h-4 w-4" aria-hidden />It’s down everywhere</Button><Button size="sm" variant="ghost" onClick={() => void act('filmedAsk', { id: f.id })}>They changed their mind</Button></> : <><Button size="sm" variant="outline" onClick={() => void act('filmedSeen', { id: f.id })}>{f.seen ? 'They haven’t seen it' : 'They’ve seen it and are happy'}</Button><Button size="sm" variant="ghost" onClick={() => void act('filmedAsk', { id: f.id })}>They want it down</Button></>}</div>}
            </li>))}</ul> : <Empty>Nobody yet. Add each person after they sign.</Empty>}
        </Panel>
        <Panel title="Add someone" note="Keep the signed form, or a photo of it, in your own Drive. This page only remembers that they said yes.">
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await act('filmedAdd', { name, business, on, shows, signed })) { setName(''); setBusiness(''); setShows([]); setSigned(false); } }}>
            <label className="block text-sm font-medium">Their name<Input className="mt-1 font-normal" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
            <label className="block text-sm font-medium">Their business<Input className="mt-1 font-normal" value={business} maxLength={120} onChange={(e) => setBusiness(e.target.value)} /></label>
            <label className="block text-sm font-medium">The day they signed<Input type="date" className="mt-1 font-normal" max={today} value={on} onChange={(e) => setOn(e.target.value)} /></label>
            <fieldset><legend className="text-sm font-medium">You may show</legend>{(Object.keys(SHOWS) as Shows[]).map((s) => box(SHOWS[s], shows.includes(s), (v) => setShows(v ? [...shows, s] : shows.filter((x) => x !== s))))}</fieldset>
            <div className="border-t pt-3">{box('They signed the form', signed, setSigned)}</div>
            <Button type="submit" disabled={!name.trim() || !signed}>Add them</Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
