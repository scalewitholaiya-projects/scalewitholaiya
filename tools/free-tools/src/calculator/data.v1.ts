// Everything the calculator says before a result. Rules live in model.ts.
import { emptyEntry, isCurrency } from './model.ts';
import type { ActionId, Entry, Field, Unit } from './model.ts';

export const COPY_VERSION = '1.0';

export const COPY = {
  brand: 'Scale with Olaiya',
  toolName: 'Follow-up calculator',
  headline: ['What are forgotten customers', 'costing you?'],
  intro: 'Someone asks for your price. You get busy. They buy from someone else. Type in a few numbers and see what better follow-up could be worth each month.',
  start: 'Work out my number',
  sample: 'See an example first',
  reassurance: 'It’s free. Tell us your name and email, then see your full result. This page doesn’t save your answers, so save your result before you close it.',
  refreshWarning: 'If you refresh or close this page, your numbers are cleared.',
  sampleLabel: 'This is a made-up example. It is not a real business.',
  theChange: '“The change” is whatever you would do so nobody gets forgotten. It could be faster replies, a reminder to follow up, or a simple tool that helps with both.',
  inviteHeading: 'Want Ismail to check these numbers with you?',
  inviteBody: 'Pick the number you trust least. In 20 minutes, you and Ismail look at it together and agree a safe way to test it.',
  inviteRequest: 'Hi Ismail, I’ve just used your follow-up calculator. Could we spend 20 minutes on one number I’m not sure about? I can bring simple totals, with no customer names.',
  diy: 'Happy to do it yourself? Save your result, start with the first step, and check it again on day 7.',
  paidStep: 'First we count what happens today. Then we test better follow-up for a short time, with a spending limit and a clear point to stop. This part is paid. You only hear about it if you ask.',
};

export const UNITS: Record<Unit, { label: string; note?: string; many: string }> = {
  enquiry: { label: 'People who ask about buying', note: 'by message, call or in person', many: 'enquiries' },
  visit: { label: 'Visits from people who might buy', note: 'to your shop, office or a call you booked', many: 'visits' },
  quote: { label: 'People who ask for a price or quote', many: 'quote requests' },
  order: { label: 'Orders people start', note: 'even if they don’t finish', many: 'started orders' },
  other: { label: 'Something else', many: 'enquiries' },
};
export const many = (e: Entry) => (e.unit === 'other' && e.unitName.trim()) || UNITS[e.unit || 'enquiry'].many;

export const SETUP = {
  unit: { question: 'What do you want to count?', help: 'Pick the first sign that someone might buy from you.' },
  unitName: { question: 'What do you call them?', help: 'For example: bookings, sign-ups or trial lessons.' },
  currency: { question: 'What money do you use?', help: 'Start typing the name or the three letters, like NGN, GBP or USD.' },
  month: { question: 'Which month are you looking at?', help: 'Pick a month that has finished. If people take weeks to decide, pick an older month so they’ve had time to buy.' },
  mode: {
    question: 'Do you know how many people you had a proper conversation with, as well as how many bought?', help: '',
    options: [
      { value: 'detailed', label: 'Yes, I know both', note: 'we’ll look at each step' },
      { value: 'direct', label: 'No, I only know how many bought', note: 'that’s fine' },
    ],
  },
  evidence: {
    question: 'Where will your numbers come from?', help: '',
    options: [
      { value: 'records', label: 'I’ve checked my records' },
      { value: 'partial', label: 'Some records, some memory' },
      { value: 'estimate', label: 'My best guess' },
    ],
  },
  basis: {
    question: 'Have you already tried the change?', help: COPY.theChange,
    options: [
      { value: 'target', label: 'Not yet', note: 'show me what could happen' },
      { value: 'measured', label: 'Yes', note: 'I have real numbers from before and after' },
    ],
  },
} as const;

