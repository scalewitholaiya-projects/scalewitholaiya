// Every word of the Lost Patient Check. The sum and the rules are in model.ts.
// Rules for these: sell what the owner gets back, never the technical part. No invented results, every made-up example says so,
// and nobody is ever asked for a patient's name.
import type { Words } from './words.ts';
import { AUDIT, CURRENCIES, FIT, PER_DOLLAR, PLAN, tidy, type Answers, type Currency, type Headline, type Mistake, type Reason, type Result, type Sells, type Speed, type Trade } from './model.ts';

export const COPY_VERSION = '1.0';
export const NAME = 'The 2-Minute Lost Patient Check', FULL_NAME = `${NAME} That Shows What Last Month Cost You`;

/** The two headlines being tested. Everything behind them is the same. The second part is in the brand's green. */
export const HEADLINE_WORDS: Record<Headline, [string, string]> = {
  a: ['Three follow-up mistakes', 'quietly costing you patients every month.'],
  b: ['See how much slow replies', 'cost you last month.'],
};

export const COPY = {
  brand: 'Scale with Olaiya',
  who: 'For owners of private dental practices in Dubai, the UAE and Saudi Arabia',
  intro: 'They wrote to you about braces, aligners or implants. They wanted you. Then the day got busy, nobody wrote back, and some of them are in another dentist’s chair now.',
  start: 'Show me what last month cost',
  reassurance: 'Free. Seven quick questions. You see your number before we ask who you are.',
  chatNote: 'This chat is made up. Does it sound familiar?',
  gainsTitle: 'Two minutes from now, you’ll know',
  gains: [
    ['What last month cost you', 'One number, from your own figures, with the sum in plain words.'],
    ['Which mistake to fix first', 'There are three, and one of them comes before the others.'],
    ['What to send today', 'Five ready messages for the patients who went quiet.'],
  ],
  countsOnly: 'We only ask for counts. Please don’t type any patient’s name.',
  back: 'Back', next: 'Next', reveal: 'Show me what it cost',
};

// ---------- the seven questions ----------

type What = Sells | Trade;
const treatments: Record<Sells, string> = { braces: 'braces', aligners: 'aligners', implants: 'implants', all: 'braces, aligners or implants', other: 'treatment' };
/** For a ready message, where one patient asked about one thing. */
const forMessage: Record<Sells, string> = { braces: 'braces', aligners: 'aligners', implants: 'an implant', all: '[braces, aligners or an implant]', other: '[the treatment]' };
export const treatment = (v: What) => treatments[v as Sells];

export const SELLS_ASK = {
  ask: 'Which patients do you most want to stop losing?',
  options: [{ value: 'braces', label: 'Braces' }, { value: 'aligners', label: 'Aligners' }, { value: 'implants', label: 'Implants' }, { value: 'all', label: 'All three' }, { value: 'other', label: 'Something else' }],
};
export const DECIDES_ASK = {
  ask: 'When the practice spends money on something new, who decides?',
  options: [{ value: 'me', label: 'I do' }, { value: 'together', label: 'I decide with a partner' }, { value: 'other', label: 'Someone else does' }],
};
export const SPEED_ASK = {
  ask: 'When someone writes to you, how long do they usually wait for a reply?',
  help: 'Think of the message that comes in at 9 PM, too.',
  options: [{ value: 'minutes', label: 'A few minutes' }, { value: 'hour', label: 'Up to an hour' }, { value: 'sameday', label: 'Later the same day' }, { value: 'nextday', label: 'The next day, or longer' }, { value: 'depends', label: 'It depends who’s free' }],
};
export const speedWords: Record<Speed, string> = { minutes: 'People hear back in minutes', hour: 'People hear back within the hour', sameday: 'People wait until later that day', nextday: 'People wait until the next day, or longer', depends: 'How long people wait depends on who’s free' };

const monthName = (d: Date) => new Intl.DateTimeFormat('en-GB', { month: 'long' }).format(d);
export const lastMonth = (now = new Date()) => monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1));

