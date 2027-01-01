// Every word of the Lost Customer Check: the Lost Patient Check's twin, for owners of any business that isn't a dental practice.
// The sum, the rules and the screens are the same ones (../lost-patient-check). Only the words and the picture are its own.
// Rules for these: no trade words, sell what the owner gets back, every made-up example says so, and nobody is asked for a customer's name.
import * as dental from '../lost-patient-check/data.v1.ts';
import { AUDIT, PLAN, type Answers, type Headline, type Mistake, type Reason, type Result, type Sells, type Trade } from '../lost-patient-check/model.ts';
import type { Words } from '../lost-patient-check/words.ts';

const NAME = 'The 2-Minute Lost Customer Check';
/** The two headlines being tested. Everything behind them is the same. */
const HEADLINE_WORDS: Record<Headline, [string, string]> = {
  a: ['Three follow-up mistakes', 'quietly costing you customers every month.'],
  b: ['See how much slow replies', 'cost you last month.'],
};

const COPY: Words['COPY'] = {
  ...dental.COPY,
  who: 'For owners whose customers ask first, then buy',
  intro: 'They asked for your price. They wanted what you sell. Then the day got busy, nobody wrote back, and some of them have paid someone else by now.',
  gains: [
    ['What last month cost you', 'One number, from your own figures, with the sum in plain words.'],
    ['Which mistake to fix first', 'There are three, and one of them comes before the others.'],
    ['What to send today', 'Five ready messages for the customers who went quiet.'],
  ],
  countsOnly: 'We only ask for counts. Please don’t type any customer’s name.',
};

const CHAT: Words['CHAT'] = {
  name: 'Your business', them: 'The customer', you: 'The business',
  lines: [
    ['time', 'Tuesday, 8:47 PM'], ['them', 'Hi! How much is a cake for 30 people? It’s for my mother’s birthday on the 14th.'],
    ['time', 'Wednesday, 2:10 PM'], ['you', 'Hello, it depends on the design.'],
    ['time', 'The next Monday, 10:05 AM'], ['you', 'Hello, are you still interested?'],
    ['them', 'Thank you, we’ve ordered from someone else.'],
  ],
};

// ---------- the seven questions ----------

export const TRADE_NAMES: Record<Trade, string> = {
  homes: 'Property', food: 'Food, catering or events', school: 'A school, courses or training', beauty: 'Beauty, health or wellness', trade: 'Building, repairs or home services',
  shop: 'A shop, online or on the street', service: 'Advice, design or other professional work', another: 'Something else',
};
const SELLS_ASK = { ask: 'What kind of business do you run?', options: (Object.keys(TRADE_NAMES) as Trade[]).map((value) => ({ value, label: TRADE_NAMES[value] })) };
const DECIDES_ASK = { ...dental.DECIDES_ASK, ask: 'When the business spends money on something new, who decides?' };
/** For a ready message, where one customer asked about one thing. */
const forMessage: Record<Trade, string> = { homes: '[the property]', food: '[the order or the date]', school: '[the class or course]', beauty: '[the treatment]', trade: '[the job]', shop: '[the item]', service: '[the work they need]', another: '[what they asked about]' };

const screenTitles: Words['screenTitles'] = { ...dental.screenTitles, practice: ['First, your business', 'Two taps, and then we look at last month.'] };
const ask: Words['ask'] = {
  asked: (_, m) => [`How many people asked about buying or booking in ${m}?`, 'WhatsApp, Instagram, calls, visits and your website together. Count each person once.'],
  booked: ['How many of them bought or booked?', 'A paid deposit counts.'],
  worth: ['What is one customer worth to you?', 'Take an average of what one customer spends with you. If they pay every month, type what they usually pay in a year. If your currency isn’t in the list, type the amount in US dollars.'],
  second: (open) => [open === 1 ? 'One person asked and didn’t buy. Did they hear from you a second time?' : `${dental.num(open)} people asked and didn’t buy. How many of them heard from you a second time?`, 'If someone told you a clear no, count them here too.'],
};
const errors: Words['errors'] = {
  ...dental.errors, second: (n) => `This can’t be more than the ${dental.num(n)} who didn’t buy.`, worth: 'Please type what one customer is worth, even roughly.',
};

// ---------- the number, and the mistake behind it ----------

const WORDS: dental.Vocab = { what: () => 'what you sell', one: 'customer', many: 'customers', worth: 'One customer', book: 'buy', booked: 'bought', bookings: 'sales' };
const reveal = (a: Answers, r: Result, m: string) => dental.reveal(a, r, m, WORDS);
const marks = (a: Answers, r: Result) => dental.marks(a, r, WORDS);
const KEY = { ...dental.KEY, booked: 'bought', other: 'didn’t buy' };

const MISTAKE: Record<Mistake, (typeof dental.MISTAKE)[Mistake]> = {
  late: {
    ...dental.MISTAKE.late,
    feel: 'They wrote while they were ready to spend. By the time you answered, the moment had passed, and maybe someone else had answered it.',
    today: 'Tonight, send message 1 to everyone who is still waiting. Then choose one hour each evening this week when you, or someone you trust, answers messages.',
  },
  one: {
    ...dental.MISTAKE.one,
    feel: '“Let me think about it” isn’t a no. They’re comparing prices, asking at home, or having a busy week. When you go quiet, the business that writes again is the one they remember.',
  },
  list: {
    ...dental.MISTAKE.list,
    feel: 'You can’t write to someone you’ve forgotten. Their messages are spread over phones, Instagram and somebody’s memory, so nobody knows who is still waiting for you.',
  },
  none: {
    ...dental.MISTAKE.none,
    feel: 'You answer quickly, you write again, and you know who’s waiting. Many people buy from the one who makes them feel remembered.',
    today: 'Write down how you do it, on one page, so it still happens on the day you’re away.',
  },
};

