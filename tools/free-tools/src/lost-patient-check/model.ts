// The Lost Patient Check, and its twin for every other business, the Lost Customer Check: the sum, the three mistakes and who fits a Growth Call. No words and no screens, so the
// website reads this file too (src/lib/leads) and the lead card always agrees with what the owner saw.
// The sum has the same three numbers as the one behind the audit's guarantee (src/content/papers.ts): the patients nobody went
// back to, times how many usually book, times what one is worth. Here "usually" is counted from everyone who asked, because
// an owner who never writes twice has no other group to count. So this number never comes out above the audit's.

export const SELLS = ['braces', 'aligners', 'implants', 'all', 'other'] as const;
/** The Lost Customer Check asks what kind of business it is instead. Only "other" sounds alike, and here it is "another", so the answers always say which check they came from. */
export const TRADES = ['homes', 'food', 'school', 'beauty', 'trade', 'shop', 'service', 'another'] as const;
export const DECIDES = ['me', 'together', 'other'] as const;
export const SPEEDS = ['minutes', 'hour', 'sameday', 'nextday', 'depends'] as const;
export const CURRENCIES = ['USD', 'AED', 'SAR'] as const;
export const GENERAL_CURRENCIES = ['USD', 'GBP', 'EUR', 'CAD', 'AED', 'SAR'] as const;
export const HEADLINES = ['a', 'b'] as const;
export type Sells = (typeof SELLS)[number];
export type Trade = (typeof TRADES)[number];
export type Decides = (typeof DECIDES)[number];
export type Speed = (typeof SPEEDS)[number];
export type Currency = (typeof GENERAL_CURRENCIES)[number];
export type Headline = (typeof HEADLINES)[number];

/** Counts only. Nothing here can hold a patient's or a customer's name. */
export interface Answers {
  sells: Sells | Trade; decides: Decides;
  asked: number; booked: number; worth: number; currency: Currency;
  /** Left out when there is nobody to reply to. */
  speed?: Speed;
  /** Of the people who didn't book, how many heard from the practice again or said no. "unknown": nobody keeps a list. */
  second?: number | 'unknown';
}

export const isTrade = (v: unknown): v is Trade => TRADES.includes(v as Trade);
export const pathwayOf = (a: Pick<Answers, 'sells'>): 'dental' | 'general' => (isTrade(a.sells) ? 'general' : 'dental');

/** Dirhams and riyals are fixed to the dollar by their central banks. The other three move: these come from the European Central Bank's rates
 *  of Dec 31, 2026. They only decide who fits and the "about" figure in dollars, so a small change in a rate doesn't matter. */
export const PER_DOLLAR: Record<Currency, number> = { USD: 1, AED: 3.6725, SAR: 3.75, GBP: 0.787, EUR: 0.945, CAD: 1.443 };
export const inDollars = (amount: number, currency: Currency) => amount / PER_DOLLAR[currency];

/** Who fits a Growth Call and the audit, agreed on Dec 31, 2026. */
export const FIT = { asked: 20, worth: 1000 } as const;
/** The same question for every other business: 20 people ask, they decide, and by their own numbers at least the price of the audit slips away.
 *  There is no worth on its own, because a food business with 200 small orders can lose as much as a builder with 20 big jobs.
 *  When nobody bought there is no sum, so the people who asked have to be worth $4,000 together: if half never hear back and one in four buys,
 *  that is $500. The call sheet has the same bar (src/content/growth-call.ts), and a test compares them. */
export const GENERAL_FIT = { asked: 20, together: 4000 } as const;
/** What the audit costs, and has to find to be worth it. A test compares it with the Services page. */
export const AUDIT = 499;
/** What the smaller plan costs online. */
export const PLAN = 99.99;

export type Mistake = 'late' | 'one' | 'list' | 'none';
/** "none": nobody asked. "nobooking": people asked and nobody booked, so there is no usual share to use. "unknown": they can't say who heard back. */
export type Kind = 'none' | 'nobooking' | 'unknown' | 'clear' | 'small' | 'loss';
/** "call": the Growth Call. "keep": they fit, but there is too little to win back. "plan": the smaller offer. */
export type Next = 'call' | 'keep' | 'plan';
export type Reason = 'nobody' | 'decides' | 'few' | 'worth';

