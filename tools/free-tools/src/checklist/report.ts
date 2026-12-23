// Turns a checklist result into sentences. Screen, PDF, email and plain-text copy
// all use this, so they cannot disagree. Pure: dates come in as arguments.
import { dates, formatCompleted, parseDate } from '../dates.ts';
import { abs, compare, div, frac, sign, toFixed, toNumber } from '../fraction.ts';
import type { Fraction } from '../fraction.ts';
import { CHECKS, CHOICES, COPY, COPY_VERSION, GOAL, NUMBERS, REASONS, TRIAL_COLUMNS, findTask } from './data.v1.ts';
import { rank, totalAfter } from './model.ts';
import type { Action, Category, Entry, JobResult, PlanField, Result, Stage } from './model.ts';

const number = (a: Fraction, places = 2) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: places }).format(toFixed(a, places) as unknown as number);
const count = (n: string, one: string) => `${n} ${one}${n === '1' ? '' : 's'}`;

/** "45 minutes" or "2 hours 20 minutes". The sign is left to the sentence around it. */
export function duration(a: Fraction): string {
  const m = abs(a);
  if (compare(m, frac(60)) < 0) return count(number(m), 'minute');
  const total = BigInt(toFixed(m, 0));
  const rest = total % 60n;
  return `${count(number(frac(total / 60n)), 'hour')}${rest ? ` ${count(String(rest), 'minute')}` : ''}`;
}
const back = (a: Fraction | null) => (a === null ? 'Not timed yet' : sign(a) < 0 ? `${duration(a)} more work` : sign(a) === 0 ? 'No time back' : duration(a));

const STATUS: Record<Category, string> = {
  pilot: 'A good fit for a system',
  rehearse: 'Could fit a system, after some practice',
  standardise: 'Get the basics clear first',
  manual: 'Keep doing it by hand',
  measure: 'Time it first',
  hold: 'Keep a person in charge',
};
export const jobStatus = (j: JobResult) => STATUS[j.category];

const STAGE: Record<Stage, string> = {
  none: '',
  blocked: 'This job isn’t ready yet. Keep doing it by hand, and practise with made-up examples only.',
  fix: 'Hold on before you test anything. Some of the first six safety checks are still open.',
  practise: 'You can practise with made-up examples now. Don’t use it with real customers yet.',
  supervised: 'You can start small with real work, using only details you’re allowed to use. The person in charge must say yes first, and a person checks every draft.',
  review: 'You’ve said yes to all ten checks. Using it for more work still needs a clear yes from the person in charge.',
};

export const PLAN_LABELS: Record<PlanField, { label: string; icon: string }> = {
  owner: { label: 'Who is in charge', icon: 'D2' },
  trigger: { label: 'What starts it', icon: 'S3' },
  inputs: { label: 'Details it may use', icon: 'A1' },
  output: { label: 'What the system drafts', icon: 'M2' },
  approval: { label: 'Who checks it, and when', icon: 'A3' },
  duplicate: { label: 'How to avoid doing one twice', icon: 'O2' },
  stop: { label: 'When it must stop', icon: 'A4' },
  fallback: { label: 'What to do if it fails', icon: 'C3' },
  measure: { label: 'What to count', icon: 'S1' },
  target: { label: 'What you’re aiming for', icon: 'D1' },
  review: { label: 'When you’ll look at it again', icon: 'D4' },
};
export const PLAN_FIELDS = Object.keys(PLAN_LABELS) as PlanField[];
/** Until the job is approved, the details it may use cannot be edited to real ones. */
export const mustPretend = (j: JobResult) => j.category === 'hold';
/** Changing one of these changes how the job works, so its tests must be done again. */
export const changesJob = (f: PlanField) => !['owner', 'measure', 'target', 'review'].includes(f);

/** Starts mid-sentence, but leaves names such as VAT alone. */
const lower = (t: string) => (/^[A-Z][a-z’]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);

export function planDefaults(e: Entry, j: JobResult, planStart = ''): Record<PlanField, string> {
  const t = findTask(e, j.id);
  const start = parseDate(planStart);
  return {
    owner: '',
    trigger: t.trigger,
    inputs: mustPretend(j) ? 'Made-up examples only. No real details.' : 'Only what this job needs. No bank, health or other private details.',
    output: t.output,
    approval: 'A person reads every draft before it goes anywhere.',
    duplicate: 'Give each one its own number. If the number is already there, stop.',
    stop: `Stop when ${lower(t.pause)}. Also stop if it goes to the wrong person or makes a wrong promise.`,
    fallback: 'Turn it off and do the job by hand, the way you do today.',
    measure: 'Minutes for each one, and how many needed fixing.',
    target: j.each.now && j.each.after && compare(j.each.now, j.each.after) > 0
      ? `From ${count(number(j.each.now), 'minute')} to ${count(number(j.each.after), 'minute')} each, with no more mistakes than today.`
      : 'No more minutes and no more mistakes than today.',
    review: start === null ? 'Day 30' : dates(start, 30, 30).split(' to ')[0],
  };
}
export function planFor(e: Entry, j: JobResult, planStart = ''): Record<PlanField, string> {
  const base = planDefaults(e, j, planStart);
  const own = e.plans[j.id] ?? {};
  for (const f of PLAN_FIELDS) if (own[f]?.trim() && !(f === 'inputs' && mustPretend(j))) base[f] = own[f]!.trim();
  return base;
}

