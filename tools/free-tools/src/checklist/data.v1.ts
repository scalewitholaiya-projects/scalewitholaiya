// Everything the checklist says before a result. Rules live in model.ts.
import { emptyEntry, emptyJob } from './model.ts';
import type { CheckAnswer, Entry, Job, ReasonId } from './model.ts';

export const COPY_VERSION = '1.0';

export const COPY = {
  brand: 'Scale with Olaiya',
  toolName: 'Time back checklist',
  headline: ['Which job is', 'eating your week?'],
  intro: 'Some jobs you do again and again. Pick up to three. You’ll see which one to hand over to a simple system first, and how much time you could get back.',
  start: 'Find my job',
  sample: 'See an example first',
  reassurance: 'It’s free. Tell us your name and email, then see your full result. This page doesn’t save your answers, so save your result before you close it.',
  refreshWarning: 'If you refresh or close this page, your answers are cleared.',
  sampleLabel: 'This is a made-up example. It is not a real business.',
  system: 'A “system” here means a tool that does the first draft for you. A person still checks it before it goes anywhere.',
  inviteHeading: 'Want Ismail to look at this job with you?',
  inviteBody: 'Bring one job you do again and again. In 20 minutes, you and Ismail look at who does what, and agree a safe first test.',
  inviteRequest: 'Hi Ismail, I’ve just used your time back checklist. Could we spend 20 minutes on one job I do again and again, and a safe way to test it? I’ll leave out customer details.',
  diy: 'Happy to do it yourself? Save your result, start with the first step, and check it again on day 7.',
  paidStep: 'We build a system for one job, plan for when things go wrong, test it, and look at the results with you. Or we teach your whole team in a workshop. This part is paid. You only hear about it if you ask.',
};

export const GOAL = {
  question: 'What would help you most right now?',
  options: [
    { value: 'faster', label: 'Replying to people faster' },
    { value: 'rework', label: 'Fixing fewer mistakes' },
    { value: 'time', label: 'Getting some time back' },
    { value: 'steady', label: 'Doing good work every time' },
  ],
} as const;

export interface Task { id: string; group: string; title: string; trigger: string; output: string; pause: string }

const list = (group: string, letter: string, rows: [string, string, string, string][]): Task[] =>
  rows.map(([title, trigger, output, pause], i) => ({ id: `${letter}${i + 1}`, group, title, trigger, output, pause }));

/** The brief's 24 tasks, in its order and in plain words. */
export const TASKS: readonly Task[] = [
  ...list('Getting noticed', 'm', [
    ['Group the questions customers keep asking', 'New questions come in, with names removed', 'A draft of three things to post about', 'It says something you can’t prove'],
    ['Turn one long post into short ones', 'You approve an article or video', 'A draft short post', 'You don’t have permission to use part of it'],
    ['Sum up how an advert did', 'An advert ends', 'A draft comparing where people came from', 'You can’t tell where some people came from'],
    ['Note how each person found you', 'Someone new asks about buying', 'A suggested answer, like “Instagram” or “a friend”', 'Two answers could both be right'],
  ]),
  ...list('Sales', 's', [
    ['Add new people to your list', 'Someone new fills in your form', 'A draft entry for your list', 'They may already be on the list'],
    ['Write the first reply', 'A new question arrives', 'A draft reply, using answers you’ve approved', 'The price isn’t clear'],
    ['Spot prices you sent that got no answer', 'The day to follow up passes', 'A reminder to you, not a message to them', 'The customer has already replied'],
    ['Sum up a long chat', 'A conversation ends', 'A short draft note, and what to do next', 'It has private details in it'],
  ]),
  ...list('Customer support', 'c', [
    ['Answer the same common questions', 'Someone asks a question you know well', 'A draft answer from your written rules', 'You haven’t checked the rule is still right'],
    ['Send a problem to the right person', 'A new problem comes in', 'A suggested person to handle it', 'The complaint is urgent'],
    ['Tell customers what’s happening', 'The work reaches a new stage', 'A draft update, with facts only', 'Two places say different things'],
    ['Read through customer feedback', 'Feedback arrives', 'The points people keep making, grouped together', 'It blames someone personally'],
  ]),
  ...list('Getting work done', 'o', [
    ['Make a to-do list for each order', 'An order is confirmed', 'Draft steps with dates', 'The customer wants something unusual'],
    ['Check if a date or item is free', 'Someone asks for a date or item', 'A few options you have checked', 'Two calendars disagree'],
    ['Check every order was sent', 'An order goes out', 'A list of items that don’t match', 'Only part of the order was sent'],
    ['Write notes for whoever is next', 'A shift or working day ends', 'A draft list of unfinished work', 'Nobody is named to take over'],
  ]),
  ...list('Paperwork', 'a', [
    ['Write up meeting notes', 'You have a written record people agreed to', 'A draft list of who does what', 'Someone didn’t agree to be recorded'],
    ['File documents', 'A new file arrives', 'A suggested folder and name', 'The file is private'],
    ['Check bills for mistakes', 'A new bill arrives', 'A draft list of things that look wrong', 'The bank details have changed'],
    ['Get welcome papers ready', 'You start work with a new customer', 'A draft welcome checklist', 'The signed agreement is missing'],
  ]),
  ...list('Checking your numbers', 'r', [
    ['Put together your weekly numbers', 'The week ends', 'A draft note on what went up or down', 'You don’t know what a number is out of'],
    ['Track how long jobs take', 'A job is finished', 'The time from start to finish', 'A start or finish time is missing'],
    ['Find gaps in your records', 'A new batch of records comes in', 'A list of empty boxes', 'Two records share the same number'],
    ['Chase jobs that are still open', 'You do your daily check', 'A list of jobs that are late', 'A finished job is still on the list'],
  ]),
];
export const OWN_GROUP = 'Something else';
export const GROUPS = [...new Set(TASKS.map((t) => t.group)), OWN_GROUP];

