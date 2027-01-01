// All visitor wording lives here. A dental practice reads its own version of it: see dental.ts and ../side.ts. Question IDs, areas and scoring rules follow
// 01_Readiness.md v1.0. The wording is the owner's plain-language rewrite (copy v1.1).

import { CHECK_PAGE, DENTAL, address, words, wordsFor } from '../side.ts';
import { AREA_DENTAL, COPY_DENTAL, QUESTIONS_DENTAL, SELLS_DENTAL, WORKERS_DENTAL } from './dental.ts';

export const ASSET_ID = '01-readiness';
export const RULES_VERSION = '1.0';
export const COPY_VERSION = '1.1';

export const AREAS = ['Direction', 'Marketing', 'Sales', 'Support', 'Operations', 'Data and AI'] as const;
export type Area = (typeof AREAS)[number];

export const ANSWERS = ['0', '1', '2', '3', 'U', 'X'] as const;
export type Answer = (typeof ANSWERS)[number];

export const ANSWER_LABELS: Record<Answer, string> = words<Record<Answer, string>>({
  '0': 'No, nothing in place yet',
  '1': 'Sometimes, when we remember',
  '2': 'Most of the time. We follow set steps',
  '3': 'Every time, and we check it was done',
  U: 'I’m not sure',
  X: 'This doesn’t apply to my business',
});
const SOLO_LABELS: Partial<Record<Answer, string>> = {
  '1': 'Sometimes, when I remember',
  '2': 'Most of the time. I follow set steps',
  '3': 'Every time, and I check it was done',
};
export const answerLabel = (a: Answer, workers?: Workers) => (workers === 'solo' && SOLO_LABELS[a]) || ANSWER_LABELS[a];

export type Sells = 'services' | 'products' | 'both' | 'other';
export type Workers = 'solo' | 'team' | 'mixed';
export type Preference = Area | 'Unsure';
export interface Profile {
  sells: Sells;
  workers: Workers;
  preference: Preference;
}

export interface AreaInfo {
  label: string;
  means: string;
  /** The feeling the visitor will recognise. */
  hook: string;
  intro: string;
  today: string;
  after: string;
}

export const AREA_INFO: Record<Area, AreaInfo> = words<Record<Area, AreaInfo>>({
  Direction: {
    label: 'Direction',
    means: 'knowing what to work on, and what to leave',
    hook: 'Busy all day. But is the business moving?',
    intro: 'These four questions are about your goals and where your time goes.',
    today: 'Everything feels urgent, so effort goes in every direction.',
    after: 'One clear goal. Every bit of effort points the same way.',
  },
  Marketing: {
    label: 'Marketing',
    means: 'how new people find out about you',
    hook: 'You post. You advertise. What actually brings customers?',
    intro: 'These four questions are about how people discover you, and which efforts pay off.',
    today: 'People arrive, but nobody knows what brought them.',
    after: 'You can see where people come from, and which ones paid (gold).',
  },
  Sales: {
    label: 'Sales',
    means: 'turning people who ask into people who pay',
    hook: 'Someone asked for your price last week. Did anyone get back to them?',
    intro: 'These four questions are about what happens after someone shows interest.',
    today: 'Names are spread across chats and notebooks. Some are forgotten.',
    after: 'Every name is in one list, with a day to follow up.',
  },
  Support: {
    label: 'Customer support',
    means: 'looking after people when they need help',
    hook: 'Nobody likes explaining the same problem three times.',
    intro: 'These four questions are about how people are treated when they need an answer.',
    today: 'The customer asks again and again, and waits.',
    after: 'They ask once and get a clear answer.',
  },
  Operations: {
    label: 'Daily work',
    means: 'getting the job done behind the scenes',
    hook: 'If you were ill tomorrow, would the work still go out?',
    intro: 'These four questions are about the jobs you do every day to deliver what people paid for.',
    today: 'The steps live in someone’s head, so jobs get muddled.',
    after: 'The steps are written down, in order, and ticked off.',
  },
  'Data and AI': {
    label: 'AI and customer details',
    means: 'using smart tools without putting customers at risk',
    hook: 'You wouldn’t hand a new assistant your whole business on day one.',
    intro: 'AI is software that helps with small thinking jobs. It can write a first reply, sort messages or remind you to follow up. ChatGPT is one example. Not using it yet? “No, nothing in place yet” is a perfectly good answer.',
    today: 'AI writes a message with the wrong price, and it goes straight out.',
    after: 'A person checks it first. The customer gets the right price.',
  },
}, AREA_DENTAL);

