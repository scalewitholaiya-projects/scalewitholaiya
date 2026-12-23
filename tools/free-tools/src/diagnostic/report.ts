// Turns the plan into sentences. Screen, PDF, email and plain-text copy all use
// this, so they cannot disagree. Pure: dates come in as arguments.
import { answerLabel, AREA_INFO, QUESTIONS } from '../assessment/data.v1.ts';
import { buildReport as checkReport } from '../assessment/report.ts';
import type { ReportView as CheckView } from '../assessment/report.ts';
import { wording } from '../assessment/scoring.ts';
import { ACTIONS, FIND, monthName } from '../calculator/data.v1.ts';
import { activeFields } from '../calculator/model.ts';
import type { Field } from '../calculator/model.ts';
import { buildReport as moneyReport, fieldAnswer, moneyText } from '../calculator/report.ts';
import type { ReportView as MoneyView } from '../calculator/report.ts';
import { CHECKS, REASONS, findTask } from '../checklist/data.v1.ts';
import { actionView, buildReport as jobsReport, duration, jobsText } from '../checklist/report.ts';
import type { ReportView as JobsView } from '../checklist/report.ts';
import { dates, formatCompleted, parseDate } from '../dates.ts';
import { AIM, COPY, COPY_VERSION, MATCH, OWNER, PERIOD, TIME, promptLink, suggestedTask } from './data.v1.ts';
import type { Entry, Result, Rule, Step } from './model.ts';

export interface StepView { key: string; icon: string; title: string; text: string; because: string; measure: string }
export interface ReportView {
  headline: string; lead: string; why: string; over: string | null;
  /** Kept apart on purpose. */
  numbers: { value: string; label: string }[]; separate: string | null;
  facts: { label: string; value: string }[];
  safety: { heading: string; intro: string; items: { topic: string; text: string }[] } | null;
  steps: StepView[]; stepsNote: string | null;
  check: CheckView; outside: string[]; codes: string[];
  money: MoneyView | null; moneyIntro: string; guesses: string[];
  sheet: { topic: string; value: string; how: string }[];
  jobs: JobsView | null; jobsIntro: string; choice: string | null;
  suggestion: { title: string; group: string; output: string; measure: string };
  prompt: { title: string; href: string } | null;
  owner: string; review: string; nextMeasure: string;
  plan: { days: string; dates: string; title: string; text: string }[]; planNotes: string[];
  assumptions: string[]; derivation: string[];
  inputs: { title: string; list: { question: string; answer: string }[] }[];
}

const pick = (options: readonly { value: string; label: string }[], value: string) => options.find((o) => o.value === value)?.label ?? 'Not answered';
const small = (t: string) => (/^[A-Z][a-z’]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);

export const periodName = (e: Entry) => ({ days: 'The last 30 days', cases: 'Your last ten customers', other: e.periodName.trim() || 'Another time', '': 'Not chosen' })[e.period];
export const ownerName = (e: Entry) => ({ me: 'You', named: e.ownerName.trim(), undecided: 'Nobody yet', '': 'Nobody yet' })[e.owner];

const WHY: Record<Rule, string> = {
  scope: 'You said none of the 24 questions fit your business, so we can’t tell what needs fixing yet.',
  safety: 'Safety comes first. A mistake here could hurt a customer, or their trust in you.',
  owner: 'When nobody is in charge, good plans get forgotten. One name changes that.',
  evidence: 'There are a few things you weren’t sure about. Find those out before you pay for any new tool.',
  numbers: 'You want more people to buy. To see what’s stopping them, you need to know how many ask today, and how many buy.',
  capacity: 'You told us you’re close to full. More customers won’t help if you can’t look after them well.',
  trial: 'With the numbers you gave, the change costs as much as it brings in, or more. So try it for free first.',
  job: 'You’ve picked a job to hand over. This is the next step that job needs.',
  gap: 'This is the biggest gap in what you told us about your business.',
};
/** When the check found no gaps, its first step is a test or a question instead. */
const WHY_CHECK: Partial<Record<string, string>> = {
  verify: 'You’re doing well, but you weren’t sure about this one. Find out before you build on it.',
  improve: 'The basics are in place. This one still slips now and then, so make it steady.',
  stress: 'The basics are in place. It’s better to find a weak spot now than with a real customer.',
};
/** One sentence when an earlier rule beat a later one. */
const OVER: Partial<Record<Rule, string>> = {
  safety: 'You may have good numbers or a job ready to go. They still wait, because safety always comes before money and time.',
  owner: 'There are other things to fix too. They come after this, because each one needs someone to do it.',
  evidence: 'There are other things to work on. They come after this, because guessing could send you the wrong way.',
  numbers: 'Your answers also point to other fixes. We put the numbers first, because more sales is what you asked for.',
  capacity: 'Your answers also point to other fixes. Room for customers comes before finding more of them.',
  trial: 'Your answers also point to other fixes. We put this first so you don’t spend money too early.',
  job: 'Your business check also found some gaps. We put your job first, because you’ve already chosen it and it needs to be safe.',
};