export const screenTitles = {
  practice: ['First, your practice', 'Two taps, and then we look at last month.'],
  month: (m: string) => [`Now think back to ${m}`, 'Your best guess is fine. You don’t need to look anything up.'],
  replies: (m: string) => [`What happened after they wrote?`, `Still ${m}. This is where most of the answer is.`],
};
export const ask = {
  asked: (a: { sells: What }, m: string) => [`How many people asked about ${treatment(a.sells)} in ${m}?`, 'WhatsApp, Instagram, calls and your website together. Count each person once.'],
  booked: ['How many of them booked?', 'A first visit counts.'],
  worth: ['What is one booked patient worth to your practice?', 'Take an average of everyone who books, even the ones who never start treatment.'],
  second: (open: number) => [open === 1 ? 'One person asked and didn’t book. Did they hear from you a second time?' : `${num(open)} people asked and didn’t book. How many of them heard from you a second time?`, 'If someone told you a clear no, count them here too.'],
};
export const CANT_TELL = 'I can’t tell. Nobody keeps a list.';
export const CURRENCY_NAMES: Record<Currency, string> = { USD: 'US dollars', GBP: 'British pounds', EUR: 'Euros', CAD: 'Canadian dollars', AED: 'UAE dirhams', SAR: 'Saudi riyals' };

export const errors = {
  choose: 'Please choose one.', number: 'Please type a number. A guess is fine.', whole: 'Please use a whole number.', big: 'That looks too big. Please check it.',
  booked: (n: number) => `This can’t be more than the ${num(n)} who asked.`, second: (n: number) => `This can’t be more than the ${num(n)} who didn’t book.`, worth: 'Please type what one patient is worth, even roughly.',
};

// ---------- numbers in words ----------

export const num = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
const SIGNS: Partial<Record<Currency, string>> = { USD: '$', GBP: '£', EUR: '€' };
export const cash = (n: number, c: Currency) => `${SIGNS[c] ?? `${c} `}${num(n)}`;
const people = (n: number) => (n === 1 ? '1 person' : `${num(n)} people`);
/** 2.1 stays 2.1, so the sum on the page can be checked by hand. */
const part = (n: number) => { const r = Math.round(n * 10) / 10; return r === 0 ? 'less than 0.1' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(r); };
/** "about $560" beside another currency. */
const beside = (n: number, c: Currency) => (c === 'USD' ? '' : ` (about ${cash(tidy(n / PER_DOLLAR[c]), 'USD')})`);

/** The whole sum, so an owner can type it into a phone and get the same number. */
const theSum = (lost: string, a: Answers) => `${lost} × ${num(a.booked)} ÷ ${num(a.asked)} × ${num(a.worth)}`;

// ---------- screen 5: the number ----------

export interface Reveal { title: [string, string]; lead: string; year?: string; sumTitle?: string; sum: string[]; half?: string; wait?: string; note: string; button: string }

/** The few words that differ between the two checks. Every sentence around them is the same, and so is the sum. */
export interface Vocab { what: (v: What) => string; one: string; many: string; /** "One booked patient" or "One customer". */ worth: string; book: string; booked: string; bookings: string }
const PATIENTS: Vocab = { what: treatment, one: 'patient', many: 'patients', worth: 'One booked patient', book: 'book', booked: 'booked', bookings: 'bookings' };