const PROFILE = [
  {
    key: 'sells',
    question: 'What do you mainly sell?',
    options: [
      { value: 'services', label: 'Services', note: 'you do something for people' },
      { value: 'products', label: 'Products', note: 'things people buy from you' },
      { value: 'both', label: 'Both', note: '' },
      { value: 'other', label: 'Something else', note: '' },
    ],
  },
  {
    key: 'workers',
    question: 'Who does the work?',
    options: [
      { value: 'solo', label: 'Just me', note: '' },
      { value: 'team', label: 'A team', note: 'staff who work with you' },
      { value: 'mixed', label: 'A mix', note: 'you, plus staff or freelancers' },
    ],
  },
  {
    key: 'preference',
    question: 'Which part of your business gives you the most stress?',
    options: [
      ...AREAS.map((name) => ({ value: name as string, label: AREA_INFO[name].label, note: AREA_INFO[name].means })),
      { value: 'Unsure', label: 'I’m not sure', note: 'help me find out' },
    ],
  },
] as const;
/** Everyone answers the same three. Only a dental practice's words are different. */
export const PROFILE_QUESTIONS: typeof PROFILE = words(PROFILE).map((q, i) => (DENTAL && i < 2 ? { ...q, ...[SELLS_DENTAL, WORKERS_DENTAL][i] } : q)) as unknown as typeof PROFILE;

interface Words {
  question: string;
  example: string;
  action: string;
  measure: string;
}
export interface Question extends Words {
  id: string;
  area: Area;
  /** Short name used in the summary and report instead of a code. */
  topic: string;
  /** Wording for someone working alone. IDs and scoring never change. */
  solo?: Partial<Words>;
}

