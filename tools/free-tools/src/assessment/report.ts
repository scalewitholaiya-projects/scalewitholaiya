// Turns a result into sentences. The screen, the saved PDF and the plain-text
// copy share this, so they cannot disagree. Pure: dates come in as arguments.
import { AREA_INFO, COPY, COPY_VERSION, PROFILE_QUESTIONS, QUESTIONS, TOOLS, answerLabel } from './data.v1.ts';
import type { Answer, Area } from './data.v1.ts';
import { formatPercent, wording } from './scoring.ts';
import type { Result } from './scoring.ts';
import { dates, formatCompleted, parseDate } from '../dates.ts';
import { say } from '../side.ts';

export { formatCompleted, localTimestamp, parseDate } from '../dates.ts';

export interface ReportView {
  headline: string;
  lead: string;
  scope: string[];
  score: { value: string; band: string; lines: string[] };
  areas: { area: Area; label: string; percent: number | null; value: string; detail: string }[];
  safety: { heading: string; intro: string; items: { topic: string; text: string }[] } | null;
  strongest: string | null;
  actions: { id: string; area: Area | null; title: string; text: string; owner: string; measure: string; day7: string }[];
  toVerify: string[];
  check: string | null;
  checklist: string | null;
  prompts: string | null;
  experiment: { heading: string; text: string; note: string } | null;
  plan: { days: string; dates: string; title: string; text: string }[];
  planNotes: string[];
  derivation: string[];
  inputs: { id: string; topic: string; question: string; code: Answer; answer: string }[];
  profile: { question: string; answer: string }[];
}

const topicOf = (id: string) => QUESTIONS.find((q) => q.id === id)!.topic;
const topics = (ids: string[], max = Infinity) =>
  ids.slice(0, max).map(topicOf).join('; ') + (ids.length > max ? `; and ${ids.length - max} more` : '');

function headline(r: Result): [string, string] {
  if (r.allInapplicable) {
    return ['Let’s check what applies to you', say('You said none of the questions fit your business, so there is nothing to score yet. List the jobs you do, then try the questions again.')];
  }
  const first = r.actions[0];
  if (r.derived.overall === null) {
    const ids = r.derived.unresolved;
    const reason = ids.length
      ? `You weren’t sure about: ${topics(ids, 3)}. That is worth knowing.`
      : say('Too few parts of the check fit your business to give one fair score. You can still see each part below.');
    return ['We need a few more answers', `${reason} Start here: ${first.text}`];
  }
  if (r.safety.hold) {
    return ['First, keep a person in control', `Before you let any system reply, send or decide by itself, sort out the safety points below. Start here: ${first.text}`];
  }
  if (first.id === 'S1') {
    const [one, ten] = r.input.profile.sells === 'products' ? ['order', 'orders'] : ['enquiry', 'enquiries'];
    return [`Put every ${one} in one list`, `For the next ten ${ten}, check how often the same one appears twice. Once you trust the list, start timing how fast you reply.`];
  }
  if (first.kind === 'stress') return ['The basics are in place. Now test them', first.text];
  return [`Start here: ${first.topic}`, first.text];
}