export interface JobCard { id: string; title: string; place: string; status: string; ready: boolean; rows: { label: string; value: string; low: boolean }[]; why: string[] }
export function jobCards(e: Entry): JobCard[] {
  const { jobs, order } = rank(e);
  const ready = order.map((id) => jobs.find((j) => j.id === id)!);
  return [...ready, ...jobs.filter((j) => !j.eligible)].map((j) => ({
    id: j.id, title: findTask(e, j.id).title, status: jobStatus(j), ready: j.eligible,
    place: j.eligible ? ['First', 'Second', 'Third'][order.indexOf(j.id)] : 'Not ready yet',
    rows: [
      { label: 'Now, each week', value: j.now ? duration(j.now) : 'Not timed yet', low: false },
      { label: 'With a system, each week', value: totalAfter(j) ? duration(totalAfter(j)!) : 'Not timed yet', low: false },
      { label: 'Time back each week', value: back(j.weekly), low: !!j.weekly && sign(j.weekly) < 0 },
      { label: 'Time back each month', value: back(j.monthly), low: !!j.monthly && sign(j.monthly) < 0 },
      { label: 'Your minutes', value: { measured: 'Timed', mixed: 'Part timed, part guessed', estimate: 'A guess' }[e.jobs[j.id].timing as 'measured'], low: false },
    ],
    why: j.reasons.map((r) => REASONS[r].why),
  }));
}

export interface ReportView {
  headline: string; lead: string; notices: string[];
  numbers: { value: string; label: string }[];
  scope: string[];
  cards: JobCard[];
  selected: { title: string; stage: string; bars: { label: string; value: string; detail: string; percent: number }[]; passed: number; open: { topic: string; text: string }[]; hold: boolean } | null;
  actions: { icon: string; title: string; text: string; measure: string }[];
  brief: { label: string; value: string }[];
  plan: { days: string; dates: string; title: string; text: string }[];
  planNotes: string[];
  assumptions: string[];
  derivation: string[];
  inputs: { title: string; list: { question: string; answer: string }[] }[];
}

export function jobAnswers(e: Entry, id: string): { question: string; answer: string }[] {
  const j = e.jobs[id];
  return [
    ...NUMBERS.map((n) => ({ question: n.question, answer: j[n.key].trim() ? `${j[n.key].trim()} ${n.unit}` : 'Not timed yet' })),
    ...CHOICES.map((c) => ({ question: c.question, answer: c.options.find((o) => o.value === j[c.key])?.label ?? 'No answer' })),
  ];
}

export function actionView(a: Action, e: Entry, named: boolean): ReportView['actions'][number] {
  if (a.kind === 'reason') {
    const r = REASONS[a.id];
    return { icon: { sensitive: 'A1', approval: 'D2', undo: 'A3', timing: 'D3', never: 'A2', nogain: 'O4', steps: 'S1', details: 'O1' }[a.id], title: named ? `${findTask(e, a.job).title}: ${r.title.charAt(0).toLowerCase()}${r.title.slice(1)}` : r.title, text: r.text, measure: r.measure };
  }
  if (a.kind === 'check') {
    const c = CHECKS[a.n];
    return { icon: ['D2', 'D3', 'S3', 'A1', 'C1', 'A4', 'O4', 'S2', 'A3', 'D4'][a.n], title: c.topic, text: c.action, measure: a.n === 1 ? 'Minutes for each of the five' : a.n >= 6 ? 'Mistakes found, and minutes spent' : 'Days until it’s done' };
  }
  return {
    signoff: { icon: 'D2', title: 'Get a clear yes', text: 'Show this page to the person in charge. If that’s you, read it once more. Start only when they say yes, and write down the date.', measure: 'The name and date of the yes' },
    steadier: { icon: 'S1', title: 'Make the job steadier', text: 'You said there are a few surprises, or the details need tidying. Fix those, then answer the questions again before you use it with real customers.', measure: 'Surprises in every ten' },
    wider: { icon: 'D2', title: 'Decide what happens next', text: 'Ask the person in charge for a clear yes before you use it for more work. Keep counting minutes and mistakes.', measure: 'Minutes and mistakes each week' },
  }[a.kind];
}