export function reveal(a: Answers, r: Result, m: string, w: Vocab = PATIENTS): Reveal {
  const c = a.currency, about = r.amount !== undefined ? cash(tidy(r.amount), c) : '', what = w.what(a.sells);
  const patients = (n: number) => { const p = part(n); return `${p} ${p === '1' ? w.one : w.many}`; };
  const wait = !r.late ? undefined : `${speedWords[a.speed!]}. Some may have ${w.booked} somewhere else while they waited, and ${r.kind === 'clear' ? 'this check can’t count them' : 'this number doesn’t count them'}.`;
  const note = `This is an estimate from the numbers you typed. It isn’t a promise, because not everyone who goes quiet would have ${w.booked}.`;
  const button = 'Show me the mistake behind it';

  if (r.kind === 'none') return { title: ['Nobody asked', `in ${m}.`], lead: `This check counts the people who ask about ${what} and slip away, so there’s nothing to count yet. Your first job is getting people to ask.`, sum: [], note: 'Come back when enquiries start to arrive. The first ones are the easiest to lose.', button: 'What should I do first?' };
  if (r.kind === 'clear') return {
    title: ['Nobody was forgotten', `in ${m}.`],
    lead: r.open ? `Everyone who asked about ${what} ${w.booked}, heard from you again or told you no. Whoever answers your messages is doing it well.` : `Everyone who asked about ${what} ${w.booked}. Whoever answers your messages is doing it well.`,
    sum: [], wait, note: 'This comes from the numbers you typed. If one of them was a guess, check it and try again.', button: r.late ? 'Show me the one thing to watch' : 'Show me how to keep it that way',
  };
  if (r.kind === 'nobooking') return {
    title: [`${people(a.asked)} asked.`, `Nobody ${w.booked}.`],
    lead: r.lost === r.open ? `${r.lost === 1 ? 'That person' : 'Not one of them'} ${a.second === 'unknown' ? 'is on a list, so nobody can say who heard from you again' : 'heard from you a second time'}. ${w.worth} is worth ${cash(a.worth, c)}${beside(a.worth, c)} to you.` : `${people(r.lost)} never heard from you a second time. ${w.worth} is worth ${cash(a.worth, c)}${beside(a.worth, c)} to you.`,
    sumTitle: 'Why there’s no total', sum: [`With no ${w.bookings} last month, we can’t say how many would normally ${w.book}, so we won’t guess a total. One of them coming back would already change your month.`], wait, note, button,
  };
  if (r.kind === 'unknown') return {
    title: [`Up to ${cash(tidy(r.most!), c)} may have slipped away`, `in ${m}.`],
    lead: `${people(r.open)} asked about ${what} and didn’t ${w.book}, and nobody can say who heard from you again. If half of them never did, that’s about ${about}${beside(r.amount!, c)}.`,
    sum: [
      `Say half of the ${num(r.open)} never heard from you again. That’s ${part(r.open / 2)} people. This is an “if”, because there’s no list to count from.`,
      `${num(a.booked)} of the ${num(a.asked)} who asked did ${w.book}. At the same rate, that’s ${patients(r.patients!)} on average.`,
      `${w.worth} is worth ${cash(a.worth, c)} to you, so ${theSum(part(r.open / 2), a)} comes to about ${about}. We round down.`,
    ],
    wait, note, button,
  };
  const small = r.kind === 'small';
  return {
    title: small ? ['Very little slipped away', `in ${m}.`] : [`About ${about} slipped away`, `in ${m}.`],
    lead: small ? `By your numbers it’s about ${about}${beside(r.amount!, c)}. ${r.lost * 2 < r.open ? 'Most people hear from you again, and it shows.' : a.asked < FIT.asked ? 'It’s small because few people asked, so each one matters more.' : `It’s small because one ${w.one} doesn’t bring in much, so it adds up slowly.`}`
      : `${r.lost === 1 ? '1 person' : `${num(r.lost)} people`} asked about ${what} and never heard from you a second time.${c === 'USD' ? '' : ` In dollars, that’s about ${cash(tidy(r.usd!), 'USD')}.`}`,
    ...(!small && { year: `If every month looks like ${m}, that’s about ${cash(tidy(r.year!), c)} in a year.`, half: `Even if we’re only half right, it’s about ${cash(tidy(r.half!), c)} in one month.` }),
    sum: [
      `${people(r.lost)} never heard from you a second time.`,
      `${num(a.booked)} of the ${num(a.asked)} who asked did ${w.book}. At the same rate, that’s ${patients(r.patients!)} on average.`,
      `${w.worth} is worth ${cash(a.worth, c)} to you, so ${theSum(num(r.lost), a)} comes to about ${about}. We round down.`,
    ],
    wait, note, button,
  };
}

/** Under the teeth. Only the groups that are there. */
export const KEY = { booked: 'booked', again: 'heard from you again, or said no', lost: 'never did', unknown: 'nobody can say', other: 'didn’t book' };

// ---------- screen 6: the mistake ----------