export const OWN_FIELDS = [
  { key: 'title', name: 'own-title', icon: 'O1', question: 'What is the job?', help: 'For example: “Order more stock”.' },
  { key: 'trigger', name: 'own-trigger', icon: 'S2', question: 'What makes you start it?', help: 'For example: “A shelf is nearly empty”.' },
  { key: 'output', name: 'own-output', icon: 'M2', question: 'What could a system draft for you?', help: 'For example: “A draft order for me to check”.' },
  { key: 'pause', name: 'own-pause', icon: 'A4', question: 'When must it stop and ask you?', help: 'For example: “The price has gone up”.' },
] as const;

export function findTask(e: Entry, id: string): Task {
  if (id !== 'own') return TASKS.find((t) => t.id === id)!;
  const o = e.own;
  return { id, group: OWN_GROUP, title: o.title.trim(), trigger: o.trigger.trim(), output: o.output.trim(), pause: o.pause.trim() };
}

export const NUMBERS = [
  { key: 'F', icon: 'O4', question: 'How many times do you do this in a normal week?', help: 'Count one for each customer, order or file. Type 0 if you don’t do it.', unit: 'times a week' },
  { key: 'T', icon: 'D3', question: 'How many minutes does it take each time?', help: 'Only count the minutes you spend working on it, not waiting.', unit: 'minutes' },
  { key: 'R', icon: 'A3', question: 'If a system did the first draft, how many minutes would you still spend each time?', help: 'Count reading it, checking it and fixing mistakes.', unit: 'minutes' },
  { key: 'W', icon: 'C3', question: 'How many minutes a week would you spend looking after the system?', help: 'For example, updating its answers or fixing it when it breaks.', unit: 'minutes a week' },
] as const;

export const CHOICES = [
  { key: 'p', icon: 'S1', question: 'Do you follow the same steps each time?', help: '', options: [
    { value: '2', label: 'Yes, the same clear steps' }, { value: '1', label: 'Mostly, with a few surprises' }, { value: '0', label: 'No, every time is different' }] },
  { key: 'd', icon: 'O1', question: 'Are the details you need complete and correct?', help: 'For example, the name, the order and the date.', options: [
    { value: '2', label: 'Yes, and I’ve checked them' }, { value: '1', label: 'Usually, but they need tidying' }, { value: '0', label: 'Often missing or wrong' }] },
  { key: 'u', icon: 'C2', question: 'If the system made a mistake, how easy would it be to fix?', help: '', options: [
    { value: '2', label: 'Easy', note: 'nobody outside would notice' }, { value: '1', label: 'A person would catch it before it goes out' }, { value: '0', label: 'Hard, costly or impossible to undo' }] },
  { key: 'sensitive', icon: 'A1', question: 'Does this job involve anything risky?', help: 'That means moving money, private details, safety, people’s rights, professional advice, or decisions you can’t take back.', options: [
    { value: 'no', label: 'No, none of those' }, { value: 'unsure', label: 'I’m not sure' }, { value: 'yes', label: 'Yes' }] },
  { key: 'approved', icon: 'D2', question: 'Are you allowed to use the details this job needs?', help: 'For example, customers know how you use what they send you.', options: [
    { value: 'yes', label: 'Yes' }, { value: 'unsure', label: 'I’m not sure' }, { value: 'no', label: 'No' }] },
  { key: 'timing', icon: 'D4', question: 'Where did your minutes come from?', help: '', options: [
    { value: 'measured', label: 'I timed the job' }, { value: 'mixed', label: 'I timed some and guessed some' }, { value: 'estimate', label: 'My best guess' }] },
] as const;