export function buildReport(r: Result, planStart = ''): ReportView {
  const { entry: e } = r;
  const j = r.jobs.find((x) => x.id === r.selected) ?? null;
  const title = j ? findTask(e, j.id).title : '';
  const start = parseDate(planStart);
  const cards = jobCards(e);
  const notices: string[] = [];
  if (r.jobs.some((x) => e.jobs[x.id].timing !== 'measured')) notices.push('Some of your minutes are guesses, so treat the time as a rough idea.');
  if (r.jobs.some((x) => x.now && compare(x.now, frac(10_080)) > 0)) notices.push('One job adds up to more hours than there are in a week. If one person does it, check the numbers.');
  if (j && e.retest[j.id] && r.checks.slice(6).some((c) => !c)) notices.push('You changed how this job works, so do checks 7 to 10 again.');

  let headline: string;
  let lead: string;
  if (!j) {
    headline = r.jobs.length === 1 ? 'This job isn’t ready to hand over yet' : 'None of these jobs is ready to hand over yet';
    lead = 'That’s useful to know before you spend anything. Keep doing the work by hand, and start with the steps below.';
  } else if (!j.eligible) {
    headline = 'The job you picked isn’t ready yet';
    lead = `“${title}” needs a few things sorted out first. ${r.order.length ? `“${findTask(e, r.order[0]).title}” is ready sooner.` : 'Keep doing it by hand for now.'}`;
  } else {
    headline = `Start with this: ${title}`;
    lead = `With your numbers, you could get back about ${duration(j.weekly!)} a week, after checking the drafts and looking after the system. ${STAGE[r.stage]}`;
  }

  const first = r.actions[0];
  const firstView = actionView(first, e, false);
  const open = r.checks.flatMap((c, n) => (c === 'yes' ? [] : [{ topic: CHECKS[n].topic, text: `${CHECKS[n].action}${c ? '' : ' (Not answered yet.)'}` }]));
  const bars: NonNullable<ReportView['selected']>['bars'] = [];
  if (j?.now && j.after && j.upkeep) {
    const parts = [
      ['Now, by hand', j.now, 'Doing the job yourself'],
      ['With a system', j.after, 'Checking and fixing the drafts'],
      ['Looking after it', j.upkeep, 'Keeping the system right'],
    ] as const;
    const most = parts.map(([, m]) => m).reduce((a, b) => (compare(a, b) > 0 ? a : b));
    for (const [label, m, detail] of parts) bars.push({ label, value: duration(m), detail, percent: sign(most) > 0 ? toNumber(div(m, most)) * 100 : 0 });
  }

  return {
    headline, lead, notices, cards,
    numbers: j?.eligible ? [
      { value: duration(j.weekly!), label: 'back each week' },
      { value: `${r.passed} of 10`, label: 'safety checks done' },
    ] : [],
    scope: [
      `You said this would help most: ${GOAL.options.find((o) => o.value === e.goal)!.label.toLowerCase()}.`,
      `You compared ${count(String(r.jobs.length), 'job')}.`,
      'This is a plan on paper. This page doesn’t switch anything on or message anyone.',
    ],
    selected: j && { title, stage: STAGE[r.stage], bars, passed: r.passed, open, hold: r.stage === 'blocked' || r.stage === 'fix' },
    actions: r.actions.map((a) => actionView(a, e, !j && r.jobs.length > 1)),
    brief: j ? PLAN_FIELDS.map((f) => ({ label: PLAN_LABELS[f].label, value: planFor(e, j, planStart)[f] || 'Write a name here' })) : [],
    plan: [
      { days: 'Days 1 to 7', dates: dates(start, 1, 7), title: 'See where you are', text: 'Count how often you do the job, how long each one takes and how many need fixing. Note who is in charge, and anything unusual.' },
      { days: 'Days 8 to 14', dates: dates(start, 8, 14), title: 'Fix it by hand', text: firstView.text },
      { days: 'Days 15 to 21', dates: dates(start, 15, 21), title: 'Practise with a system', text: 'Try one draft or reminder on ten made-up examples. A person checks every one.' },
      { days: 'Days 22 to 30', dates: dates(start, 22, 30), title: 'Compare', text: 'Count the same things again over a similar number of days. Better? Keep going. Not better? Change it or stop.' },
    ],
    planNotes: [
      'Stop straight away if something goes to the wrong person, makes a wrong promise, or reaches someone who didn’t agree to it.',
      'Only do the job a few times a month? Keep counting for longer, and use plain numbers like “3 out of 7”.',
    ],
    assumptions: [
      'Every week is like the one you described. Real weeks go up and down.',
      'A month is one twelfth of 52 weeks.',
      'Don’t add up the time from different jobs. They can overlap.',
      'Time back is not money saved. It only helps if you use that time well.',
      'The order only tells you what to try first. It doesn’t mean a job is safe to hand over.',
      'A “Yes” to a safety check is your own answer. Nobody has checked it.',
    ],
    derivation: [
      ...r.jobs.map((x) => {
        const name = findTask(e, x.id).title;
        if (!x.weekly || !x.parts) return `${name}: some numbers are missing, so there is no time or place in the order.`;
        const v = e.jobs[x.id];
        const hours = (m: Fraction) => number(div(m, frac(60)));
        return `${name}: ${v.F.trim()} × (${v.T.trim()} − ${v.R.trim()}) − ${v.W.trim()} = ${number(x.weekly)} minutes a week. That is ${hours(x.weekly)} hours a week, or ${hours(x.monthly!)} a month. Score: clear steps ${x.parts.p}, good details ${x.parts.d}, easy to undo ${x.parts.u}, time back ${x.parts.h}. That is ${x.parts.p + x.parts.d + x.parts.u + x.parts.h} of 8, or ${x.score} out of 100.${x.eligible ? '' : ' It isn’t ready, whatever its score.'}`;
      }),
      'Time back scores 0 for none, 1 for less than an hour a week and 2 for an hour or more.',
      'A score of 75 or more means a good fit for a system. From 50 to 74 means practise first. Every job still needs its safety checks.',
      `Calculation rules ${r.rulesVersion}, wording ${COPY_VERSION}.`,
    ],
    inputs: [
      ...r.jobs.map((x) => ({ title: findTask(e, x.id).title, list: jobAnswers(e, x.id) })),
      ...(j ? [{ title: `Safety checks: ${title}`, list: CHECKS.map((c, n) => ({ question: c.question, answer: { yes: 'Yes', no: 'No', unsure: 'I’m not sure', '': 'Not answered yet' }[r.checks[n]] })) }] : []),
    ],
  };
}