export const MISTAKES: Record<Exclude<Mistake, 'none'>, string> = { late: 'Replying late', one: 'Stopping after one message', list: 'Keeping no list' };
export const MISTAKE: Record<Mistake, { title: [string, string]; feel: string; today: string; first: number }> = {
  late: {
    title: ['Fix this first:', 'replying late.'],
    feel: 'They wrote while they were looking in the mirror. By the time you answered, the moment had passed, and maybe another dentist had answered it.',
    today: 'Tonight, before you close, choose one person who checks messages until 9 PM this week. Then send message 1 to everyone who is still waiting.',
    first: 0,
  },
  one: {
    title: ['Fix this first:', 'stopping after one message.'],
    feel: '“Let me think about it” isn’t a no. They’re comparing prices, asking at home, or having a busy week. When you go quiet, the dentist who writes again is the one they remember.',
    today: 'Open your five newest quiet chats and send message 2 to each one. It takes ten minutes, and you’ll soon see who’s still thinking.',
    first: 1,
  },
  list: {
    title: ['Fix this first:', 'keeping no list.'],
    feel: 'You can’t write to someone you’ve forgotten. Their messages are spread over phones, Instagram and somebody’s memory, so nobody in your practice knows who is still waiting for you.',
    today: 'Before you go home, write down every open chat you can find: when they asked, what about, and the day you’ll write next. Start with message 2 for the newest five.',
    first: 1,
  },
  none: {
    title: ['You’re not making', 'any of the three.'],
    feel: 'You answer quickly, you write again, and you know who’s waiting. Many patients choose the dentist who makes them feel remembered.',
    today: 'Write down how your team does it, on one page, so it still happens when your best person is on leave.',
    first: 3,
  },
};
export interface Mark { name: string; state: 'most' | 'yours' | 'clear' | 'unsure'; text: string }
export const MARK_WORDS: Record<Mark['state'], string> = { most: 'Fix this first', yours: 'Yours too', clear: 'Not yours', unsure: 'Can’t tell yet' };
/** All three, held against what they answered. */
export function marks(a: Answers, r: Result, w: Vocab = PATIENTS): Mark[] {
  const unknown = a.second === 'unknown';
  const mark = (id: Exclude<Mistake, 'none'>, yours: boolean, text: string): Mark => ({ name: MISTAKES[id], state: r.mistake === id ? 'most' : yours ? 'yours' : 'clear', text });
  return [
    mark('late', r.late, `${speedWords[a.speed!]}.`),
    unknown ? { name: MISTAKES.one, state: 'unsure', text: 'You’d need a list to know.' } : mark('one', r.lost > 0, r.lost ? `${num(r.lost)} of ${num(r.open)} never got a second message.` : r.open ? 'Everyone heard from you again.' : `Everyone ${w.booked}.`),
    mark('list', unknown, unknown ? 'Nobody can say who is still waiting.' : 'You could tell us who heard back.'),
  ];
}

export const FORM = {
  title: 'Get five messages for the patients who went quiet',
  text: 'Copy one, change a word or two, and send it today. Tell us where to reach you, and they’re yours.',
  name: 'Your name', email: 'Your email address', phone: 'Your WhatsApp number, with the country code', phoneHint: '+971 50 000 0000',
  whatsappNote: 'Without this tick, you’ll only hear from us by email.',
  /** Shown before they send. It has to stay true: what is kept is in src/lib/leads (checkDone). */
  notice: 'We keep these details and your answers, so Ismail knows your numbers before writing to you about them. Your answers decide which next step we suggest, and who hears from us first.',
  place: 'We also note where you found our link.',
  mailed: 'We’ll email you a copy too.',
  button: 'Show me the five messages', skip: 'No, thank you. What should I do next?',
  failed: 'We couldn’t save your details just now, but the messages are yours. Here they are.',
  errors: { name: 'Please enter your name.', email: 'Please enter your full email address, like name@example.com.', phone: 'Please enter your WhatsApp number with its country code, like +971 50 000 0000.' },
};

// ---------- the five ready messages ----------

