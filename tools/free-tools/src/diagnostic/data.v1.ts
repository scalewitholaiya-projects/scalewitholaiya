// Everything the growth plan says before a result. Rules live in model.ts.
import { SAMPLE, TOOLS } from '../assessment/data.v1.ts';
import type { Area } from '../assessment/data.v1.ts';
import { answersFromString } from '../assessment/scoring.ts';
import { sampleEntry as sampleMoney } from '../calculator/data.v1.ts';
import { TASKS, sampleEntry as sampleJobs } from '../checklist/data.v1.ts';
import { CARDS } from '../prompts/data.v1.ts';
import { emptyEntry } from './model.ts';
import type { Aim, Entry } from './model.ts';

export const COPY_VERSION = '1.0';

export const COPY = {
  brand: 'Scale with Olaiya',
  toolName: '30-day growth plan',
  headline: ['What should you', 'fix first?'],
  intro: 'You can’t fix everything at once, and you don’t have to. Answer some simple questions about your business. You’ll get one clear plan for the next 30 days: what to do first, who does it, and how to tell if it worked.',
  start: 'Build my growth plan',
  sample: 'See an example first',
  reassurance: 'It’s free. Tell us your name and email, then see your full plan. This page doesn’t save your answers, so save your plan before you close it.',
  refreshWarning: 'If you refresh or close this page, your answers are cleared.',
  sampleLabel: 'This is a made-up example. It is not a real business.',
  separate: 'These are separate things, so don’t add them together.',
  notFromJob: 'The money is not what you’d earn from handing over the job.',
  stop: 'Stop straight away if a message goes to the wrong person, makes a wrong promise, or reaches someone who didn’t agree to it.',
  practise: 'Practise with made-up examples only until this is sorted. Treat any money or time in this plan as an example too.',
  inviteHeading: 'Want Ismail to look at your first step with you?',
  inviteBody: 'You know what comes first. In 20 minutes, you and Ismail talk through how to do it, and how you’ll know it’s working.',
  inviteRequest: 'Hi Ismail, I’ve just built my 30-day growth plan. Could we spend 20 minutes on my first step and how to measure it? I’ll leave out customer details.',
  diy: 'Happy to do it yourself? Save your plan, do only the first step this week, and check your number on day 7.',
  paidStep: 'We take one problem we have both checked is real, agree exactly what will be built, build it with you and test it. Looking after it later is separate. This part is paid. You only hear about it if you ask.',
};

export const AIM = {
  question: 'What would make the next 30 days worth it for you?',
  options: [
    { value: 'sales', label: 'More people buying' },
    { value: 'faster', label: 'Replying to people faster' },
    { value: 'admin', label: 'Less time on paperwork and repeat jobs' },
    { value: 'mistakes', label: 'Fewer mistakes' },
    { value: 'unsure', label: 'I’m not sure', note: 'help me decide' },
  ],
} as const;
/** The checklist asks a similar question, so the answer is passed on instead of asked twice. */
export const JOB_GOAL: Record<Aim, string> = { sales: 'steady', faster: 'faster', admin: 'time', mistakes: 'rework', unsure: 'steady' };

export const PERIOD = {
  question: 'Which days should we look at?', help: 'Keep the same days or customers in mind for every question in the next step.',
  options: [
    { value: 'days', label: 'The last 30 days' },
    { value: 'cases', label: 'My last ten customers', note: 'good if you’re not very busy' },
    { value: 'other', label: 'Another time' },
  ],
} as const;
export const PERIOD_NAME = { question: 'Which time?', help: 'For example: “March and April” or “our last busy season”.' };

export const MONEY = {
  question: 'Do you know your sales numbers for one full month?',
  help: 'How many people asked, how many bought, and roughly what you’d expect if nobody was forgotten.',
  options: [
    { value: 'yes', label: 'Yes, I have them' },
    { value: 'some', label: 'Some of them', note: 'we’ll mark your guesses' },
    { value: 'no', label: 'No', note: 'we’ll show you how to find them' },
  ],
} as const;

export const JOBS = {
  question: 'Is there a job you do again and again that you’d love to hand over?',
  help: 'Like answering the same questions or chasing payments. You can compare up to three.',
  options: [
    { value: 'yes', label: 'Yes, let’s look at it' },
    { value: 'no', label: 'Not now', note: 'you can add it later' },
  ],
} as const;

export const OWNER = {
  question: 'Who will be in charge of the first step?', help: 'One person, so it doesn’t get forgotten.',
  options: [
    { value: 'me', label: 'Me' },
    { value: 'named', label: 'Someone else' },
    { value: 'undecided', label: 'I haven’t decided' },
  ],
} as const;
export const OWNER_NAME = { question: 'Who is it?', help: 'Their first name or their job, like “Shop manager”.' };

export const TIME = {
  question: 'How much time can you give this each week?', help: 'Be honest. A small plan you finish beats a big one you don’t.',
  options: [
    { value: 'under', label: 'Less than an hour' },
    { value: 'some', label: 'One to three hours' },
    { value: 'more', label: 'More than three hours' },
    { value: 'unsure', label: 'I’m not sure' },
  ],
} as const;

/** The job, ready-made prompt and number to watch that match each part of the business. */
export const MATCH: Record<Area, { task: string; prompt: string; measure: string }> = {
  Direction: { task: 'r1', prompt: 'P24', measure: 'Decisions you made and carried out' },
  Marketing: { task: 'm1', prompt: 'P02', measure: 'Serious buyers from each post or advert' },
  Sales: { task: 's3', prompt: 'P05', measure: 'People still deciding who have a follow-up day' },
  Support: { task: 'c1', prompt: 'P07', measure: 'Replies you had to correct, out of ten' },
  Operations: { task: 'o4', prompt: 'P08', measure: 'Jobs reopened after someone else took over' },
  'Data and AI': { task: 'r3', prompt: 'P09', measure: 'Mistakes your tests caught' },
};
export const suggestedTask = (area: Area) => TASKS.find((t) => t.id === MATCH[area].task)!;
/** Null when the prompts tool is not installed. */
export function promptLink(area: Area): { title: string; href: string } | null {
  const id = MATCH[area].prompt;
  return TOOLS.prompts ? { title: CARDS.find((c) => c.id === id)!.title, href: `${TOOLS.prompts}/card/${id.toLowerCase()}` } : null;
}

/** The brief's example: 52.8%, 1,300 a month and 140 minutes a week, with the off switch still to practise. */
export function sampleEntry(now: Date): Entry {
  return {
    ...emptyEntry(), profile: { ...SAMPLE.profile }, answers: answersFromString(SAMPLE.answers), aim: 'sales', period: 'days',
    money: 'yes', moneyEntry: sampleMoney(now), jobs: 'yes', jobsEntry: sampleJobs(), owner: 'me', time: 'some',
  };
}
