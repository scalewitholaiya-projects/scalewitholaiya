// Turns a finished pack into sentences. Screen, PDF, email and plain-text copy
// all use this, so they cannot disagree. Pure: dates come in as arguments.
import { dates, formatCompleted, parseDate } from '../dates.ts';
import { CHECKS, COPY, COPY_VERSION, QUESTIONS, SAMPLE_REPLY } from './data.v1.ts';
import { bestMatches } from './model.ts';
import type { ActionId, Entry, Result } from './model.ts';

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export interface ReportView {
  headline: string; lead: string; notices: string[];
  numbers: { value: string; label: string }[];
  actions: { icon: string; title: string; text: string; measure: string; checklist: boolean }[];
  /** The visitor's own next step, if they wrote one. */
  next: string;
  items: { id: string; title: string; category: string; prompt: string; template: string; open: string }[];
  reply: string | null;
  checks: { topic: string; text: string }[];
  reuse: string;
  plan: { days: string; dates: string; title: string; text: string }[];
  planNotes: string[];
  scope: string[]; assumptions: string[]; derivation: string[];
  inputs: { question: string; answer: string }[];
}

function answers(e: Entry): ReportView['inputs'] {
  const pick = (key: 'category' | 'format' | 'often' | 'risky') => ({ question: QUESTIONS[key].question, answer: (QUESTIONS[key].options as readonly { value: string; label: string }[]).find((o) => o.value === e[key])?.label ?? 'Not answered' });
  return [pick('category'), { question: QUESTIONS.words.question, answer: e.words.trim() || 'Not answered' }, pick('format'), pick('often'), pick('risky')];
}