function stepView(step: Step, r: Result, jobs: JobsView | null): StepView {
  const { entry: e } = r;
  if (step.from === 'check') {
    const q = QUESTIONS.find((x) => x.id === step.id);
    const given = q && r.check.input.answers[q.id];
    return {
      key: step.id, icon: step.id, title: step.action.topic, text: step.action.text, measure: step.action.measure,
      because: q ? `We asked: “${wording(q, r.check.input.profile).question}” You said: “${answerLabel(given!, r.check.input.profile.workers)}”.`
        : step.id === 'SCOPE' ? 'You chose “This doesn’t apply” for every question.' : 'Your answers show no gaps in the basics, so the next thing is to test them.',
    };
  }
  if (step.from === 'job') {
    const { icon, title, text, measure } = actionView(step.action, e.jobsEntry, false);
    const a = step.action;
    const name = findTask(e.jobsEntry, a.job).title;
    const answer = { yes: 'Yes', no: 'No', unsure: 'I’m not sure', '': '' };
    const because = a.kind === 'reason' ? `This is about “${name}”. ${REASONS[a.id].why}`
      : a.kind === 'check' ? `This is about “${name}”. We asked: “${CHECKS[a.n].question}” ${r.jobs!.checks[a.n] ? `You said: “${answer[r.jobs!.checks[a.n]]}”.` : 'You haven’t answered yet.'}`
      : `This is about “${name}”. ${jobs!.selected!.passed} of 10 safety checks are done.`;
    return { key: step.id, icon, title, text, because, measure };
  }
  const plan: Record<typeof step.id, Omit<StepView, 'key'>> = {
    owner: { icon: 'D2', title: 'Put one person in charge', text: 'Choose who will look after this plan for the next 30 days, and write their name at the top. If you work alone, that’s you.', because: 'You haven’t decided who will be in charge.', measure: 'One name, written down today' },
    numbers: { icon: 'S1', title: ACTIONS.measure.title, text: 'Pick one month that has finished. Count everyone who asked, everyone you really spoke to and everyone who bought.', because: r.money ? 'Some of your sales numbers are missing or guessed.' : 'You want more people to buy, but we don’t have your sales numbers yet.', measure: ACTIONS.measure.measure },
    capacity: { icon: 'D2', title: ACTIONS.capacity.title, text: 'For one week, count how many sales you can look after well. Then free up some time, stock or help. Don’t pay for more advertising yet.', because: r.money ? `You said you can handle ${fieldAnswer('K', r.money.entry)} extra sales a month.` : '', measure: ACTIONS.capacity.measure },
    trial: { icon: 'A4', title: ACTIONS.trial.title, text: 'Follow up with people yourself for two weeks. See how many more buy before you spend anything.', because: 'With your numbers, the change doesn’t earn back what it costs in the time you chose.', measure: ACTIONS.trial.measure },
    exception: { icon: 'C2', title: 'Test it on purpose', text: 'Make up one tricky case, like the same request arriving twice. See if someone notices. Then compare your minutes and mistakes with before.', because: r.jobs ? `“${findTask(e.jobsEntry, r.jobs.selected!).title}” has passed all ten safety checks, as you answered them.` : '', measure: 'Minutes and mistakes, before and after' },
  };
  return { key: step.id, ...plan[step.id] };
}

const SHEET: Field[] = ['N', 'engaged', 'wins', 'V', 'cost', 'K', 'C', 'S'];

