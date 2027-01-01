// The project tracker, Module 6: every planned date, what has passed, and what waits for whom. Nothing here changes a card,
// and there are no secrets or internet, so the practice page and the morning email work it out the same way.
import { FIXED_HOLIDAYS, FREE_DAYS, stepsFor, type Step, type StepKey } from '../../content/project.ts';
import { canThree, isBuild, partsOf } from '../../content/sales.ts';
import type { Build } from '../../content/papers.ts';
import { DAY, lagosDay } from './score.ts';
import type { Deal, Lead, OneSale, Work, WorkChange, WorkFix, WorkTest } from './types.ts';

const add = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const weekend = (d: string) => [0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay());
const rest = (d: string, holidays: string[]) => weekend(d) || holidays.includes(d);
/** The nth working day, where the start itself is the first one if it is a working day. */
export function workingDayFrom(start: string, n: number, holidays: string[] = []): string {
  let d = start;
  for (let left = n; ; d = add(d, 1)) if (!rest(d, holidays) && --left <= 0) return d;
}
/** The first working day on or after a date. */
const open = (d: string, holidays: string[]) => workingDayFrom(d, 1, holidays);
/** Working days that passed between two dates. The same day is 0, and the next working day is 1. */
export function workingDays(from: string, to: string, holidays: string[] = []): number {
  let n = 0;
  for (let d = from; d < to;) { d = add(d, 1); if (!rest(d, holidays)) n++; }
  return n;
}
/** Easter Sunday, by the usual church sum. */
export function easter(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${year}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
}
/** The fixed holidays and Easter that fall on a weekday in the months after a start. He can take any of them out. */
export function usualHolidays(start: string, days = 120): string[] {
  const end = add(start, days), years = [...new Set([start, end].map((d) => Number(d.slice(0, 4))))];
  return years.flatMap((y) => [...FIXED_HOLIDAYS.map((d) => `${y}-${d}`), add(easter(y), -2), add(easter(y), 1)]).filter((d) => d >= start && d <= end && !weekend(d)).sort();
}

// ---------- which sales have a project ----------

export interface Project { lead: Lead; deal: Deal; sale: OneSale & { sale: number }; work: Work; service: Build }
const salesOf = (deal?: Deal): (OneSale & { sale: number })[] => (deal ? [deal, ...deal.past] : []);
export const projectsOf = (lead: Lead): Project[] => salesOf(lead.deal).filter((s) => s.work && isBuild(s.service)).map((s) => ({ lead, deal: lead.deal!, sale: s, work: s.work!, service: s.service as Build }));
/** Signed builds with no project yet. Nothing starts before a signature. */
export const toStart = (lead: Lead) => salesOf(lead.deal).filter((s) => s.signedAt && isBuild(s.service) && !s.work && !s.lost);
/** On Monthly Care, the access you have stays until the care ends. */
export const onCare = (lead: Lead) => salesOf(lead.deal).some((s) => s.service === 'care' && (s.agreedAt || s.paperAt || s.signedAt) && !s.lost && !s.care?.ended);
export const findProject = (lead: Lead, sale?: number) => projectsOf(lead).find((p) => p.sale.sale === (sale ?? lead.deal?.sale));
export const nameOf = (lead: Lead) => lead.business.name || lead.name;
/** "sales, support and bookings" as three names. */
export const departmentsOf = (words?: string) => (words ?? '').split(/,|\band\b|&/).map((w) => w.trim()).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).slice(0, 3);

// ---------- dates ----------

export interface Planned extends Step { planned?: string; typed?: string; done?: string; told?: string }
export function planOfWork(work: Work, service: Build): Planned[] {
  const at = (s: Step, from: string | undefined): string | undefined => {
    const typed = work.dates[s.key]?.plan;
    if (typed) return typed;
    if (s.after) return !from ? undefined : s.key === 'closing' ? add(from, FREE_DAYS) : open(add(from, s.day!), work.holidays);
    return s.day ? workingDayFrom(work.start, s.day + work.waited, work.holidays) : undefined;
  };
  const steps = stepsFor(service, work.path), hand = steps.find((s) => s.key === 'handover')!, handed = work.dates.handover?.done ?? at(hand, undefined);
  return steps.map((s) => { const planned = at(s, handed), d = work.dates[s.key]; return { ...s, ...(planned && { planned }), ...(d?.plan && { typed: d.plan }), ...(d?.done && { done: d.done }), ...(d?.told && { told: d.told }) }; });
}
/** The last working day of the build, and which one today is. */
export function dayCount(p: Pick<Project, 'work' | 'service'>, today: string): { day: number; of: number } | undefined {
  const hand = planOfWork(p.work, p.service).find((s) => s.key === 'handover')!.planned;
  if (!hand || today < p.work.start) return undefined;
  const count = (to: string) => workingDays(add(p.work.start, -1), to, p.work.holidays);
  return { day: count(today), of: count(hand) };
}