export const monthName = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, 1));
};
/** The last 24 finished months, newest first. */
export function finishedMonths(now: Date): string[] {
  return Array.from({ length: 24 }, (_, i) => new Date(Date.UTC(now.getFullYear(), now.getMonth() - 1 - i, 1)).toISOString().slice(0, 7));
}
/** Turns "ngn", "Nigerian Naira" or "NGN – Nigerian Naira" into NGN. */
export function readCurrency(text: string, list: { code: string; name: string }[]): string {
  const typed = text.trim();
  const code = typed.slice(0, 3).toUpperCase();
  if (isCurrency(code) && (typed.length === 3 || /^.{3}\s+–/.test(typed))) return code;
  return list.find((c) => c.name.toLowerCase() === typed.toLowerCase())?.code ?? '';
}

export interface Wording { icon: string; question: string; help: string; suffix: 'money' | 'of100' | 'months' | '' }

export function fieldWording(f: Field, e: Entry): Wording {
  const x = many(e);
  const did = e.basis === 'measured';
  const w = (icon: string, question: string, help: string, suffix: Wording['suffix'] = ''): Wording => ({ icon, question, help, suffix });
  switch (f) {
    case 'N': return w('S1', `How many ${x} did you get in ${monthName(e.month)}?`, 'Count each person once, even if they messaged you five times.');
    case 'engaged': return w('M1', 'How many of those turned into a proper conversation?', 'For example, you answered and they wrote back, or you met. A single “hello” doesn’t count.');
    case 'wins': return w('C4', e.mode === 'detailed' ? 'How many of those people bought from you?' : 'How many of those ended in a sale?', 'Count each new customer’s first purchase only.');
    case 'E0': return w('M1', `Out of every 100 ${x}, how many turned into a proper conversation?`, 'For example, you answered and they wrote back, or you met.', 'of100');
    case 'R0': return w('C4', 'Out of every 100 people you had a proper conversation with, how many bought?', 'Only count from the people you really spoke to.', 'of100');
    case 'B0': return w('C4', `Out of every 100 ${x}, how many ended in a sale?`, 'For example, 18 sales from 200 people is 9 out of 100.', 'of100');
    case 'V': return w('S4', 'How much does a new customer usually pay the first time?', 'Use the average, after discounts and refunds. Leave out tax you collect for the government.', 'money');
    case 'cost': return w('M4', 'How much does it cost you to deliver one sale?', 'Materials, delivery, payment fees or someone you pay for that job. Leave out rent and other bills you pay anyway.', 'money');
    case 'M': return w('M4', 'Out of every 100 a customer pays, how much do you keep after delivering it?', 'If they pay 100 and the job costs you 60, you keep 40.', 'of100');
    case 'E1': return w('M1', `With the change, out of every 100 ${x}, how many ${did ? 'turned' : 'could turn'} into a proper conversation?`, did ? 'Count it the same way as before.' : 'Be careful, not hopeful. You can come back and try another number.', 'of100');
    case 'R1': return w('C4', `With the change, out of every 100 proper conversations, how many ${did ? 'ended' : 'could end'} in a sale?`, 'Count it the same way as before.', 'of100');
    case 'B1': return w('C4', `With the change, out of every 100 ${x}, how many ${did ? 'ended' : 'could end'} in a sale?`, did ? 'Count it the same way as before.' : 'Be careful, not hopeful. You can come back and try another number.', 'of100');
    case 'C': return w('D4', 'How much would the change cost you each month?', 'Software, messages and any extra help you would pay for. Type 0 if it costs nothing.', 'money');
    case 'S': return w('O1', 'How much would it cost to set up, one time?', 'Setting it up, moving your list across and learning to use it. Type 0 if it costs nothing.', 'money');
    case 'K': return w('D2', 'How many extra sales could you handle each month?', 'Leave this empty if you’re not sure. Type 0 if you’re already full.');
    case 'L': return w('D3', 'How many months before the change starts to work?', 'The monthly cost starts straight away, even if the extra sales don’t. 0 means it works from the first month.', 'months');
    case 'P': return w('D4', 'How many months ahead do you want to look?', 'From 1 to 36.', 'months');
  }
}

