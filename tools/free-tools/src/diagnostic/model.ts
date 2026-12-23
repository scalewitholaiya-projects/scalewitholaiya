// The growth plan's rules, from 05_Combined_Diagnostic.md. It reuses the three
// tools' own rules and only decides what comes first. No wording, no screen code.
import type { Area, Profile } from '../assessment/data.v1.ts';
import { assess as assessCheck, missingIds } from '../assessment/scoring.ts';
import type { Action as CheckAction, Answers, Result as CheckResult } from '../assessment/scoring.ts';
import { sign } from '../fraction.ts';
import * as Money from '../calculator/model.ts';
import * as Jobs from '../checklist/model.ts';

export const RULES_VERSION = '1.0';

export type Aim = 'sales' | 'faster' | 'admin' | 'mistakes' | 'unsure';
export interface Entry {
  profile: Partial<Profile>;
  answers: Partial<Answers>;
  aim: Aim | '';
  period: 'days' | 'cases' | 'other' | '';
  periodName: string;
  /** no: the visitor has no numbers. skip: they chose to leave this out. */
  money: 'yes' | 'some' | 'no' | 'skip' | '';
  moneyEntry: Money.Entry;
  /** Numbers the visitor marked as a guess. */
  guesses: Partial<Record<Money.Field, boolean>>;
  jobs: 'yes' | 'no' | '';
  jobsEntry: Jobs.Entry;
  owner: 'me' | 'named' | 'undecided' | '';
  ownerName: string;
  time: 'under' | 'some' | 'more' | 'unsure' | '';
  /** yyyy-mm-dd, or empty for day 30 of the plan. */
  review: string;
}
export const emptyEntry = (): Entry => ({
  profile: {}, answers: {}, aim: '', period: '', periodName: '', money: '', moneyEntry: Money.emptyEntry(), guesses: {},
  jobs: '', jobsEntry: Jobs.emptyEntry(), owner: '', ownerName: '', time: '', review: '',
});

const CHOOSE = 'Please choose one.';
export function startErrors(e: Entry): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ['sells', 'workers', 'preference'] as const) if (!e.profile[key]) out[key] = CHOOSE;
  if (!e.aim) out.aim = CHOOSE;
  if (!e.period) out.period = CHOOSE;
  if (e.period === 'other' && !e.periodName.trim()) out.periodName = 'Please type which time you mean.';
  return out;
}
export function ownerErrors(e: Entry): Record<string, string> {
  const out: Record<string, string> = {};
  if (!e.owner) out.owner = CHOOSE;
  if (e.owner === 'named' && !e.ownerName.trim()) out.ownerName = 'Please type a name or a job.';
  if (!e.time) out.time = CHOOSE;
  return out;
}
export const wantsMoney = (e: Entry) => e.money === 'yes' || e.money === 'some';
export const moneyDone = (e: Entry) => [Money.setupErrors(e.moneyEntry), Money.fieldErrors(e.moneyEntry, 'today'), Money.fieldErrors(e.moneyEntry, 'change')].every((o) => !Object.keys(o).length);
export const jobsDone = (e: Entry) => !Object.keys(Jobs.jobsErrors(e.jobsEntry)).length && e.jobsEntry.picked.every((id) => !Object.keys(Jobs.jobErrors(e.jobsEntry.jobs[id])).length);

// ---------- what comes first ----------

/** In the brief's order. An earlier rule always beats a later one. */
export type Rule = 'scope' | 'safety' | 'owner' | 'evidence' | 'numbers' | 'capacity' | 'trial' | 'job' | 'gap';
export type Step =
  | { from: 'check'; id: string; action: CheckAction }
  | { from: 'job'; id: string; action: Jobs.Action }
  | { from: 'plan'; id: 'owner' | 'numbers' | 'capacity' | 'trial' | 'exception' };

export interface Result {
  assetId: '05'; rulesVersion: string; completedAt: string; sample: boolean;
  entry: Entry;
  check: CheckResult;
  /** Null when left out. Never a zero. */
  money: Money.Result | null;
  jobs: Jobs.Result | null;
  /** Any of these keeps everything on made-up examples. */
  hold: { check: boolean; job: boolean };
  rule: Rule;
  /** A later rule that also had something to say. */
  over: Rule | null;
  /** First one first. Only one when time is short. */
  steps: Step[];
  area: Area;
  /** Questions with no answer yet, and questions that don't apply. */
  unmeasured: string[]; outside: string[];
  exclusions: string[];
}

/** Questions already covered by a first step, so they are not repeated under it. */
const SAME: Record<string, string[]> = {
  owner: ['D2'], capacity: [], exception: ['STRESS'], 'check-0': ['D2'], 'check-1': ['D3'], 'check-5': ['A4'],
  timing: ['D3'], steps: ['O1'], details: ['O2'],
};