export function buildReport(r: Result, planStart = ''): ReportView {
  const { derived: d, input } = r;
  const { workers } = input.profile;
  const [head, lead] = headline(r);
  const start = parseDate(planStart);
  const areaLine = (a: Result['derived']['areas'][number]) => {
    const coverage = `${a.answered} of ${a.applicable} questions scored`;
    if (a.status === 'outside') return { value: 'Doesn’t apply', detail: 'You said none of these questions fit' };
    if (a.status === 'insufficient') return { value: 'Not enough answers yet', detail: coverage };
    return { value: formatPercent(a.percent!), detail: `${a.points} of ${a.maxPoints} points, ${coverage}` };
  };
  const valid = d.areas.filter((a) => a.status === 'scored');
  const coverage = d.applicable
    ? `${d.answered} of the ${d.applicable} questions that apply have a scored answer (${formatPercent((100 * d.answered) / d.applicable)}).`
    : 'No questions applied.';
  const first = r.actions[0];
  const strongest = d.strongest ? d.areas.find((a) => a.area === d.strongest)! : null;
  const commercial = r.actions.some((a) => a.area === 'Sales' || a.area === 'Marketing');

  return {
    headline: head,
    lead,
    scope: [
      say('It covers the last 30 days, or your last ten customers.'),
      `${d.areas.filter((a) => a.status !== 'outside').length} of 6 parts of the ${say('business')} apply. ${d.validAreas} of 6 have a score.`,
      ...(r.exclusions.length ? [`Left out because you said they don’t apply: ${topics(r.exclusions)}.`] : []),
      COPY.selfReport,
    ],
    score: d.overall === null
      ? {
          value: r.allInapplicable ? 'Nothing to score yet' : 'Not enough answers yet',
          band: 'No overall score this time',
          lines: r.allInapplicable ? [coverage] : [
            coverage,
            `For one overall score, at least 4 parts need a score (you have ${d.validAreas}), and at least 70% of the questions that apply need a scored answer.`,
          ],
        }
      : {
          value: formatPercent(d.overall),
          band: d.bandHeld ? 'Sort out the safety points before your next step' : d.band!,
          lines: [COPY.scoreMeaning, COPY.bandNote, coverage],
        },
    areas: d.areas.map((a) => ({ area: a.area, label: AREA_INFO[a.area].label, percent: a.percent, ...areaLine(a) })),
    safety: r.safety.hold
      ? {
          heading: 'Keep a person in control for now',
          intro: 'Don’t let any system reply, send or decide by itself until these are sorted. Practise with made-up examples only. This applies whatever your score is.',
          items: r.safety.items.map((i) => ({ topic: topicOf(i.id), text: i.text })),
        }
      : null,
    strongest: !strongest ? null
      : strongest.points === 0 ? 'Every part scored 0.0%, so any one fix will be a real step forward.'
      : `${AREA_INFO[strongest.area].label}, at ${formatPercent(strongest.percent!)}.${d.strengths.length ? ` Keep doing these: ${topics(d.strengths, 6)}.` : ''}`,
    actions: r.actions.map(({ id, area, topic, text, owner, measure, day7 }) => ({ id, area, title: topic, text, owner, measure, day7 })),
    toVerify: r.allInapplicable ? [] : d.unresolved.map(topicOf),
    check: commercial ? TOOLS.check : null,
    checklist: r.actions.some((a) => a.area === 'Operations' || a.id === 'D3') ? TOOLS.checklist : null,
    prompts: r.experiment ? TOOLS.prompts : null,
    experiment: !r.experiment ? null : {
      heading: r.safety.hold ? 'A safe way to practise with AI' : 'One way AI could help you here',
      text: r.experiment.text,
      note: `${r.safety.hold ? 'Use made-up examples only until the safety points are sorted.' : 'Read everything it writes before you use it.'} ${COPY.humanDecisions}`,
    },
    plan: r.allInapplicable ? [] : [
      { days: 'Days 1 to 7', dates: dates(start, 1, 7), title: 'See where you are', text: `Write down your starting number (${first.measure}). ${workers === 'solo' ? 'Note' : 'Decide who is in charge, and note'} anything unusual that happens.` },
      { days: 'Days 8 to 14', dates: dates(start, 8, 14), title: 'Fix it by hand', text: first.text },
      { days: 'Days 15 to 21', dates: dates(start, 15, 21), title: 'Try a little help', text: 'Test one message or reminder written by AI on ten made-up cases. A person checks every one.' },
      { days: 'Days 22 to 30', dates: dates(start, 22, 30), title: 'Compare', text: 'Count the same thing again over a similar number of days. Better? Keep it. Not better? Change it or stop.' },
    ],
    planNotes: r.allInapplicable ? [] : [
      'Stop straight away if a message goes to the wrong person, makes a wrong promise, or reaches someone who didn’t agree to it.',
      say('Only a few customers this month? Keep counting for longer, and use plain numbers like “3 out of 7”.'),
    ],
    derivation: [
      'Each answer earns points: “No” is 0, “Sometimes” is 1, “Most of the time” is 2 and “Every time” is 3.',
      '“I’m not sure” is never counted as zero. “Doesn’t apply” is left out.',
      ...d.areas.map((a) => `${AREA_INFO[a.area].label}: ${areaLine(a).value} (${areaLine(a).detail}).`),
      d.overall === null ? 'Overall: not worked out, because there were too few scored answers.'
        : `Overall: (${valid.map((a) => a.percent!.toFixed(1)).join(' + ')}) ÷ ${d.validAreas} = ${formatPercent(d.overall)}.`,
      'What comes first: safety points, then your lowest answers. If two are equal, the part you chose as most stressful goes first, then the part with the lowest score.',
      `Scoring rules ${r.rulesVersion}, wording ${COPY_VERSION}.`,
    ],
    inputs: QUESTIONS.map((q) => ({
      id: q.id,
      topic: q.topic,
      question: wording(q, input.profile).question,
      code: input.answers[q.id],
      answer: answerLabel(input.answers[q.id], workers),
    })),
    profile: PROFILE_QUESTIONS.map((p) => ({ question: p.question, answer: profileLabel(p.key, input.profile[p.key]) })),
  };
}