export interface Result {
  kind: Kind;
  /** People who asked and didn't book, those who were written to again (or said no), and those nobody went back to. */
  open: number; again: number; lost: number;
  /** How many of those might have booked, on average, and what that comes to in their own currency and in dollars. Not there when it can't be worked out. */
  patients?: number; amount?: number; usd?: number; half?: number; year?: number;
  /** Only when they can't say: the most it could be, if nobody was written to again. */
  most?: number;
  mistake: Mistake; late: boolean;
  next: Next; reason?: Reason;
}

/** Rounds down, so the number on the screen is never above the sum. */
export function tidy(amount: number): number {
  const step = amount < 1_000 ? 10 : amount < 10_000 ? 50 : amount < 100_000 ? 100 : 1_000;
  const whole = Math.round(amount * 100) / 100;
  return Math.floor(whole / step) * step || Math.floor(whole);
}

export const isLate = (speed?: Speed) => speed === 'sameday' || speed === 'nextday' || speed === 'depends';

export function check(a: Answers): Result {
  const open = Math.max(0, a.asked - a.booked), unknown = open > 0 && a.second === 'unknown';
  const again = unknown ? 0 : Math.min(open, typeof a.second === 'number' ? a.second : open), lost = unknown ? open : open - again;
  const late = a.asked > 0 && isLate(a.speed);

  const sum = (people: number) => (people * a.booked * a.worth) / a.asked;
  // When they can't say, half of them is only an "if", and the screen says so.
  const people = unknown ? open / 2 : lost;
  const known = a.asked > 0 && a.booked > 0;
  const amount = known ? sum(people) : undefined, usd = amount === undefined ? undefined : inDollars(amount, a.currency);

  const mistake: Mistake = !a.asked ? 'none' : unknown ? 'list' : lost > 0 && lost * 2 >= open ? 'one' : late ? 'late' : lost > 0 ? 'one' : 'none';
  const kind: Kind = !a.asked ? 'none' : unknown && known ? 'unknown' : lost === 0 ? 'clear' : !known ? 'nobooking' : usd! < AUDIT ? 'small' : 'loss';
  const worth = inDollars(a.worth, a.currency), general = pathwayOf(a) === 'general';
  const few = a.asked < (general ? GENERAL_FIT : FIT).asked;
  const little = !general ? worth < FIT.worth : kind !== 'clear' && (usd === undefined ? worth * a.asked < GENERAL_FIT.together : usd < AUDIT);
  const reason: Reason | undefined = !a.asked ? 'nobody' : a.decides === 'other' ? 'decides' : few ? 'few' : little ? 'worth' : undefined;
  const next: Next = reason ? 'plan' : kind === 'clear' || kind === 'small' || (kind === 'unknown' && usd! < AUDIT) ? 'keep' : 'call';

  return {
    kind, open, again, lost, mistake, late, next, ...(reason && { reason }),
    ...(amount !== undefined && { patients: (people * a.booked) / a.asked, amount, usd, half: amount / 2, year: amount * 12 }),
    ...(unknown && known && { most: sum(open) }),
  };
}

const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most ? v : undefined);
const oneOf = <T extends string>(list: readonly T[], v: unknown) => (list.includes(v as T) ? (v as T) : undefined);
export const MOST = { asked: 100_000, worth: 10_000_000 } as const;

/** Reads answers that came over the internet. Anything that doesn't add up is refused, never guessed. */
export function readAnswers(given: unknown): Answers | null {
  const g = (given && typeof given === 'object' ? given : {}) as Record<string, unknown>;
  const sells = oneOf([...SELLS, ...TRADES], g.sells), decides = oneOf(DECIDES, g.decides), currency = oneOf<Currency>(isTrade(g.sells) ? GENERAL_CURRENCIES : CURRENCIES, g.currency);
  const asked = whole(g.asked, MOST.asked), booked = whole(g.booked, MOST.asked), worth = whole(g.worth, MOST.worth);
  if (!sells || !decides || !currency || asked === undefined || booked === undefined || worth === undefined || booked > asked) return null;
  if (!asked) return { sells, decides, asked, booked, worth, currency };
  const speed = oneOf(SPEEDS, g.speed), open = asked - booked;
  if (!speed || !worth) return null;
  if (!open) return { sells, decides, asked, booked, worth, currency, speed };
  const second = g.second === 'unknown' ? 'unknown' as const : whole(g.second, open);
  return second === undefined ? null : { sells, decides, asked, booked, worth, currency, speed, second };
}