const FORM: Words['FORM'] = { ...dental.FORM, title: 'Get five messages for the customers who went quiet', phoneHint: '+44 7700 900000' };

// ---------- the five ready messages ----------

const messages = (sells: Sells | Trade): dental.Ready[] => {
  const it = forMessage[sells as Trade];
  return [
    { title: 'When you’re answering late', when: 'For everyone who is still waiting for a first reply',
      words: `Hello [name], this is [your name] at [business]. You asked us about ${it} on [day], and you should have heard from us sooner. I’m sorry.\n\nAre you still looking? If you are, tell me the one thing you’d most like to know, and I’ll answer it myself today.` },
    { title: 'The second message', when: 'Two days after your reply, when they’ve gone quiet',
      words: `Hello [name], it’s [your name] at [business]. Did my message about ${it} answer your question?\n\nSometimes it’s the cost, sometimes it’s the timing, and sometimes people want to see more first. Tell me which one is on your mind, and I’ll give you a straight answer.` },
    { title: 'After a missed call', when: 'Within ten minutes of the call you missed',
      words: 'Hello, this is [your name] at [business]. You called just now and we missed you. I’m sorry about that.\n\nWhat can I help you with? You can write to me here, or tell me a good time and I’ll call you back.' },
    { title: 'One week later', when: 'When the second message got no answer',
      words: `Hello [name], it’s [your name] at [business]. You asked about ${it} last week, and I kept your question.\n\nWould a short call help? In ten minutes I can tell you what’s possible and what it would cost. I’m free [day] at [time], or [day] at [time]. If now isn’t the time, that’s fine too.` },
    { title: 'The last friendly message', when: 'Two weeks later. After this one, stop',
      words: `Hello [name], it’s [your name] at [business]. I won’t keep writing, because you may have decided already.\n\nIf you’re still thinking about ${it}, send me one word here, any time, and we’ll carry on from where we stopped. If you’ve found what you need, I’m glad for you.` },
  ];
};
const MESSAGE_RULES = ['Send them only to people who wrote to you first, or agreed to hear from you.', ...dental.MESSAGE_RULES.slice(1)];

// ---------- what's next ----------

const AUDIT_NAME = 'The Lost Customer Audit', PLAN_NAME = 'The One-Sitting Growth Plan';
const PLAN_MESSAGE = 'Hi Ismail, I’ve just done the Lost Customer Check. I’d like the One-Sitting Growth Plan, online. When can we do it?';
const PLAN_IS = `${PLAN_NAME} is one online conversation, 60 to 75 minutes, made for your business. You leave knowing what to do first, and we stay with you for 2 weeks after it. It’s $${PLAN}.`;
const PLAN_WHY: Record<Reason, (a: Answers) => [string, string]> = {
  nobody: () => ['First, get people to ask', 'You don’t have a follow-up problem yet. You need a clear offer, and one place where customers see it.'],
  few: (a) => ['You don’t need a big system yet', `With ${dental.num(a.asked)} ${a.asked === 1 ? 'enquiry' : 'enquiries'} in a month, each person matters more, and a few good messages will do more for you than an audit.`],
  worth: (a) => ['Start small', `${a.booked ? 'Less slipped away last month than a full audit costs, so you don’t need one.' : 'For what one customer spends with you, a full audit is more than you need.'} A few good messages are enough to start.`],
  decides: () => ['Show this to the person who decides', 'Your number will mean the most to them. Do this first, before you spend anything.'],
};
const nextStep = (a: Answers, r: Result): dental.Step => dental.stepFrom(a, r, {
  why: PLAN_WHY, planIs: PLAN_IS, audit: AUDIT_NAME, one: 'customer', holding: 'your business', winBack: '/win-back', guarantee: '/lost-customer-audit#guarantee',
  finds: 'In 10 working days you’ll know where your customers slip away, what it costs you, and what to fix first.',
});

export const general: Words = {
  TOOL: 'lost-customer-check', LOOK: 'general', NAME, COPY, HEADLINE_WORDS, CHAT, KEY, CANT_TELL: dental.CANT_TELL, CURRENCY_NAMES: dental.CURRENCY_NAMES, CURRENCIES: ['USD', 'GBP', 'EUR', 'CAD', 'AED', 'SAR'],
  SELLS_ASK, DECIDES_ASK, SPEED_ASK: dental.SPEED_ASK, screenTitles, ask, errors, FORM, MARK_WORDS: dental.MARK_WORDS, MESSAGE_RULES, MISTAKE, READY_TITLE: dental.READY_TITLE,
  PLAN_MESSAGE, PLAN_HREF: '/services#start-small', AUDIT_NAME, PLAN_NAME, lastMonth: dental.lastMonth, marks, messages, nextStep, num: dental.num, reveal,
};
/** The audit's price, for a test. */
export const PRICES = { AUDIT, PLAN };
