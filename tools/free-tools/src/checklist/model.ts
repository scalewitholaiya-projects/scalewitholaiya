// The checklist's rules, from 03_Automation.md. No wording and no screen code.
import { add, compare, frac, mul, parse, sign, sub } from '../fraction.ts';
import type { Fraction } from '../fraction.ts';

export const RULES_VERSION = '1.0';
export const MAX_JOBS = 3;

export type NumberField = 'F' | 'T' | 'R' | 'W';
export type ChoiceField = 'p' | 'd' | 'u' | 'sensitive' | 'approved' | 'timing';
export type CheckAnswer = '' | 'yes' | 'no' | 'unsure';
export type PlanField = 'owner' | 'trigger' | 'inputs' | 'output' | 'approval' | 'duplicate' | 'stop' | 'fallback' | 'measure' | 'target' | 'review';

export interface Job {
  /** Exactly as typed. Empty means not timed yet. */
  F: string; T: string; R: string; W: string;
  p: '' | '0' | '1' | '2'; d: '' | '0' | '1' | '2'; u: '' | '0' | '1' | '2';
  sensitive: CheckAnswer; approved: CheckAnswer; timing: '' | 'measured' | 'mixed' | 'estimate';
}
export interface Entry {
  goal: string;
  /** Task ids in the order they were picked. */
  picked: string[];
  own: { title: string; trigger: string; output: string; pause: string };
  jobs: Record<string, Job>;
  checks: Record<string, CheckAnswer[]>;
  /** The visitor's own changes to the one-page plan. */
  plans: Record<string, Partial<Record<PlanField, string>>>;
  /** Jobs whose tests were cleared because the job changed. */
  retest: Record<string, boolean>;
  /** Empty means "use the first in order". */
  chosen: string;
}
export const emptyJob = (): Job => ({ F: '', T: '', R: '', W: '', p: '', d: '', u: '', sensitive: '', approved: '', timing: '' });
export const emptyEntry = (): Entry => ({ goal: '', picked: [], own: { title: '', trigger: '', output: '', pause: '' }, jobs: {}, checks: {}, plans: {}, retest: {}, chosen: '' });

const NUMBER_FIELDS: NumberField[] = ['F', 'T', 'R', 'W'];
const CHOICE_FIELDS: ChoiceField[] = ['p', 'd', 'u', 'sensitive', 'approved', 'timing'];
/** Checks 7 to 10 test how the job runs, so a change to the job undoes them. */
const FIRST_TEST = 6;
export const checksOf = (e: Entry, id: string): CheckAnswer[] => Array.from({ length: 10 }, (_, i) => e.checks[id]?.[i] ?? '');

/** Call after changing how a job works. Returns true if any test was cleared. */
export function changedJob(e: Entry, id: string): boolean {
  const checks = checksOf(e, id);
  if (!checks.slice(FIRST_TEST).some(Boolean)) return false;
  e.checks[id] = checks.map((c, i) => (i < FIRST_TEST ? c : ''));
  e.retest[id] = true;
  return true;
}

// ---------- reading entries ----------

type Read = { value: Fraction } | { empty: true } | { error: string };
export function readNumber(raw: string, f: NumberField): Read {
  const typed = raw.trim();
  if (!typed) return { empty: true };
  if (typed.startsWith('-')) return { error: 'This can’t be below zero.' };
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(typed)) return { error: 'Please use digits only, for example 15 or 2.5.' };
  const text = typed.replaceAll(',', '');
  if (text.length > 20) return { error: 'That number is too long.' };
  const value = parse(text);
  if (f === 'F') {
    if (value.d !== 1n) return { error: 'Please use a whole number.' };
    if (compare(value, frac(100_000)) > 0) return { error: 'Please use a number up to 100,000.' };
  } else {
    if ((text.split('.')[1]?.length ?? 0) > 2) return { error: 'Please use no more than 2 digits after the point.' };
    if (compare(value, frac(10_080)) > 0) return { error: 'That’s more minutes than there are in a week (10,080).' };
  }
  return { value };
}

const CHOOSE = 'Please choose one.';
export function jobsErrors(e: Entry): Record<string, string> {
  const out: Record<string, string> = {};
  if (!e.goal) out.goal = CHOOSE;
  if (!e.picked.length) out.jobs = 'Please pick at least one job.';
  if (e.picked.includes('own')) {
    for (const [key, value] of Object.entries(e.own)) {
      if (!value.trim()) out[`own-${key}`] = 'Please fill this in.';
      else if (value.trim().length > 100) out[`own-${key}`] = 'Please use 100 letters or fewer.';
    }
  }
  return out;
}
export function jobErrors(job: Job | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  const j = job ?? emptyJob();
  for (const f of NUMBER_FIELDS) { const r = readNumber(j[f], f); if ('error' in r) out[f] = r.error; }
  for (const f of CHOICE_FIELDS) if (!j[f]) out[f] = CHOOSE;
  return out;
}

// ---------- ranking ----------

export type ReasonId = 'sensitive' | 'approval' | 'undo' | 'timing' | 'never' | 'nogain' | 'steps' | 'details';
export type Category = 'hold' | 'measure' | 'manual' | 'standardise' | 'rehearse' | 'pilot';
const CATEGORY: Record<ReasonId, Category> = {
  sensitive: 'hold', approval: 'hold', undo: 'hold', timing: 'measure', never: 'manual', nogain: 'manual', steps: 'standardise', details: 'standardise',
};