export interface Check { topic: string; question: string; help: string; action: string }
/** The ten safeguards, in the brief's order. */
export const CHECKS: readonly Check[] = [
  { topic: 'Someone in charge', question: 'Is one person in charge of this job, even when something goes wrong?', help: 'If you work alone, that’s you.', action: 'Write down one name. It can be yours.' },
  { topic: 'Real times', question: 'Have you timed this job and counted how often you do it?', help: 'With a clock, not from memory.', action: 'Time the next five, then update your numbers here.' },
  { topic: 'A clear start and finish', question: 'Can you say exactly what starts this job, and how you know it’s finished?', help: '“It starts when a message arrives. It ends when they have an answer.”', action: 'Write one sentence for when it starts and one for when it ends.' },
  { topic: 'Only the details it needs', question: 'Have you listed the few details this job needs, and left out the rest?', help: 'To answer “Are you open on Sunday?” you don’t need a phone number.', action: 'Cross out every detail the job doesn’t need. Check you’re allowed to use the rest.' },
  { topic: 'Written rules', question: 'Have you written down what the system may say and do, and what it must not?', help: '“It can share opening hours. It can’t offer a discount.”', action: 'Write down the answers you approve, and what it must never say or do.' },
  { topic: 'A way to stop it', question: 'Can someone stop the system and carry on by hand?', help: 'They know where the off switch is, and have used it.', action: 'Choose who takes over, then practise stopping it once.' },
  { topic: 'Three practice runs', question: 'Have you tried a normal case, the same case twice, and someone who changes their mind?', help: 'Use made-up people. If nobody can change their mind in this job, try the first two.', action: 'Use made-up people. Try a normal case, the same case twice, and someone who changes their mind.' },
  { topic: 'A warning when it fails', question: 'If a step fails, does someone find out, without the job being done twice?', help: 'For example, you get a message saying “This one didn’t go through”.', action: 'Make one step fail on purpose. Check that someone is told and nothing is repeated.' },
  { topic: 'Ten checked by a person', question: 'Has a person checked ten drafts against how you’d do it by hand?', help: 'Look for wrong prices, wrong names and missing details.', action: 'Check ten drafts. Fix what’s wrong, then check ten more before you use it.' },
  { topic: 'A look back after seven days', question: 'After a seven-day trial, have you compared the time and the mistakes?', help: 'This one comes last. It’s normal to say “No” today.', action: 'After the first week with a person watching, compare the minutes and the mistakes.' },
];
export const CHECK_OPTIONS = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unsure', label: 'I’m not sure' }];

export const REASONS: Record<ReasonId, { why: string; title: string; text: string; measure: string }> = {
  sensitive: { why: 'It may involve money, private details, safety, or something you can’t take back.', title: 'Keep a person in charge of this job', text: 'Ask someone who knows the rules to look at it first. Until then, only practise with made-up examples.', measure: 'Risky steps you have written down' },
  approval: { why: 'You may not be allowed to use the details it needs.', title: 'Find out what you’re allowed to use', text: 'Ask whoever is responsible for those details. Until they say yes, use made-up ones only.', measure: 'Details you have a clear yes for' },
  undo: { why: 'A mistake would be hard or impossible to undo.', title: 'Add a check before anything goes out', text: 'Make sure a person reads it before it leaves. Then come back and answer that question again.', measure: 'Mistakes caught before they went out' },
  timing: { why: 'Some of its numbers are missing.', title: 'Time the next five', text: 'Write down how many minutes each one takes, checking included. Count how often the job comes up in a week. Then fill in the empty boxes.', measure: 'Minutes for each of the five' },
  never: { why: 'You don’t do it in a normal week, so there’s no time to get back.', title: 'Leave this one for now', text: 'Pick a job you do every week instead.', measure: 'Times you do the job in a week' },
  nogain: { why: 'With these numbers, a system would take as much time as it saves, or more.', title: 'Keep doing it by hand, but make it simpler', text: 'Cut one step you don’t need, then time the job again.', measure: 'Minutes for each one' },
  steps: { why: 'It’s different every time, so there are no clear steps to hand over.', title: 'Write down the steps', text: 'Next time you do it, write each step as you go. Do it the same way five times.', measure: 'Times you had to leave the steps' },
  details: { why: 'The details it needs are often missing or wrong.', title: 'Clean up the details first', text: 'Check ten records. Fix what’s missing before any system uses them.', measure: 'Records with something missing, out of ten' },
};

export const TRIAL_COLUMNS = [
  ['Date', 'The day you did it'],
  ['Example number', 'A number, never a customer’s name'],
  ['Minutes by hand', 'How long it takes the usual way'],
  ['Minutes with help', 'How long it took with the draft, checking included'],
  ['Needed fixing', 'Yes or no. Count these as well as the minutes'],
  ['What was wrong', 'A few words, like “old price”'],
  ['Who checked it', 'The person who read it'],
] as const;

const job = (F: string, T: string, R: string, W: string, more: Partial<Job>): Job => ({ ...emptyJob(), F, T, R, W, p: '2', d: '2', u: '1', sensitive: 'no', approved: 'yes', timing: 'measured', ...more });

/** The brief's example, plus one job to practise and one a person should keep. */
export function sampleEntry(): Entry {
  const e: Entry = { ...emptyEntry(), goal: 'time', picked: ['c1', 's3', 'a3'], jobs: {
    c1: job('40', '6', '2', '20', {}),
    s3: job('10', '5', '2', '10', { p: '1', timing: 'mixed' }),
    a3: job('12', '10', '4', '15', { sensitive: 'yes', u: '0' }),
  } };
  e.checks.c1 = (['yes', 'yes', 'yes', 'yes', 'yes', 'no', 'unsure', 'unsure', 'no', 'no'] satisfies CheckAnswer[]);
  return e;
}