// ---------- tests, extras, fixes and access ----------

export type TestState = 'passed' | 'fixing' | 'again' | 'waiting';
/** The second run counts over the first. */
export const testState = (t: WorkTest): TestState => (t.again ? (t.again === 'pass' ? 'passed' : 'again') : t.result ? (t.result === 'pass' ? 'passed' : 'fixing') : 'waiting');
export const testsOf = (work: Work, dept?: number) => work.tests.filter((t) => !t.skip && (dept === undefined || t.dept === dept));
export const allPassed = (work: Work, dept?: number) => { const list = testsOf(work, dept); return list.length > 0 && list.every((t) => testState(t) === 'passed') && (dept !== undefined || work.departments.every((_, i) => testsOf(work, i).length > 0)); };
/** The payment that a passed list sends on its way. For the biggest package the first department has its own. */
export const partFor = (service: Build, dept?: number, three?: boolean) => { const last = partsOf({ service, three }).length - 1; return service === 'transformation' && dept === 0 ? 1 : last; };
/** What still stops “passed their tests”, in words, for the payment it would send. */
export function notPassed(work: Work, service: Build, part: number, three?: boolean): string | undefined {
  // Paid in three parts, the second one follows stage 2 and not the tests.
  if (three && canThree(service) && part === 1) return work.dates.two?.told ? undefined : 'Stage 2 isn’t finished in their project yet, or you haven’t told them in writing. Record both there first.';
  const dept = service === 'transformation' && part === 1 ? 0 : undefined;
  if (allPassed(work, dept)) return undefined;
  const left = testsOf(work, dept).filter((t) => testState(t) !== 'passed').length;
  return left ? `${left} ${left === 1 ? 'test in their project hasn’t' : 'tests in their project haven’t'} passed yet${dept === 0 ? `, in ${work.departments[0] ?? 'the first department'}` : ''}. Record the results there first.` : 'Their project has a department with no tests yet. Add them there first.';
}

export const changeState = (c: WorkChange) => (c.done ? 'done' : c.round === 'extra' && !c.yes ? 'yes' : 'todo');
/** When a fix stops being free: seven days after handover, or after the day its department went live. */
export function freeUntil(p: Pick<Project, 'work' | 'service'>, f?: Pick<WorkFix, 'dept'>): string | undefined {
  const from = (p.service === 'transformation' && f?.dept !== undefined && p.work.live[f.dept]) || p.work.dates.handover?.done;
  return from ? add(from, FREE_DAYS) : undefined;
}
export function fixFree(p: Pick<Project, 'work' | 'service'>, f: WorkFix): 'free' | 'price' | 'ask' {
  if (!f.part) return 'ask';
  const until = freeUntil(p, f);
  return f.part === 'yes' && (!until || f.on <= until) ? 'free' : 'price';
}
export const openAccess = (work: Work) => work.access.filter((a) => a.given && !a.removed);
export const approved = (work: Work) => work.answers.filter((a) => a.state === 'approved').length;

// ---------- where it stands ----------

export const PHASES = { building: 'Being built', testing: 'In their tests', settling: 'After handover', finished: 'Finished' } as const;
export type Phase = keyof typeof PHASES;
export function phaseOf(p: Project): Phase {
  const d = p.work.dates;
  if (d.handover?.done) return planOfWork(p.work, p.service).every((s) => s.done) && (!openAccess(p.work).length || onCare(p.lead)) && p.work.fixes.every((f) => f.fixed) ? 'finished' : 'settling';
  return d.testing?.done || testsOf(p.work).some((t) => t.result) ? 'testing' : 'building';
}
/** The earliest step that isn't finished. */
export const nextOf = (p: Pick<Project, 'work' | 'service'>) => planOfWork(p.work, p.service).filter((s) => !s.done).sort((a, b) => (a.planned ?? '9').localeCompare(b.planned ?? '9'))[0] as Planned | undefined;
export const paidPart = (deal: Deal, sale: number, part: number) => deal.payments.find((x) => x.sale === sale && x.part === part && x.status === 'paid' && !x.paid?.test && !x.paid?.check);

