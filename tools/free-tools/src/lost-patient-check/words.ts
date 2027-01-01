// What a check needs to have words for. The screens (screens.ts) hold none of their own that belong to one kind of business.
import type * as dental from './data.v1.ts';
import type { Answers, Currency, Headline, Mistake, Result, Sells, Trade } from './model.ts';

export interface Words {
  TOOL: 'lost-patient-check' | 'lost-customer-check';
  /** Teeth and brackets, or chat bubbles. */
  LOOK: 'dental' | 'general';
  NAME: string; COPY: typeof dental.COPY; HEADLINE_WORDS: Record<Headline, [string, string]>;
  CHAT: { name: string; them: string; you: string; lines: [who: 'them' | 'you' | 'time', words: string][] };
  KEY: typeof dental.KEY; CANT_TELL: string; CURRENCY_NAMES: Record<Currency, string>; CURRENCIES: readonly Currency[];
  SELLS_ASK: { ask: string; options: { value: string; label: string }[] }; DECIDES_ASK: { ask: string; options: { value: string; label: string }[] }; SPEED_ASK: { ask: string; help: string; options: { value: string; label: string }[] };
  screenTitles: { practice: string[]; month: (m: string) => string[]; replies: (m: string) => string[] };
  ask: { asked: (a: { sells: Sells | Trade }, m: string) => string[]; booked: string[]; worth: string[]; second: (open: number) => string[] };
  errors: typeof dental.errors; FORM: typeof dental.FORM; MARK_WORDS: typeof dental.MARK_WORDS; MESSAGE_RULES: string[]; MISTAKE: Record<Mistake, (typeof dental.MISTAKE)[Mistake]>; READY_TITLE: readonly [string, string];
  PLAN_MESSAGE: string; AUDIT_NAME: string; PLAN_NAME: string;
  /** A page with more about the smaller plan, where there is one. */
  PLAN_HREF?: string;
  lastMonth: (now?: Date) => string; num: (n: number) => string;
  marks: (a: Answers, r: Result) => dental.Mark[]; messages: (sells: Sells | Trade) => dental.Ready[]; nextStep: (a: Answers, r: Result) => dental.Step; reveal: (a: Answers, r: Result, m: string) => dental.Reveal;
}