export function buildReport(r: Result, planStart = '', codes = false): ReportView {
  const { entry: e, check } = r;
  const start = parseDate(planStart);
  const held = r.hold.check || r.hold.job;
  const owner = ownerName(e);
  const reviewDate = parseDate(e.review);
  const day = (time: number | null) => dates(time, 1, 1).split(' to ')[0];
  const review = reviewDate !== null ? day(reviewDate) : start !== null ? dates(start, 30, 30).split(' to ')[0] : 'Day 30';

  // One owner and one review date for the whole plan, so the one-page job plan can't say something else.
  let jobs: JobsView | null = null;
  if (r.jobs) {
    const copy = structuredClone(r.jobs);
    if (copy.selected) copy.entry.plans[copy.selected] = { ...copy.entry.plans[copy.selected], owner: e.owner === 'me' ? 'Me' : e.owner === 'named' ? owner : '', review, ...(held ? { inputs: 'Made-up examples only. No real details.' } : {}) };
    jobs = jobsReport(copy, planStart);
    if (r.hold.check && jobs.selected && !['blocked', 'fix'].includes(r.jobs.stage)) jobs.selected.stage = 'Practise with made-up examples only for now. Your business check found safety points to sort out first.';
  }
  const cv = checkReport(check, planStart);
  const m = r.money;
  const mv = m ? moneyReport(m, planStart, codes) : null;
  const money = m?.derived ? mv : null;
  const job = r.jobs?.jobs.find((j) => j.id === r.jobs!.selected) ?? null;

  const steps = r.steps.map((s) => stepView(s, r, jobs));
  const first = steps[0];
  const task = suggestedTask(r.area);
  const jobTitle = job ? findTask(e.jobsEntry, job.id).title : '';
  const list = m ? [...activeFields(m.entry, 'today'), ...activeFields(m.entry, 'change')] : [];

  const items = [
    ...check.safety.items.map((i) => ({ topic: QUESTIONS.find((q) => q.id === i.id)!.topic, text: i.text })),
    ...(r.hold.job ? job!.reasons.filter((x) => ['sensitive', 'approval', 'undo'].includes(x)).map((x) => ({ topic: `${jobTitle}: ${small(REASONS[x].title)}`, text: REASONS[x].text })) : []),
  ];

  const numbers = [
    ...(check.derived.overall === null ? [] : [{ value: cv.score.value, label: 'of your business runs on set steps' }]),
    ...(money ? [money.numbers[1]].map((n) => ({ value: n.value, label: 'could be left for you each month, by your numbers' })) : []),
    ...(job?.eligible ? [{ value: duration(job.weekly!), label: 'could come back each week from one job' }] : []),
  ];

  // Some first steps are done once, so there is nothing to count again on day 30. Watch the work itself instead.
  const once = ['owner', 'signoff', 'SCOPE'].includes(first.key) || first.measure.startsWith('Days until');
  const watch = !once ? first.measure : job ? 'Minutes for each one, and how many needed fixing' : MATCH[r.area].measure;
  const lead = r.steps[0];
  const about = lead.from === 'job' ? findTask(e.jobsEntry, lead.action.job).title : '';
  const gaps = check.actions.some((a) => ['gap', 'verify', 'safeguard'].includes(a.kind));
  const guesses = m ? list.filter((f) => e.guesses[f] && !m.entry.unknown[f]).map((f) => `${FIND[f].topic}: ${fieldAnswer(f, m.entry)}`) : [];
  return {
    headline: r.rule === 'scope' ? 'Let’s find out what applies to you' : `Start here: ${first.title}`,
    lead: about ? `This is for “${about}”. ${first.text}` : first.text,
    why: (r.rule === 'gap' && lead.from === 'check' && WHY_CHECK[lead.action.kind]) || WHY[r.rule],
    over: (r.over && (r.over !== 'gap' || gaps) && OVER[r.rule]) || null, numbers,
    separate: numbers.length < 2 ? null : money && job?.eligible ? `${COPY.separate} ${COPY.notFromJob}` : COPY.separate,
    facts: [
      { label: 'Who is in charge', value: owner },
      { label: 'Time each week', value: pick(TIME.options, e.time) },
      { label: 'What you want most', value: pick(AIM.options, e.aim) },
      { label: 'Number to watch', value: watch },
      { label: 'Look at it again on', value: review },
      { label: 'Your business check covers', value: periodName(e) },
      { label: 'Your sales numbers cover', value: m ? monthName(m.entry.month) : 'Left out for now' },
      { label: 'Your job times cover', value: r.jobs ? 'One normal week' : 'Left out for now' },
    ],
    safety: items.length ? { heading: 'Keep a person in control for now', intro: COPY.practise, items } : null,
    steps,
    stepsNote: e.time === 'under' ? 'You have less than an hour a week, so we kept it to one thing. Finish this before you add another.' : steps.length > 1 ? 'Do them in this order. Leave the next one until the first is done.' : null,
    check: cv, outside: r.outside.map((id) => QUESTIONS.find((q) => q.id === id)!.topic),
    codes: [
      ...r.steps.map((s, i) => `Step ${i + 1}: ${s.from === 'check' ? `business check, ${s.id}` : s.from === 'job' ? `checklist, ${s.action.job}, ${s.id}` : `growth plan, ${s.id}`}.`),
      `Rule used: ${r.rule}${r.over ? `, ahead of ${r.over}` : ''}.`,
      `Part of the business used for suggestions: ${AREA_INFO[r.area].label}.`,
      `Plan rules ${r.rulesVersion}, wording ${COPY_VERSION}. Business check rules ${check.rulesVersion}.${m ? ` Calculator rules ${m.rulesVersion}.` : ''}${r.jobs ? ` Checklist rules ${r.jobs.rulesVersion}.` : ''}`,
    ],
    money, guesses,
    moneyIntro: !money ? (m ? 'Some numbers are missing, so we haven’t guessed what better follow-up is worth. Here is what you have, and how to find the rest.' : 'You left this out, and that’s fine. It doesn’t change your score. When you’re ready, find these numbers for one full month.')
      : `${held ? 'Treat this as an example only until the safety points are sorted. ' : ''}${money.headline}. ${money.lead}`,
    sheet: money ? [] : SHEET.map((f) => {
      // The visitor may have typed shares out of 100 instead of counts, or what they keep instead of the cost.
      const used = ({ engaged: ['engaged', 'E0'], wins: ['wins', 'R0', 'B0'], cost: ['cost', 'M'] } as Partial<Record<Field, Field[]>>)[f]?.find((x) => list.includes(x)) ?? f;
      const known = m && list.includes(used) && !m.entry.unknown[used] && (m.entry.values[used] ?? '').trim();
      return { topic: FIND[used].topic, value: known ? fieldAnswer(used, m.entry) : 'Not known yet', how: FIND[used].how };
    }),
    jobs,
    jobsIntro: !jobs ? 'You haven’t looked at a job to hand over yet. Here is one that fits your answers. It’s only an idea, so pick the job you’d really like to do less often.'
      : !job ? jobs.lead : job.eligible
        ? `With your numbers, handing over “${jobTitle}” could give you back about ${duration(job.weekly!)} a week. That’s after checking the drafts and looking after the system.`
        : `“${jobTitle}” needs a few things sorted out first. Keep doing it by hand for now.`,
    choice: job && job.id !== task.id ? `Your business check pointed to “${task.title}”. You chose “${jobTitle}” instead, so this plan follows your choice.` : null,
    suggestion: { title: task.title, group: task.group, output: task.output, measure: MATCH[r.area].measure },
    prompt: promptLink(r.area),
    owner, review, nextMeasure: watch,
    plan: [
      { days: 'Days 1 to 7', dates: dates(start, 1, 7), title: 'See where you are', text: `Write down your starting number: ${small(watch)}. ${owner === 'Nobody yet' ? 'Choose who is in charge.' : `${owner === 'You' ? 'You’re' : `${owner} is`} in charge.`} Note anything unusual.` },
      { days: 'Days 8 to 14', dates: dates(start, 8, 14), title: 'Fix it by hand', text: first.text },
      { days: 'Days 15 to 21', dates: dates(start, 15, 21), title: 'Try a little help', text: 'Test one draft or reminder on ten made-up examples. A person checks every one.' },
      { days: 'Days 22 to 30', dates: dates(start, 22, 30), title: 'Compare', text: 'Count the same thing again over a similar number of days. Better? Keep it. Not better? Change it or stop.' },
    ],
    planNotes: [COPY.stop, 'Only a few customers this month? Keep counting for longer, and use plain numbers like “3 out of 7”.'],
    assumptions: [
      'Everything here comes from your own answers. Nobody has checked them.',
      'Your score, your money and your time are never added together.',
      ...(m ? ['The money is an estimate, not a promise. It doesn’t come from handing over a job.'] : []),
      ...(jobs ? ['Time back is not money saved. It only helps if you use that time well.'] : []),
      ...(m || jobs ? [] : ['You left out money and time, so this plan makes no guess about either.']),
    ],
    derivation: [
      'What comes first, in this order: safety, one person in charge, enough answers, your sales numbers, room for more customers, the job you chose, then your biggest gap.',
      ...cv.derivation.slice(0, -1).map((l) => l.replace(/^What comes first:/, 'Inside your business check, what comes first:')), ...(money ? money.derivation.slice(0, -1) : []), ...(jobs ? jobs.derivation.slice(0, -1) : []),
    ],
    inputs: [
      { title: 'About you', list: aboutAnswers(e) },
      { title: 'Your business check', list: [...cv.profile, ...cv.inputs.map((i) => ({ question: i.question, answer: i.answer }))] },
      ...(mv ? [{ title: 'Your sales numbers', list: mv.inputs }] : []),
      ...(jobs?.inputs ?? []),
    ],
  };
}

