// Module 6: what the project tracker starts with. The tests and stage names come from the signed papers, so they are never typed twice.
import type { Build } from './papers.ts';
import type { Pathway } from './pathways.ts';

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
/** The same steps, in the words of the client's pathway. A project from before the pathways keeps the words it began with. */
export const stepsFor = (service: Build, path?: Pathway): Step[] => (path !== 'general' ? STEPS[service] : STEPS[service].map((s) => ({ ...s, name: s.name.replace('made-up patient', 'made-up customer').replace('without patient names', 'without customers’ names').replace(/their front desk/g, 'their team') })));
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
/** What patients ask a dental practice most. A dentist approves every answer. None of them asks for advice, because the assistant never gives any. */
export const DENTAL_QUESTIONS: [topic: string, ask: string][] = [
  ['Prices', 'How much are braces?'], ['Prices', 'How much are clear aligners?'], ['Prices', 'How much is one implant?'], ['Prices', 'What does the price include?'], ['Prices', 'Can I pay in parts?'], ['Prices', 'Do you take my insurance?'], ['Prices', 'How much is the first visit?'],
  ['Treatments', 'Which treatments do you offer?'], ['Treatments', 'Braces or aligners: which one suits me?'], ['Treatments', 'How long does treatment take?'], ['Treatments', 'How often would I need to come in?'], ['Treatments', 'Do you treat children and teenagers?'], ['Treatments', 'Do you whiten teeth?'],
  ['Time', 'When are you open?'], ['Time', 'Are you open on public holidays?'], ['Time', 'How soon can I see a dentist?'],
  ['Place', 'Where are you?'], ['Place', 'Is there parking?'],
  ['Booking', 'How do I book a first visit?'], ['Booking', 'Can I change or cancel my visit?'], ['Booking', 'What should I bring?'],
  ['Trust', 'Which dentist would I see?'], ['Trust', 'Are your dentists licensed?'], ['Trust', 'Can I read reviews from patients?'],
  ['Urgent', 'I’m in pain. What do I do?'], ['Urgent', 'My brace or aligner broke. What now?'], ['Urgent', 'Who do I call when you’re closed?'],
  ['Problems', 'I have a complaint. Who do I speak to?'],
  ['Details', 'What do you do with my details?'], ['Details', 'How do I stop your messages?'],
];
export const questionsFor = (path?: Pathway) => (path === 'dental' ? DENTAL_QUESTIONS : QUESTIONS);
/** What the question about pain must always do, whatever the dentist writes. It stands beside the answers. */
export const URGENT = 'The answers under Urgent give no advice. They offer a person and the contact that the practice approved for pain.';
export const topicsFor = (path?: Pathway) => [...new Set(questionsFor(path).map(([t]) => t))];

export const ROUNDS = { one: 'Round 1', two: 'Round 2', site: 'Website round', extra: 'Outside the proposal' } as const;
export type Round = keyof typeof ROUNDS;

/** Nigerian public holidays with a fixed date. Eid days are announced each year, so those are typed in. */
export const FIXED_HOLIDAYS = ['01-01', '05-01', '06-12', '10-01', '12-25', '12-26'];