export interface Ready { title: string; when: string; words: string }
/** They don't repeat the three replies that come with the audit: a price question, a late-night message and "let me think about it". */
export const messages = (sells: What): Ready[] => {
  const it = forMessage[sells as Sells];
  return [
    { title: 'When you’re answering late', when: 'For everyone who is still waiting for a first reply',
      words: `Hello [name], this is [your name] at [practice]. You asked us about ${it} on [day], and you should have heard from us sooner. I’m sorry.\n\nAre you still looking? If you are, tell me the one thing you’d most like to know, and I’ll answer it myself today.` },
    { title: 'The second message', when: 'Two days after your reply, when they’ve gone quiet',
      words: `Hello [name], it’s [your name] at [practice]. Did my message about ${it} answer your question?\n\nSometimes it’s the cost, sometimes it’s the time, and sometimes it’s whether it will hurt. Tell me which one is on your mind, and I’ll give you a straight answer.` },
    { title: 'After a missed call', when: 'Within ten minutes of the call you missed',
      words: 'Hello, this is [your name] at [practice]. You called just now and we missed you. I’m sorry about that.\n\nWhat can I help you with? You can write to me here, or tell me a good time and I’ll call you back.' },
    { title: 'One week later', when: 'When the second message got no answer',
      words: `Hello [name], it’s [your name] at [practice]. You asked about ${it} last week, and I kept your question.\n\nWould a short visit help? The dentist can look, and tell you what’s possible for you. I have [day] at [time], or [day] at [time]. If now isn’t the time, that’s fine too.` },
    { title: 'The last friendly message', when: 'Two weeks later. After this one, stop',
      words: `Hello [name], it’s [your name] at [practice]. I won’t keep writing, because you may have decided already.\n\nIf you’re still thinking about ${it}, send me one word here, any time, and we’ll carry on from where we stopped. If you’ve found your dentist, I’m glad for you.` },
  ];
};
export const MESSAGE_RULES = ['Send them only to people who agreed to hear from your practice.', 'If someone says no, thank them and stop.', 'Fill in the [square brackets] before you send.'];

// ---------- screen 7: what's next ----------

export const SECOND_CALL = 'Something else on your mind?';
export interface Step {
  title: string; text: string[]; button: string; kind: 'call' | 'plan'; small?: { title: string; text: string; link: string; href: string };
  /** The three messages to send tonight, for someone who isn't offered the call. Left out when nobody went quiet. */
  free?: { title: string; text: string; button: string; href: string; plan: string };
}

export const AUDIT_NAME = 'The Lost Patient Audit', PLAN_NAME = 'The One-Sitting Practice Plan';
export const AUDIT_GUARANTEE = `If we can’t show you at least $${AUDIT} a month slipping away, you get your money back.`;
export const PLAN_MESSAGE = `Hi Ismail, I’ve just done the Lost Patient Check. I’d like ${PLAN_NAME.replace(/^The /, 'the ')}, online. When can we do it?`;

const PLAN_IS = `${PLAN_NAME} is one online conversation, 60 to 75 minutes, made for your practice. You leave knowing what to do first, and we stay with you for 2 weeks after it. It’s $${PLAN}.`;
const PLAN_WHY: Record<Reason, (a: Answers) => [string, string]> = {
  nobody: () => ['First, get people to ask', 'You don’t have a follow-up problem yet. You need a clear offer, and one place where patients see it.'],
  few: (a) => ['You don’t need a big system yet', `With ${num(a.asked)} ${a.asked === 1 ? 'enquiry' : 'enquiries'} in a month, each person matters more, and one good plan will do more for you than an audit.`],
  worth: () => ['Start with one good plan', 'For what one patient is worth to you today, a full audit is more than you need. One good plan is enough to start.'],
  decides: () => ['Show this to the person who decides', 'Your number will mean the most to them. Do this first, before you spend anything.'],
};

/** The words that change with the business. */
interface Offers { why: Record<Reason, (a: Answers) => [string, string]>; planIs: string; audit: string; one: string; holding: string; finds: string; winBack: string; /** Where the guarantee is explained. */ guarantee: string }