export interface JobResult {
  id: string;
  /** Minutes a week, or null when a number is missing. */
  now: Fraction | null; after: Fraction | null; upkeep: Fraction | null; weekly: Fraction | null; monthly: Fraction | null;
  /** Minutes for one item, before and after. */
  each: { now: Fraction | null; after: Fraction | null };
  parts: { p: number; d: number; u: number; h: number } | null;
  score: number | null;
  /** Every reason it isn't ready, in the brief's order. */
  reasons: ReasonId[];
  category: Category;
  eligible: boolean;
}

export function rateJob(id: string, j: Job): JobResult {
  const read = (f: NumberField) => { const r = readNumber(j[f], f); return 'value' in r ? r.value : null; };
  const [F, T, R, W] = [read('F'), read('T'), read('R'), read('W')];
  const complete = F && T && R && W;
  const weekly = complete ? sub(mul(F, sub(T, R)), W) : null;
  let parts: JobResult['parts'] = null;
  let score: number | null = null;
  if (weekly) {
    parts = { p: Number(j.p), d: Number(j.d), u: Number(j.u), h: sign(weekly) <= 0 ? 0 : compare(weekly, frac(60)) < 0 ? 1 : 2 };
    score = Math.floor((100 * (parts.p + parts.d + parts.u + parts.h)) / 8 + 0.5);
  }
  const reasons: ReasonId[] = [];
  if (j.sensitive !== 'no') reasons.push('sensitive');
  if (j.approved !== 'yes') reasons.push('approval');
  if (j.u === '0') reasons.push('undo');
  if (!complete) reasons.push('timing');
  if (F && sign(F) === 0) reasons.push('never');
  else if (weekly && sign(weekly) <= 0) reasons.push('nogain');
  if (j.p === '0') reasons.push('steps');
  if (j.d === '0') reasons.push('details');
  // With no reason above, every part is at least 1, so the score is always 50 or more.
  const eligible = reasons.length === 0;
  return {
    id, weekly, monthly: weekly && mul(weekly, frac(52, 12)),
    now: F && T && mul(F, T), after: F && R && mul(F, R), upkeep: W, each: { now: T, after: R },
    parts, score, reasons, eligible, category: eligible ? (score! >= 75 ? 'pilot' : 'rehearse') : CATEGORY[reasons[0]],
  };
}

// ---------- the result ----------

/** How far the selected job may go. */
export type Stage = 'none' | 'blocked' | 'fix' | 'practise' | 'supervised' | 'review';
export type Action = { kind: 'reason'; job: string; id: ReasonId } | { kind: 'check'; job: string; n: number } | { kind: 'signoff' | 'steadier' | 'wider'; job: string };
export interface Result {
  assetId: '03'; rulesVersion: string; completedAt: string; sample: boolean;
  entry: Entry;
  /** In the order they were picked. */
  jobs: JobResult[];
  /** Ready jobs, best first. */
  order: string[];
  selected: string | null;
  checks: CheckAnswer[];
  passed: number;
  stage: Stage;
  actions: Action[];
  exclusions: string[];
}

export function rank(e: Entry): { jobs: JobResult[]; order: string[]; selected: string | null } {
  const jobs = e.picked.map((id) => rateJob(id, e.jobs[id] ?? emptyJob()));
  // Sorting keeps the picked order for ties.
  const order = jobs.filter((j) => j.eligible).sort((a, b) => b.score! - a.score! || compare(b.weekly!, a.weekly!)).map((j) => j.id);
  return { jobs, order, selected: e.picked.includes(e.chosen) ? e.chosen : order[0] ?? null };
}

export function assess(entry: Entry, completedAt: string, sample = false): Result {
  const bad = [...Object.keys(jobsErrors(entry)), ...entry.picked.flatMap((id) => Object.keys(jobErrors(entry.jobs[id])).map((f) => `${id}.${f}`))];
  if (bad.length) throw new Error(`Cannot assess: ${bad.join(', ')}`);
  const e = structuredClone(entry);
  const { jobs, order, selected } = rank(e);
  const checks = selected ? checksOf(e, selected) : [];
  const open = checks.flatMap((c, n) => (c === 'yes' ? [] : [n]));
  const actions: Action[] = [];
  let stage: Stage = 'none';
  if (!selected) {
    // No winner is implied: each job gets its own first step.
    for (const j of jobs) actions.push({ kind: 'reason', job: j.id, id: j.reasons[0] });
  } else {
    const j = jobs.find((x) => x.id === selected)!;
    const firstOpen = open[0] ?? 10;
    stage = !j.eligible ? 'blocked' : firstOpen < 6 ? 'fix' : firstOpen < 9 || j.category === 'rehearse' ? 'practise' : firstOpen === 9 ? 'supervised' : 'review';
    for (const id of j.reasons) actions.push({ kind: 'reason', job: selected, id });
    if (stage === 'practise' && firstOpen >= 9) actions.push({ kind: 'steadier', job: selected });
    if (stage === 'supervised') actions.push({ kind: 'signoff', job: selected });
    if (stage === 'review') actions.push({ kind: 'wider', job: selected });
    // The seven-day look back only makes sense once the first nine are done.
    for (const n of open) if (n < 9 || stage === 'supervised') actions.push({ kind: 'check', job: selected, n });
  }
  return {
    assetId: '03', rulesVersion: RULES_VERSION, completedAt, sample, entry: e, jobs, order, selected, checks,
    passed: checks.filter((c) => c === 'yes').length, stage, actions: actions.slice(0, 3),
    exclusions: ['money saved', 'hours added across jobs'],
  };
}

/** Hands-on minutes a week with the new system, upkeep included. */
export const totalAfter = (j: JobResult): Fraction | null => j.after && j.upkeep && add(j.after, j.upkeep);