export const QUESTIONS: readonly Question[] = wordsFor<Question>([
  {
    id: 'D1', area: 'Direction', topic: 'One clear goal',
    question: 'Have you picked one clear goal for the next 30 days that you can count?',
    example: '“Get 10 new customers” or “reply to everyone within an hour”.',
    action: 'Pick one number you want to improve this month. Write down what it is today.',
    measure: 'Today’s number, written down',
  },
  {
    id: 'D2', area: 'Direction', topic: 'Someone in charge',
    question: 'For each important job, is one person clearly in charge, even when something goes wrong?',
    example: 'If a customer complains while you are away, everyone knows who will handle it.',
    action: 'Write one name beside each important job, and who steps in when that person is away.',
    measure: 'Jobs with no name beside them',
    solo: {
      question: 'Do you know what happens to each important job when something goes wrong or you are away?',
      example: 'You fall ill for two days. Customers still get an answer, or know when they will.',
      action: 'List your important jobs. Beside each one, write what happens when you are away.',
      measure: 'Jobs with no back-up plan',
    },
  },
  {
    id: 'D3', area: 'Direction', topic: 'What eats your time',
    question: 'Do you know which everyday task takes up most of your time?',
    example: 'Jobs you repeat daily, like answering the same messages, sending invoices or chasing payments.',
    action: 'Pick two tasks you do every day. Time each one for the next five times you do it.',
    measure: 'Minutes per task',
  },
  {
    id: 'D4', area: 'Direction', topic: 'A weekly look back',
    question: 'Do you regularly stop to look at what is working and what is wasting your time or money?',
    example: '15 minutes every Friday to decide what to keep doing and what to stop.',
    action: 'Set aside 15 minutes every week to decide what to keep and what to stop.',
    measure: 'Decisions written down each week',
  },

  {
    id: 'M1', area: 'Marketing', topic: 'Your customers’ own words',
    question: 'Do you know the problem your customers want solved, in the exact words they use?',
    example: 'A customer says “I’m tired of chasing builders”. They don’t say “I need a reliable solution”.',
    action: 'Collect ten questions customers have asked you, without their names. Group the ones that sound the same.',
    measure: 'How often each question comes up',
  },
  {
    id: 'M2', area: 'Marketing', topic: 'One thing to do next',
    question: 'When you post or advertise, do you tell people the one thing to do next?',
    example: '“Send us a WhatsApp message” or “Book here”. One thing, not five.',
    action: 'Take your busiest page or post and give it one clear button or instruction.',
    measure: 'People who do it, out of everyone who sees it',
  },
  {
    id: 'M3', area: 'Marketing', topic: 'How people found you',
    question: 'Do you write down how each new customer found you?',
    example: 'Instagram, a friend, Google, a flyer or walking past.',
    action: 'Ask every new person “How did you find us?” Write the answer down, even if it is “not sure”.',
    measure: 'New people whose answer you wrote down',
  },
  {
    id: 'M4', area: 'Marketing', topic: 'What brings buyers',
    question: 'Do you know which places bring people who pay, and which only bring people who ask?',
    example: 'Instagram brings 50 messages and 2 sales. Friends bring 5 messages and 4 sales.',
    action: 'Pick one advert or post. Count how many of the people it brought actually paid.',
    measure: 'Paying customers from each place',
  },

  {
    id: 'S1', area: 'Sales', topic: 'One list of everyone who asked',
    question: 'Do you have one place where you can see everyone who has asked to buy from you?',
    example: 'One list, instead of some names in WhatsApp, some in Instagram and some in a notebook.',
    action: 'Make one list. Give each new enquiry or order its own number, so nobody is in there twice.',
    measure: 'Repeated names in every ten',
  },
  {
    id: 'S2', area: 'Sales', topic: 'A day to follow up',
    question: 'For everyone who is still deciding, do you know what you will do next, and on which day?',
    example: '“Call Maryam on Thursday about the price.”',
    action: 'Before you close your messages, write down who will do what next, and by which day.',
    measure: 'Follow-ups that are late',
    solo: { action: 'Before you close your messages, write down what you will do next, and by which day.' },
  },
  {
    id: 'S3', area: 'Sales', topic: 'Fast replies',
    question: 'Do you have a set time for replying to new customers, and do you keep to it?',
    example: '“Everyone gets an answer within one hour.” While they wait, they may message someone else.',
    action: 'For seven days, note how long each new person waits for a proper reply.',
    measure: 'Replies sent on time',
  },
  {
    id: 'S4', area: 'Sales', topic: 'Why people buy or leave',
    question: 'When someone buys or walks away, do you write down why?',
    example: '“Too expensive”, “chose someone else” or “stopped replying”.',
    action: 'Mark each enquiry as open, bought or lost. Add one short reason.',
    measure: 'Finished enquiries with a reason',
  },

  {
    id: 'C1', area: 'Support', topic: 'Ready answers',
    question: 'Do you have correct answers ready for the questions customers ask again and again?',
    example: 'Prices, opening hours and delivery times. Everyone gives the same answer.',
    action: 'Write correct answers to your five most common questions. Choose one person to keep them up to date.',
    measure: 'Answers you had to correct, out of ten',
    solo: {
      example: 'Prices, opening hours and delivery times. You never type them from scratch.',
      action: 'Write correct answers to your five most common questions. Pick a day to check them again.',
    },
  },
  {
    id: 'C2', area: 'Support', topic: 'Complaints reach someone',
    question: 'When someone complains or asks for something unusual, does it always reach a person who can sort it out?',
    example: 'It doesn’t sit unread, or get stuck with someone who can’t decide.',
    action: 'List what counts as urgent, and who must be told straight away.',
    measure: 'Urgent messages nobody picked up',
    solo: {
      question: 'When someone complains or asks for something unusual, do you always see it in time to sort it out?',
      example: 'It doesn’t sit unread for days in an inbox you rarely open.',
      action: 'List what counts as urgent, and how you will hear about it straight away.',
      measure: 'Urgent messages you saw too late',
    },
  },
  {
    id: 'C3', area: 'Support', topic: 'No repeating the story',
    question: 'Can a customer ask “What’s happening with my order?” and get an answer without explaining everything again?',
    example: 'Whoever replies can see what was said before.',
    action: 'After each customer conversation, write one short note so the next person knows the story.',
    measure: 'Customers who had to explain twice',
    solo: {
      example: 'You can see what was said before, without scrolling through old chats.',
      action: 'After each customer conversation, write one short note for your next working day.',
    },
  },
  {
    id: 'C4', area: 'Support', topic: 'Is it really fixed?',
    question: 'After you fix a customer’s problem, do you check that they are happy with it?',
    example: 'A quick “Is everything working now?” the next day.',
    action: 'Each week, pick a few fixed problems and ask if they are really fixed. Count any that came back.',
    measure: 'Problems that came back',
  },

  {
    id: 'O1', area: 'Operations', topic: 'Steps written down',
    question: 'Are the steps for your most common job written down, so someone else could do it without asking you?',
    example: 'Like a recipe. Anyone can follow it and get the same result.',
    action: 'Write the steps on one page. Add a picture or example of a finished job.',
    measure: 'Steps people had to ask about',
  },
  {
    id: 'O2', area: 'Operations', topic: 'Details copied correctly',
    question: 'When you copy details from one place to another, do they stay correct?',
    example: 'From a WhatsApp chat into your order book, or from a form into a spreadsheet.',
    action: 'Compare ten records in both places before you connect any apps together.',
    measure: 'Mistakes in every ten records',
  },
  {
    id: 'O3', area: 'Operations', topic: 'Catching missed jobs',
    question: 'If a job is forgotten or done twice, do you find out before the customer does?',
    example: 'An order that was never sent, or an invoice that went out two times.',
    action: 'Pretend one job was missed. See how long it takes to notice, then agree who gets told.',
    measure: 'Missed jobs nobody noticed',
    solo: { action: 'Pretend one job was missed. See how long it takes to notice, then decide what will remind you.' },
  },
  {
    id: 'O4', area: 'Operations', topic: 'Time and do-overs',
    question: 'Do you know how long each job takes, and how often you have to redo it?',
    example: 'A two-hour job that has to be fixed twice is not a two-hour job.',
    action: 'For one week, write down when each job starts, when it ends and what had to be fixed.',
    measure: 'Minutes and fixes per job',
  },

  {
    id: 'A1', area: 'Data and AI', topic: 'What AI is allowed to see',
    question: 'Do you know which customer details are safe to type into an AI tool, and which must stay out?',
    example: 'Phone numbers, health details and bank details should stay out of any tool you haven’t checked.',
    action: 'Use made-up details in any AI tool until the person in charge decides what is allowed.',
    measure: 'Private details found in AI tools',
    solo: { action: 'Use made-up details in any AI tool until you have decided what is allowed.' },
  },
  {
    id: 'A2', area: 'Data and AI', topic: 'When people say stop',
    question: 'If a customer says “stop messaging me”, can you make sure they never get another message?',
    example: 'You know who agreed to hear from you, and who asked you to stop.',
    action: 'Keep a list of who said yes to messages and who said stop. Test it once with a made-up name.',
    measure: 'Messages sent after someone said stop',
  },
  {
    id: 'A3', area: 'Data and AI', topic: 'A person checks first',
    question: 'Before anything written by AI goes to a customer, does a person read and check it?',
    example: 'AI can write a reply in seconds. It can also get your price wrong.',
    action: 'Choose who checks every price, promise and piece of advice before it is sent.',
    measure: 'AI messages sent without a check',
    solo: {
      question: 'Before anything written by AI goes to a customer, do you read and check it yourself?',
      action: 'Check every price, promise and piece of advice yourself before it is sent.',
    },
  },
  {
    id: 'A4', area: 'Data and AI', topic: 'An off switch',
    question: 'If an automatic system goes wrong, can you turn it off and carry on by hand?',
    example: 'You switch off automatic replies and answer customers yourself the same day.',
    action: 'Practise once. Turn it off, do the work by hand, then check nothing was missed.',
    measure: 'Minutes to get back to normal',
  },
], QUESTIONS_DENTAL);