export function stepFrom(a: Answers, r: Result, w: Offers): Step {
  if (r.next === 'plan') {
    const [title, why] = w.why[r.reason!](a);
    // Someone who loses almost nothing is told so, whatever we sell.
    const more = r.reason === 'decides' ? ['When you both want a plan, we can make it with you.'] : r.kind === 'clear' ? ['Your replies are in good shape, so there’s no hurry to buy anything. If you want help with what comes next, this is where we’d start.']
      : r.usd !== undefined && r.usd < PLAN ? ['Last month cost you less than this plan does, so there’s no hurry to buy it.'] : [];
    if (!r.open) return { kind: 'plan', title, text: [why, ...more, w.planIs], button: 'Ask for my plan' };
    return {
      kind: 'plan', title, text: [why], button: 'Ask for my plan',
      free: {
        title: 'Three messages to send tonight', text: `${r.open === 1 ? 'One person asked last month and didn’t' : `${num(r.open)} people asked last month and didn’t`} say yes. Find where each one stopped, copy the message that fits, and send it before you close. It’s free.`,
        button: 'Open the three messages', href: w.winBack, plan: [...more, w.planIs].join(' '),
      },
    };
  }
  const audit = { title: w.audit, link: 'How the guarantee works', href: w.guarantee };
  if (r.next === 'keep') return {
    kind: 'call', title: 'Keep your money this month', button: 'Book a Growth Call',
    text: [`We sell an audit for $${AUDIT} that finds what slips away. ${r.kind === 'clear' ? 'Your check found nothing it could win back.' : 'Your check found less than that.'} So we won’t offer it to you today.`,
      `Do this check again next month. If the number grows, you’ll see it early. And if something else is holding ${w.holding} back, we can talk about it on a free 20-minute Growth Call.`],
  };
  return {
    kind: 'call', title: 'Don’t let next month cost the same', button: 'Book a Growth Call',
    text: ['Some of the people who asked last month may still be deciding. With every week that passes, it gets harder to write back to them.',
      `On a free 20-minute Growth Call, Ismail looks at your numbers with you, and you agree the first thing to fix. ${a.decides === 'together' ? 'Your partner is welcome too. ' : ''}We only need counts, never a ${w.one}’s name.`],
    small: { ...audit, text: `If the call shows it’s worth it, the audit comes next. ${w.finds} It’s $${AUDIT}, paid once. ${AUDIT_GUARANTEE}` },
  };
}
export const nextStep = (a: Answers, r: Result): Step => stepFrom(a, r, {
  why: PLAN_WHY, planIs: PLAN_IS, audit: AUDIT_NAME, one: 'patient', holding: 'your practice', winBack: '/win-back/dental', guarantee: '/pricing#audit-guarantee',
  finds: 'In 10 working days you’ll know where your patients slip away, what it costs you, and what to fix first.',
});

export const READY_TITLE = ['Your five messages', 'are ready.'] as const;
export const FITS = FIT;

/** A made-up chat. The lines arrive one by one. */
export const CHAT: Words['CHAT'] = {
  name: 'Your practice', them: 'The patient', you: 'The practice',
  lines: [
    ['time', 'Tuesday, 9:14 PM'], ['them', 'Hi! How much are clear aligners? I’ve been thinking about it for months.'],
    ['time', 'Wednesday, 3:20 PM'], ['you', 'Hello, it depends. You can come in for a check.'],
    ['time', 'The next Monday, 10:05 AM'], ['you', 'Hello, are you still interested?'],
    ['them', 'Thanks, I started last week with another dentist.'],
  ],
};

export const dental: Words = {
  TOOL: 'lost-patient-check', LOOK: 'dental', NAME, COPY, HEADLINE_WORDS, CHAT, KEY, CANT_TELL, CURRENCY_NAMES, CURRENCIES, SELLS_ASK, DECIDES_ASK, SPEED_ASK, screenTitles, ask, errors, FORM, MARK_WORDS,
  MESSAGE_RULES, MISTAKE, READY_TITLE, PLAN_MESSAGE, PLAN_HREF: '/pricing#start-small', AUDIT_NAME, PLAN_NAME, lastMonth, marks, messages, nextStep, num, reveal,
};