export function buildReport(r: Result, planStart = ''): ReportView {
  const { entry: e } = r;
  const start = parseDate(planStart);
  const on = (day: number) => dates(start, day, day).split(' to ')[0];
  const first = r.items[0].title;
  const views: Record<ActionId, Omit<ReportView['actions'][number], 'checklist'>> = {
    fill: { icon: 'O1', title: 'Fill in the empty spaces', text: `Look for the square brackets. ${r.open === 1 ? 'There is 1 left' : `There are ${r.open} left`}. Only use the prompt? Then the template’s spaces can wait.`, measure: 'Empty spaces left' },
    try: {
      icon: 'A3', title: r.careful ? 'Practise with made-up details' : 'Try the first one today',
      text: r.careful ? `Start with “${first}”. ${COPY.caution}` : `Copy “${first}” into your AI tool, or fill in the template yourself. Read every word before you use it.`,
      measure: 'Minutes it took, and what you had to fix',
    },
    system: { icon: 'O4', title: 'See if a system could do the first draft', text: `You need this every ${e.often === 'daily' ? 'day' : 'week'}. Our free time back checklist shows if it’s worth handing over, and what to check first.`, measure: 'Times you needed it this week' },
    keep: { icon: 'C1', title: 'Keep the version that worked', text: 'Save your finished wording next to the prompt. If you ever need it again, you won’t start from nothing.', measure: 'Changes you made before you used it' },
    count: { icon: 'S1', title: 'Count how often you need it', text: 'Put a mark on paper each time you write something like this. After a week, you’ll know if it’s worth making easier.', measure: 'Times you needed it this week' },
  };
  const weekly = [1, 8, 15, 22].map(on);
  const reuse = {
    once: 'You said you need this just once. Save your pack anyway, so it’s there if you need it again.',
    weekly: `Use it once a week${start === null ? '' : `: ${weekly.slice(0, 3).join(', ')} and ${weekly[3]}`}. Each time, write down which detail you had to correct.`,
    daily: `Use it each working day. ${start === null ? 'After seven days' : `On ${on(7)}`}, look at which detail you kept correcting, and fix the wording once.`,
  }[e.often] ?? 'You’re not sure how often you’ll need this. Count for a week, then decide.';
  const matches = bestMatches(e);

  return {
    headline: e.task.trim() ? `Your pack: ${e.task.trim()}` : 'Your pack is ready',
    lead: `You have ${count(r.items.length, 'ready-made prompt')}, ${r.items.length === 1 ? 'with a template' : 'each with a template'} you can fill in yourself. Read everything before you use it.`,
    notices: r.careful ? [COPY.caution] : [],
    numbers: [
      { value: String(r.items.length), label: r.items.length === 1 ? 'prompt in your pack' : 'prompts in your pack' },
      { value: String(r.open), label: r.open === 1 ? 'space left to fill in' : 'spaces left to fill in' },
    ],
    actions: r.actions.map((id) => ({ ...views[id], checklist: id === 'system' })),
    next: e.next.trim(),
    items: r.items.map((i) => {
      const open = [...new Set([...i.open.prompt, ...i.open.template])];
      return { id: i.id, title: i.title, category: i.category, prompt: i.prompt, template: i.template, open: open.length ? `Still to fill in: ${open.join('; ')}.` : '' };
    }),
    reply: r.sample ? SAMPLE_REPLY : null,
    checks: CHECKS,
    reuse,
    plan: e.often === 'once' ? [] : [
      { days: 'Days 1 to 7', dates: dates(start, 1, 7), title: 'See where you are', text: 'Write it the way you do today. Count how often you need it and how long it takes. Note who does it, and anything unusual.' },
      { days: 'Days 8 to 14', dates: dates(start, 8, 14), title: 'Use the template by hand', text: 'Fill in the template yourself each time. Keep the wording that works best.' },
      { days: 'Days 15 to 21', dates: dates(start, 15, 21), title: 'Practise with AI', text: 'Try the prompt on ten made-up examples. A person checks every answer.' },
      { days: 'Days 22 to 30', dates: dates(start, 22, 30), title: 'Compare', text: 'Count the same things again over a similar number of days. Better? Keep going. Not better? Change it or stop.' },
    ],
    planNotes: [
      'Stop straight away if something goes to the wrong person, makes a wrong promise, or reaches someone who didn’t agree to it.',
      'Only need it a few times a month? Keep counting for longer, and use plain numbers like “3 out of 7”.',
    ],
    scope: [
      `Your pack holds ${count(r.items.length, 'prompt')}: ${r.items.map((i) => `${i.title} (${i.id})`).join('; ')}.`,
      'This page doesn’t use AI and doesn’t send anything. You do the copying.',
    ],
    assumptions: [
      'We used what you typed as it is. Nobody has checked it.',
      'AI tools can make mistakes, even with a good prompt.',
      'Every prompt starts with the same safety words, so the AI tool sticks to your facts and asks when something is missing.',
    ],
    derivation: [
      ...(matches.length ? matches.map((m) => `${m.card.title}: ${m.points} points. ${m.reasons.join('. ')}.`) : ['You chose from the full list, so there was nothing to match.']),
      'Matching gives 4 points for the part of your business, 2 for each of your words it mentions (6 at most), and 2 for the kind of help. Little words like “the” don’t count.',
      'Points only help you find a prompt. They say nothing about your business.',
      `Matching rules ${r.rulesVersion}, wording ${COPY_VERSION}.`,
    ],
    inputs: answers(e),
  };
}

export function resultEmail(r: Result, firstName: string): { subject: string; lines: string[] } {
  const v = buildReport(r);
  return {
    subject: `${firstName}, here are your ready-made prompts`,
    lines: [
      `Hi ${firstName},`,
      'Thank you for using the ready-made prompts. Here is your pack, so you don’t lose it.',
      `In your pack: ${v.items.map((i) => i.title).join('; ')}.`,
      ...v.notices,
      `Start here: ${v.actions[0].title}. ${v.actions[0].text}`,
      'Your full pack is attached. Read everything before you use it.',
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
  section('What to do first', v.actions.flatMap((a, n) => [`${n + 1}. ${a.title}`, `   ${a.text}`, `   What to count: ${a.measure}`]));
  section('Your own next step', v.next ? [v.next] : []);
  for (const i of v.items) section(`${i.id}: ${i.title}`, ['The prompt:', i.prompt, '', 'The template:', i.template, ...(i.open ? ['', i.open] : [])]);
  section('What an AI tool might write back (made up)', v.reply ? [v.reply] : []);
  section('Check before you send', v.checks.map((c) => `- ${c.topic}: ${c.text}`));
  section('When to use it again', [v.reuse]);
  if (v.plan.length) section('Your next 30 days', [...v.plan.map((p) => `${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}. ${p.text}`), ...v.planNotes]);
  section('What this covers', v.scope);
  section('What we assumed', v.assumptions);
  section('How we matched your answers', v.derivation);
  section('Your answers', v.inputs.map((a) => `${a.question} ${a.answer}`));
  return out.join('\n');
}