export const aboutAnswers = (e: Entry) => [
  { question: AIM.question, answer: pick(AIM.options, e.aim) },
  { question: PERIOD.question, answer: periodName(e) },
];
export const choiceAnswers = (e: Entry) => [
  { question: OWNER.question, answer: ownerName(e) },
  { question: TIME.question, answer: pick(TIME.options, e.time) },
];

/** The email a visitor asks for. Written here, sent only once an email service is connected. */
export function resultEmail(r: Result, firstName: string): { subject: string; lines: string[] } {
  const v = buildReport(r);
  return {
    subject: `${firstName}, here is your plan for the next 30 days`,
    lines: [
      `Hi ${firstName},`,
      'Thank you for building your growth plan. Here is the short version, so you don’t lose it.',
      `${v.headline}. ${v.lead}`,
      `Why this first: ${v.why}`,
      ...(v.safety ? [`Until this is sorted: ${v.safety.intro}`] : []),
      `Who is in charge: ${v.owner}. Number to watch: ${v.nextMeasure}.`,
      'Your full plan is attached. Do the first step this week and leave the rest for now.',
      'Ismail, Scale with Olaiya',
    ],
  };
}

export function reportText(r: Result, planStart = ''): string {
  const v = buildReport(r, planStart, true);
  const out: string[] = [`${COPY.brand} · ${COPY.toolName}`, formatCompleted(r.completedAt)];
  if (r.sample) out.push(COPY.sampleLabel);
  const section = (title: string, lines: string[]) => { if (lines.length) out.push('', title.toUpperCase(), ...lines); };
  section(v.headline, [v.lead, `Why this first: ${v.why}`, ...(v.over ? [v.over] : [])]);
  section('Your plan at a glance', [...v.facts.map((f) => `${f.label}: ${f.value}`), ...v.numbers.map((n) => `${n.value} ${n.label}`), ...(v.separate ? [v.separate] : []), `When to stop: ${COPY.stop}`]);
  if (v.safety) section(v.safety.heading, [v.safety.intro, ...v.safety.items.map((i) => `- ${i.topic}: ${i.text}`)]);
  section('What to do, in order', [...v.steps.flatMap((s, i) => [`${i + 1}. ${s.title}`, `   ${s.text}`, `   Why: ${s.because}`, `   What to count: ${s.measure}`]), ...(v.stepsNote ? [v.stepsNote] : [])]);
  section('How your business runs today', [`${v.check.score.value}. ${v.check.score.band}`, ...v.check.score.lines, ...v.check.areas.map((a) => `${a.label}: ${a.value} (${a.detail})`)]);
  section('Find out about these', v.check.toVerify.map((t) => `- ${t}`));
  section('You said these don’t apply', v.outside.map((t) => `- ${t}`));
  section('What better follow-up could be worth', [v.moneyIntro, ...(v.money?.notice ? [v.money.notice] : []), ...v.guesses.map((g) => `Your guess: ${g}`), ...v.sheet.map((s) => `- ${s.topic}: ${s.value}. ${s.how}`)]);
  if (v.money) moneyText(v.money, section);
  section('A job to hand over', [v.jobsIntro, ...(v.choice ? [v.choice] : []), ...(v.jobs?.notices ?? []), ...(v.jobs ? [] : [`An idea: ${v.suggestion.title}`, `You’d get: ${v.suggestion.output}`, `What to count: ${v.suggestion.measure}`])]);
  if (v.jobs) jobsText(v.jobs, section);
  section('Your next 30 days', [...v.plan.map((p) => `${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}. ${p.text}`), ...v.planNotes]);
  section('What we assumed', v.assumptions);
  section('How we worked this out', v.derivation);
  section('The codes behind this plan', v.codes);
  for (const g of v.inputs) section(g.title, g.list.map((a) => `${a.question} ${a.answer}`));
  return out.join('\n');
}