const words = (d: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export interface Look { who: 'you' | 'them'; text: string; /** Where in the project it is. */ tab: Tab; /** Late, or it holds money or a promise. */ now?: boolean; /** The step whose day has come. */ step?: StepKey }
export type Tab = 'dates' | 'access' | 'answers' | 'changes' | 'tests' | 'fixes';

/** Everything that waits right now, for Ismail or for the client. The project page and the morning email both read this. */
export function looksOf(p: Project, now = Date.now()): Look[] {
  const { work, deal, sale, service } = p, today = lagosDay(now), out: Look[] = [], plan = planOfWork(work, service), handed = work.dates.handover?.done;
  const you = (tab: Tab, text: string, urgent = false) => out.push({ who: 'you', tab, text, ...(urgent && { now: true }) }), them = (tab: Tab, text: string) => out.push({ who: 'them', tab, text });

  if (!paidPart(deal, sale.sale, 0) && !handed) you('dates', work.start <= today ? 'The first payment hasn’t arrived, and the start date has come. The work starts after it' : 'The first payment hasn’t arrived yet. The work starts after it', work.start <= today);
  for (const s of plan) {
    if (!s.done && s.planned && s.planned <= today) out.push({ who: 'you', tab: 'dates', text: `${s.name}: ${s.planned === today ? 'planned for today' : `was planned for ${words(s.planned)}`}`, now: true, step: s.key });
    if (s.done && s.tell && !s.told) you('dates', s.key === 'closing' ? `Tell them in writing that the free fixes have ended, and that your access ${onCare(p.lead) ? 'stays for Monthly Care' : 'is removed'}` : `Tell them in writing that ${s.name.split(':')[0]} is finished. It counts only then`, true);
  }
  if (service === 'transformation' && plan.some((s) => !s.after && !s.planned && !s.done)) you('dates', 'Agree the dates with them, and type each one');
  // A gift, so no stage, test or invoice waits for it. This line is what keeps it from being forgotten.
  if (service !== 'site-crm' && work.dates.one?.done && !handed) you('dates', 'The free website, your gift: show it to them in stage 2, and check that it opens on their phone before handover');
  for (const f of work.fixes) if (!f.fixed && !f.began) { const n = workingDays(f.on, today, work.holidays); you('fixes', `A fix to start: ${f.what}. They told you ${n === 0 ? 'today' : `${count(n, 'working day')} ago`}`, n >= 1); }
  const fixing = testsOf(work).filter((t) => ['fixing', 'again'].includes(testState(t))).length;
  if (fixing) you('tests', `${count(fixing, 'test')} to fix and run again`, true);
  const parts = [...new Set((service === 'transformation' ? [0, undefined] : [undefined]).filter((d) => allPassed(work, d)).map((d) => partFor(service, d, sale.three)))];
  if (sale.three && canThree(service) && work.dates.two?.told && !sale.reached?.[1]) you('dates', 'Stage 2 is finished, and you’ve told them. Press the button to send their second invoice', true);
  for (const part of parts) if (!sale.reached?.[part]) you('tests', part === partFor(service, undefined, sale.three) ? 'Every test has passed. Press the button to send their next invoice' : 'The first department passed its tests. Press the button to send their next invoice', true);
  const change = work.answers.filter((a) => a.state === 'change').length;
  if (change) you('answers', `${count(change, 'answer')} to change`);
  const until = freeUntil(p), left = openAccess(work).length;
  if (left && !onCare(p.lead) && ((until && today > until) || work.dates.closing?.done)) you('access', `Remove your access to ${count(left, 'account')}. The free days are over`, true);

  const wait = work.answers.filter((a) => a.state === 'waiting' && a.answer).length, blank = work.answers.filter((a) => a.state === 'waiting' && !a.answer).length;
  if (!handed && (wait || blank)) them('answers', [wait && `${count(wait, 'answer')} to check`, blank && `${count(blank, 'question')} to answer`].filter(Boolean).join(', and '));
  const extra = work.changes.filter((c) => changeState(c) === 'yes').length;
  if (extra) them('changes', `A written yes to ${count(extra, 'extra')}`);
  const run = testsOf(work).filter((t) => t.ours && testState(t) === 'waiting').length;
  if (run) them('tests', `${count(run, 'test')} to run`);
  return out;
}

/** The next step on their lead card, once the sale is won and the project has begun. */
export function workNext(lead: Lead): { what: string; due: string; step: StepKey } | undefined {
  const all = projectsOf(lead).map((p) => ({ p, s: nextOf(p) })).filter((x) => x.s?.planned).sort((a, b) => a.s!.planned!.localeCompare(b.s!.planned!))[0];
  return all && { what: `Project, ${all.s!.name.toLowerCase().replace('stage', 'Stage')}: planned for ${words(all.s!.planned!)}`, due: `${all.s!.planned}T16:00:00.000Z`, step: all.s!.key };
}
/** For the morning email: what waits for Ismail on every project. The step planned for today is on the list above it already. */
export function projectLooks(leads: Lead[], now = Date.now()): { id: string; name: string; text: string }[] {
  return leads.flatMap((lead) => [
    ...toStart(lead).filter(() => lead.stage === 'won' || lead.stage === 'agreed').map(() => ({ id: lead.id, name: nameOf(lead), text: 'signed, and their project isn’t started yet' })),
    ...projectsOf(lead).flatMap((p) => { const next = workNext(lead), shown = next && lead.next?.what === next.what ? next.step : undefined; return looksOf(p, now).filter((l) => l.who === 'you' && l.now && !(l.step && l.step === shown)).map((l) => ({ id: lead.id, name: nameOf(lead), text: l.text })); }),
  ]);
}

// ---------- words to send the client ----------

const money = (n: number, c: 'NGN' | 'USD') => `${c === 'NGN' ? '₦' : '$'}${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

const long = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
/** What the client may know about where it stands. It never names a payment, a password or our own to-do list. */
export function clientUpdate(p: Project, now = Date.now()): string {
  const plan = planOfWork(p.work, p.service).filter((s) => !s.after), done = plan.filter((s) => s.done && s.tell), next = plan.find((s) => !s.done), today = lagosDay(now);
  const tests = testsOf(p.work), ok = tests.filter((t) => testState(t) === 'passed').length, wait = looksOf(p, now).filter((l) => l.who === 'them'), hand = plan.find((s) => s.key === 'handover')!;
  const after = planOfWork(p.work, p.service).filter((s) => s.after && !s.done), name = (s: Step) => s.name.replace('Their', 'Your');
  const extras = p.work.changes.filter((c) => changeState(c) === 'yes').map((c) => `Your written yes, or a no, to this extra: ${c.what}${c.price ? `. The price is ${money(c.price, p.sale.currency ?? 'USD')}` : ''}`);
  const need = [...wait.filter((l) => l.tab !== 'changes').map((l) => `${l.tab === 'tests' ? 'Tests' : 'Approved answers'}: ${l.text}`), ...extras];
  return [
    `Hi ${p.lead.name.split(/\s+/)[0]},`, '', `Here’s where your system stands on ${long(today)}.`, '',
    ...(done.length ? ['Finished:', ...done.map((s) => `- ${name(s)}`), ''] : []),
    ...(next?.planned && !hand.done ? [`Next: ${name(next)}, planned for ${long(next.planned)}.`] : []),
    ...(!hand.done && hand.planned && next?.key !== 'handover' ? [`Your handover is planned for ${long(hand.planned)}.`] : []),
    ...(ok && !hand.done ? [`Tests passed so far: ${ok} of ${tests.length}.`] : []),
    ...(hand.done && after[0]?.planned ? [`Free fixes end on ${long(freeUntil(p)!)}. Tell me about anything that isn’t working before then.`] : []), '',
    ...(need.length ? ['What I need from you:', ...need.map((l) => `- ${l}`), ''] : ['I need nothing from you right now.', '']), 'Ismail',
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}
/** The questions and answers as one list, for the client to check. */
export const answersText = (work: Work) => work.answers.map((a, i) => `${i + 1}. ${a.ask}\n${a.answer || '[Please write your answer]'}${a.state === 'approved' ? '\n(Approved)' : ''}`).join('\n\n');