/** The email a visitor asks for. Written here, sent only once an email service is connected. */
export function resultEmail(r: Result, firstName: string): { subject: string; lines: string[] } {
  const v = buildReport(r);
  return {
    subject: `${firstName}, here is the first thing to fix`,
    lines: [
      `Hi ${firstName},`,
      'Thank you for doing the business check. Here is your result, so you don’t lose it.',
      `${v.headline}. ${v.lead}`,
      `Your score: ${v.score.value}`,
      ...v.actions.map((a, i) => `${i + 1}. ${a.title}: ${a.text}`),
      'Your full report is attached. Start with number 1 and leave the rest for now.',
      'Ismail, Scale with Olaiya',
    ],
  };
}

export function profileLabel(key: string, value: string | undefined): string {
  const options = PROFILE_QUESTIONS.find((p) => p.key === key)!.options as readonly { value: string; label: string }[];
  return options.find((o) => o.value === value)!.label;
}

export function reportText(r: Result, planStart = ''): string {
  const v = buildReport(r, planStart);
  const out: string[] = [];
  const section = (title: string, lines: string[]) => { if (lines.length) out.push('', title.toUpperCase(), ...lines); };
  out.push(`${COPY.brand} · ${COPY.toolName}`, formatCompleted(r.completedAt));
  if (r.sample) out.push(COPY.sampleLabel);
  section(v.headline, [v.lead]);
  section('What this result covers', v.scope);
  section('Overall score', [v.score.value, v.score.band, ...v.score.lines]);
  section(say('The six parts of your business'), v.areas.map((a) => `${a.label}: ${a.value} (${a.detail})`));
  if (v.safety) section(v.safety.heading, [v.safety.intro, ...v.safety.items.map((i) => `- ${i.topic}: ${i.text}`)]);
  if (v.strongest) section('What you already do best', [v.strongest]);
  section('What to fix first', v.actions.flatMap((a, i) => [
    `${i + 1}. ${a.title}`, `   ${a.text}`, `   Who: ${a.owner}`, `   What to count: ${a.measure}`, `   On day 7: ${a.day7}`,
  ]));
  section('Find out about these', v.toVerify.map((t) => `- ${t}`));
  if (v.experiment) section(v.experiment.heading, [v.experiment.text, v.experiment.note]);
  section('Your next 30 days', [...v.plan.map((p) => `${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}. ${p.text}`), ...v.planNotes]);
  section('How we worked this out', v.derivation);
  section('Your answers', [
    ...v.profile.map((p) => `${p.question} ${p.answer}`),
    ...v.inputs.map((i) => `${i.question} ${i.answer}`),
  ]);
  return out.join('\n');
}