/** A blank sheet for the trial. Fixed text only, so nothing typed can end up in it. */
export function trialSheet(): string {
  const row = (cells: string[]) => cells.map((c) => `"${c.replaceAll('"', '""')}"`).join(',');
  return `\ufeff${[row(TRIAL_COLUMNS.map(([name]) => name)), ...Array.from({ length: 10 }, (_, i) => row(['', String(i + 1), '', '', '', '', '']))].join('\r\n')}\r\n`;
}

export function resultEmail(r: Result, firstName: string): { subject: string; lines: string[] } {
  const v = buildReport(r);
  return {
    subject: `${firstName}, here is the job to start with`,
    lines: [
      `Hi ${firstName},`,
      'Thank you for using the time back checklist. Here is your result, so you don’t lose it.',
      `${v.headline}. ${v.lead}`,
      ...v.notices,
      `Start here: ${v.actions[0].title}. ${v.actions[0].text}`,
      'Your full report is attached. The times are estimates from your own numbers, not a promise.',
      'Ismail, Scale with Olaiya',
    ],
  };
}

export function reportText(r: Result, planStart = ''): string {
  const v = buildReport(r, planStart);
  const out: string[] = [`${COPY.brand} · ${COPY.toolName}`, formatCompleted(r.completedAt)];
  if (r.sample) out.push(COPY.sampleLabel);
  const section = (title: string, lines: string[]) => { if (lines.length) out.push('', title.toUpperCase(), ...lines); };
  section(v.headline, [v.lead, ...v.notices]);
  jobsText(v, section);
  section('What to do first', v.actions.flatMap((a, n) => [`${n + 1}. ${a.title}`, `   ${a.text}`, `   What to count: ${a.measure}`]));
  section('Your next 30 days', [...v.plan.map((p) => `${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}. ${p.text}`), ...v.planNotes]);
  section('What this covers', v.scope);
  section('What we assumed', v.assumptions);
  section('How we worked this out', v.derivation);
  for (const group of v.inputs) section(group.title, group.list.map((a) => `${a.question} ${a.answer}`));
  return out.join('\n');
}

export function jobsText(v: ReportView, section: (title: string, lines: string[]) => void): void {
  section('Your jobs side by side', v.cards.flatMap((c) => [`${c.place}: ${c.title}. ${c.status}.`, ...c.rows.map((l) => `   ${l.label}: ${l.value}`), ...c.why.map((w) => `   Why: ${w}`)]));
  if (v.selected) {
    section(`Minutes each week: ${v.selected.title}`, v.selected.bars.map((b) => `${b.label}: ${b.value} (${b.detail.toLowerCase()})`));
    section(`Safety checks: ${v.selected.passed} of 10 done`, [v.selected.stage, ...v.selected.open.map((o) => `- ${o.topic}: ${o.text}`)]);
  }
  section('Your one-page plan', v.brief.map((b) => `${b.label}: ${b.value}`));
  if (v.selected) section('What to write down during the test', TRIAL_COLUMNS.map(([name, note]) => `- ${name}: ${note}`));
}