export const SAFEGUARD_IDS = ['A1', 'A2', 'A3', 'A4'] as const;

export const BANDS = [
  { from: 0, label: 'Next: get the basics in place', liveUse: false },
  { from: 40, label: 'Next: make one job run the same way every time', liveUse: false },
  { from: 70, label: 'Next: try one small automation, with a person watching', liveUse: true },
  { from: 85, label: 'Next: use what works in more places', liveUse: true },
] as const;

export const AI_USES: Record<Area, string> = words<Record<Area, string>>({
  Direction: 'Let AI turn your week’s notes into a short list of decisions.',
  Marketing: 'Let AI group your customers’ questions, with names removed, so you can see what people really want.',
  Sales: 'Let AI write the first version of your follow-up message. You read it, then you send it.',
  Support: 'Let AI write a first reply using your ready answers. You check it, then you send it.',
  Operations: 'Let AI turn your rough notes into a step-by-step checklist.',
  'Data and AI': 'Let AI sort made-up customer messages, then see how many it gets right.',
});

export const SAMPLE = {
  profile: { sells: 'services', workers: 'team', preference: 'Sales' } as Profile,
  /** Six areas in printed order, four answers each. */
  answers: '2222 1111 0101 2222 1111 3333',
};

/** Set a path when the tool is open to visitors. The report link appears only then. */
export const TOOLS: { check: string | null; checklist: string | null; prompts: string | null } = { check: CHECK_PAGE, checklist: null, prompts: address('prompts') };

