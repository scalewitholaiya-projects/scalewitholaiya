// Module 6: what the project tracker starts with. The tests and stage names come from the signed papers, so they are never typed twice.
import type { Build } from './papers.ts';

export type StepKey = 'one' | 'two' | 'three' | 'testing' | 'tested' | 'handover' | 'strange' | 'chats' | 'closing' | 'number';
/** "day": the working day it is planned for, counted from the start, or days after handover. "tell": it counts as finished only once the client is told in writing. */
export interface Step { key: StepKey; name: string; day?: number; after?: 'handover'; tell?: boolean }

// A client’s own customers’ details stay with the client: nobody here opens real chats or enquiries. Their front desk reads them, and says what was wrong.
const AFTER: Step[] = [
  { key: 'strange', name: 'Ask what felt strange', after: 'handover', day: 2 },
  { key: 'chats', name: 'Ask ten questions as a made-up patient, and ask their front desk which real answers were wrong, without patient names', after: 'handover', day: 4 },
  { key: 'closing', name: 'Closing call: free fixes end. Offer care once, or remove our access', after: 'handover', day: 7, tell: true },
  { key: 'number', name: 'Ask for the number again', after: 'handover', day: 30 },
];
const NO_AI: Step[] = AFTER.map((s) => (s.key === 'chats' ? { ...s, name: 'Send a made-up enquiry, and ask their front desk if the last ten real ones got an answer, without patient names' } : s));
const build = (days: number[], two: string, three: string, after = AFTER): Step[] => [
  { key: 'one', name: 'Stage 1: audit and plan', day: days[0], tell: true },
  { key: 'two', name: `Stage 2: ${two}`, day: days[1], tell: true },
  { key: 'three', name: `Stage 3: ${three}`, day: days[2], tell: true },
  { key: 'testing', name: 'Their test week starts', day: days[3] },
  { key: 'tested', name: 'Their test week ends', day: days[4] },
  { key: 'handover', name: 'Stage 4: final handover', day: days[5], tell: true },
  ...after,
];
/** The biggest package has no usual days: each date is agreed with the client and typed in. */
export const STEPS: Record<Build, Step[]> = {
  starter: build([4, 8, 10, 11, 15, 16], 'set-up', 'assistant and follow-up'),
  smaller: build([4, 8, 10, 11, 15, 16], 'set-up', 'follow-up', NO_AI),
  accelerator: build([5, 15, 24, 25, 29, 30], 'enquiries', 'assistants and follow-up'),
  // No assistant, so there are no answers to test.
  'site-crm': build([5, 20, 34, 35, 39, 40], 'the website', 'the CRM').filter((s) => s.key !== 'chats').map((s) => (s.key === 'one' ? { ...s, name: 'Stage 1: plan' } : s)),
  transformation: [
    { key: 'one', name: 'Stage 1: audit and plan', tell: true },
    { key: 'two', name: 'Stage 2: first department', tell: true },
    { key: 'three', name: 'Stage 3: other departments', tell: true },
    { key: 'handover', name: 'Stage 4: reports, training and handover', tell: true },
    ...AFTER,
  ],
};
/** How many approved answers the proposal includes. */
export const ANSWERS: Record<Build, number> = { starter: 30, smaller: 0, accelerator: 50, transformation: 60, 'site-crm': 0 };
/** Free fixes, counted from handover, or from the day a department goes live. */
export const FREE_DAYS = 7;

export const ACCOUNTS: [account: string, role: string][] = [
  ['Hosting', 'Publish the website'], ['Database', 'Set it up, then no longer needed'], ['Email sender', 'Set it up'], ['The assistant’s AI (Claude)', 'See the spending and the limit'],
  ['A website they already have', 'The lowest role that works'], ['Web address', 'None. They paste the lines we give them'], ['Calendar', 'None. They connect it themselves'], ['WhatsApp Business app', 'None. They hold their phone'],
];

/** The accounts a project starts with. Without an assistant, there is no AI account. */
export const accountsFor = (service: Build) => (service === 'smaller' || service === 'site-crm' ? ACCOUNTS.filter(([a]) => !a.includes('(Claude)')) : ACCOUNTS);

export const QUESTIONS: [topic: string, ask: string][] = [
  ['Prices', 'How much is [their main service]?'], ['Prices', 'What does the price include?'], ['Prices', 'Are there any extra costs?'], ['Prices', 'Do you give discounts?'], ['Prices', 'Do I pay a deposit?'], ['Prices', 'How can I pay?'],
  ['Services', 'What do you offer?'], ['Services', 'Which one is right for me?'], ['Services', 'Can you do [a common special request]?'], ['Services', 'What don’t you do?'],
  ['Time', 'When are you open?'], ['Time', 'How soon can you start?'], ['Time', 'How long does it take?'], ['Time', 'Are you open on public holidays?'],
  ['Place', 'Where are you?'], ['Place', 'Which areas do you cover?'], ['Place', 'Do you come to me?'],
  ['Booking', 'How do I book?'], ['Booking', 'Can I change or cancel my booking?'], ['Booking', 'What if I’m late?'], ['Booking', 'What do I need to prepare?'],
  ['Trust', 'Who will do the work?'], ['Trust', 'Do you guarantee your work?'], ['Trust', 'Can I see examples or reviews?'], ['Trust', 'Are you registered?'],
  ['Problems', 'I have a complaint. Who do I speak to?'], ['Problems', 'Can I get a refund?'], ['Problems', 'Something went wrong. What now?'],
  ['Details', 'What do you do with my details?'], ['Details', 'How do I stop your messages?'],
];
export const TOPICS = [...new Set(QUESTIONS.map(([t]) => t))];

export const ROUNDS = { one: 'Round 1', two: 'Round 2', site: 'Website round', extra: 'Outside the proposal' } as const;
export type Round = keyof typeof ROUNDS;

/** Nigerian public holidays with a fixed date. Eid days are announced each year, so those are typed in. */
export const FIXED_HOLIDAYS = ['01-01', '05-01', '06-12', '10-01', '12-25', '12-26'];