/** Short names for lists, and how to find each missing number. */
export const FIND: Record<Field, { topic: string; how: string }> = {
  N: { topic: 'How many people asked', how: 'Scroll through one full month of messages and calls. Write each person down once.' },
  engaged: { topic: 'How many you really spoke to', how: 'Next to each name, tick the ones where you both replied or met.' },
  E0: { topic: 'How many you really spoke to', how: 'Next to each name, tick the ones where you both replied or met.' },
  wins: { topic: 'How many bought', how: 'Put a star next to each name that paid you.' },
  R0: { topic: 'How many of those you spoke to bought', how: 'Of the ticked names, put a star next to each one that paid you.' },
  B0: { topic: 'How many bought', how: 'Put a star next to each name that paid you.' },
  V: { topic: 'What a new customer usually pays', how: 'Add up your last ten first-time sales and divide by ten.' },
  cost: { topic: 'What one sale costs you', how: 'Take your last three sales. Add up what you spent to deliver each one.' },
  M: { topic: 'What you keep from each sale', how: 'Take your last three sales. Take away what you spent to deliver each one.' },
  E1: { topic: 'How many you could speak to', how: 'Reply quickly to the next ten people and count how many write back.' },
  R1: { topic: 'How many could buy after speaking to you', how: 'Follow up with the next ten people you speak to and count how many buy.' },
  B1: { topic: 'How many could buy', how: 'Follow up properly with the next ten people and count how many buy.' },
  C: { topic: 'What the change costs each month', how: 'Ask for a written price, and add any extra help you would pay for.' },
  S: { topic: 'What it costs to set up', how: 'Ask for a written price for setting it up and learning it.' },
  K: { topic: 'How many extra sales you can handle', how: 'Look at your busiest week. How many more could you have done well?' },
  L: { topic: 'Months before it works', how: '' },
  P: { topic: 'Months to look ahead', how: '' },
};

export const ACTIONS: Record<ActionId, { icon: string; title: string; text: string; measure: string }> = {
  measure: { icon: 'S1', title: 'Count one full month first', text: 'Write down everyone who asked, everyone you really spoke to and everyone who bought. Then come back and use the real numbers.', measure: 'People who asked, and people who bought' },
  capacity: { icon: 'D2', title: 'Make room before you find more customers', text: 'You would get more sales than you said you can handle. Sort out your time, stock or help first. Don’t pay for more advertising yet.', measure: 'Sales you delivered well in one week' },
  trial: { icon: 'A4', title: 'Try it by hand before you pay for anything', text: 'With these numbers, the change costs as much as it brings in, or more. Follow up by hand for two weeks and see what really happens.', measure: 'Extra sales from people you followed up' },
  recover: { icon: 'D3', title: 'Bring the setup cost down', text: 'The change helps each month, but it takes longer than you planned to earn back the setup cost. Ask for a smaller, cheaper start.', measure: 'Months needed to earn the setup cost back' },
  sensitive: { icon: 'D1', title: 'Test it small before you rely on it', text: 'If only half of the improvement happens, you could lose money. Try it with a small group first and count what really changes.', measure: 'Sales from the test group and from a similar group' },
  pilot: { icon: 'C3', title: 'Test one change with real people', text: 'Pick one thing, such as replying within an hour. Do it for two weeks, then compare with two similar weeks before.', measure: 'Sales out of every ten people who asked' },
  time: { icon: 'D3', title: 'Add your own time', text: 'You typed no costs at all. Someone still has to set this up and run it. Put a fair price on those hours before you decide.', measure: 'Hours spent on it in one week' },
};

export function sampleEntry(now: Date): Entry {
  return {
    ...emptyEntry(), unit: 'enquiry', currency: 'USD', month: finishedMonths(now)[0], mode: 'detailed', evidence: 'records', basis: 'target',
    values: { N: '200', engaged: '120', wins: '18', V: '500', cost: '300', E1: '90', C: '500', S: '3000', L: '0', P: '12' },
  };
}