export const COPY = words({
  brand: 'Scale with Olaiya',
  tagline: ['Practical AI.', 'Principled growth.'],
  toolName: 'Free business check',
  headline: ['How many customers are you losing', 'without knowing it?'],
  intro: 'Answer 24 simple questions. You’ll see where people may be slipping away, the first thing to fix, and what to do for the next 30 days.',
  start: 'Show me what to fix first',
  sample: 'See an example first',
  reassurance: 'It’s free. Tell us your name and email, then see your full result. This page doesn’t save your answers, so save your result before you close it.',
  refreshWarning: 'If you refresh or close this page, your answers are cleared.',
  sampleLabel: 'This is a made-up example. It is not a real business.',
  window: 'Think about the last 30 days, or your last ten customers.',
  hints: 'Pick the answer that is true today, not the one you wish were true. Not sure? Say so. That is useful too.',
  productHint: 'Sell products? Think about orders and deliveries when a question mentions a job.',
  unverifiedPrefix: 'First, look at your last three examples to see what really happens.',
  inapplicableSafeguardPrefix: 'You said this doesn’t apply. Ask a person to double-check that before any system works on its own.',
  scoreMeaning: 'This shows how much of your business already runs on set steps instead of memory.',
  bandNote: 'It isn’t a grade, it doesn’t compare you with other businesses, and it can’t predict sales.',
  selfReport: 'This result comes only from your own answers. Nobody has checked them.',
  humanDecisions: 'People should still make every decision about money and customers.',
  inviteHeading: 'Want Ismail to look at this with you?',
  inviteBody: 'You don’t have to work it out alone. In 20 minutes, you and Ismail look at the first thing on your list and talk through how to fix it.',
  inviteRequest: 'Hi Ismail, I’ve just done your business check. Could we spend 20 minutes on the first thing I should fix? I can bring some simple numbers, with no customer names.',
  paidStep: 'First we look closely at how the job is done today. Then we build one fix with you, test it and show you how to run it. This part is paid. You only hear about it if you ask.',
  diy: 'Happy to do it yourself? Save your result, start with the first fix, and check it again on day 7.',
}, COPY_DENTAL);