const COUNTED: Money.Field[] = ['N', 'engaged', 'wins', 'E0', 'R0', 'B0'];
function weakNumbers(e: Entry, m: Money.Result | null): boolean {
  if (!m || !m.derived || m.entry.evidence === 'estimate' || sign(m.inputs!.N) === 0) return true;
  return Money.activeFields(m.entry, 'today').some((f) => COUNTED.includes(f) && e.guesses[f]);
}

export function assess(entry: Entry, completedAt: string, sample = false): Result {
  const bad = [...Object.keys(startErrors(entry)), ...missingIds(entry.answers), ...Object.keys(ownerErrors(entry))];
  if (wantsMoney(entry) && !moneyDone(entry)) bad.push('money');
  if (entry.jobs === 'yes' && !jobsDone(entry)) bad.push('jobs');
  if (bad.length) throw new Error(`Cannot build a plan: ${bad.join(', ')}`);

  const e = structuredClone(entry);
  const check = assessCheck(e.profile as Profile, e.answers as Answers, completedAt, sample);
  const money = wantsMoney(e) ? Money.assess(e.moneyEntry, completedAt, sample) : null;
  if (money && (e.money === 'some' || Object.values(e.guesses).some(Boolean))) money.provisional = true;
  const jobs = e.jobs === 'yes' ? Jobs.assess(e.jobsEntry, completedAt, sample) : null;
  const job = jobs?.jobs.find((j) => j.id === jobs.selected) ?? null;
  const hold = { check: check.safety.hold, job: job?.category === 'hold' };

  const first = check.actions[0];
  const fromCheck = (action: CheckAction): Step => ({ from: 'check', id: action.id, action });
  const fromJob = (action: Jobs.Action): Step => ({ from: 'job', id: action.kind === 'reason' ? action.id : action.kind === 'check' ? `check-${action.n}` : action.kind, action });
  const found: [Rule, Step][] = [];
  const add = (rule: Rule, step: Step) => found.push([rule, step]);

  // 1. Safety. When nothing in the check applies, find out what does apply first.
  if (check.allInapplicable) add('scope', fromCheck(first));
  else if (hold.check) add('safety', fromCheck(first));
  if (hold.job) add('safety', fromJob(jobs!.actions[0]));
  // 2. One owner, then enough evidence.
  if (e.owner === 'undecided') add('owner', { from: 'plan', id: 'owner' });
  if (check.derived.overall === null && !check.allInapplicable && !hold.check) {
    add('evidence', fromCheck(check.actions.find((a) => a.kind === 'verify') ?? first));
  }
  // 3. Money.
  const d = money?.derived;
  if (e.aim === 'sales' && weakNumbers(e, money)) add('numbers', { from: 'plan', id: 'numbers' });
  if (d && sign(d.unmet) > 0) add('capacity', { from: 'plan', id: 'capacity' });
  if (d && sign(d.full.net) <= 0) add('trial', { from: 'plan', id: 'trial' });
  // 4. The chosen job, or the first gap in the check.
  if (jobs && !hold.job) {
    // With nothing ready, making a job steadier beats every other reason.
    const steady = !job && jobs.actions.find((a) => a.kind === 'reason' && (a.id === 'steps' || a.id === 'details'));
    add('job', jobs.stage === 'review' ? { from: 'plan', id: 'exception' } : fromJob(steady || jobs.actions[0]));
  }
  if (!hold.check && !check.allInapplicable) add('gap', fromCheck(first));

  const [rule, lead] = found[0];
  const steps = [lead];
  const same = (a: Step, b: Step) => a.id === b.id || (SAME[a.id] ?? []).includes(b.id) || (SAME[b.id] ?? []).includes(a.id);
  const more = (s: Step) => { if (steps.length < 3 && !steps.some((x) => same(x, s))) steps.push(s); };
  // A missing owner is never pushed off the list, even when safety leads.
  if (rule === 'safety' && e.owner === 'undecided') more({ from: 'plan', id: 'owner' });
  for (const a of check.actions) more(fromCheck(a));

  const preference = e.profile.preference as Profile['preference'];
  return {
    assetId: '05', rulesVersion: RULES_VERSION, completedAt, sample, entry: e, check, money, jobs, hold, rule,
    over: found.find(([r, s]) => r !== rule && !same(s, lead))?.[0] ?? null,
    steps: e.time === 'under' ? steps.slice(0, 1) : steps,
    area: first.area ?? (preference === 'Unsure' ? 'Direction' : preference),
    unmeasured: check.derived.unresolved, outside: check.exclusions,
    exclusions: ['one combined score', 'time turned into money', 'sales credited to the chosen job', ...(money ? [] : ['money']), ...(jobs ? [] : ['time'])],
  };
}
