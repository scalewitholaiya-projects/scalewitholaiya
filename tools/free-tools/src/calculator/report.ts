// Turns a calculation into sentences. Screen, PDF, email and plain-text copy all
// use this, so they cannot disagree. Pure: dates come in as arguments.
import { dates, formatCompleted, parseDate } from '../dates.ts';
import { ACTIONS, COPY, COPY_VERSION, FIND, SETUP, UNITS, fieldWording, many, monthName } from './data.v1.ts';
import { abs, compare, div, frac, mul, sign, toFixed } from '../fraction.ts';
import type { Fraction } from '../fraction.ts';
import { activeFields, moneyPlaces } from './model.ts';
import type { Case, Entry, Field, Result } from './model.ts';

const number = (a: Fraction, places = 2) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: places }).format(toFixed(a, places) as unknown as number);
const HUNDRED = frac(100);

/** codes: write "NGN 500" instead of "₦500", for places that lack the symbol. */
export function moneyFormat(currency: string, codes = false) {
  const places = moneyPlaces(currency);
  const format = new Intl.NumberFormat('en-GB', {
    style: 'currency', currency, currencyDisplay: codes ? 'code' : 'narrowSymbol',
    minimumFractionDigits: places, maximumFractionDigits: places, trailingZeroDisplay: 'stripIfInteger',
  } as Intl.NumberFormatOptions);
  return (a: Fraction) => format.format(toFixed(a, places) as unknown as number);
}

export interface ReportView {
  headline: string;
  lead: string;
  notice: string | null;
  numbers: { value: string; label: string }[];
  scope: string[];
  find: { topic: string; how: string }[];
  compare: { label: string; today: string; after: string }[];
  keepNote: string;
  capacity: string | null;
  cases: { label: string; rows: { label: string; value: string; low: boolean }[] }[];
  costs: { question: string; answer: string }[];
  totals: { label: string; value: string }[];
  months: { month: number; value: string }[];
  actions: { icon: string; title: string; text: string; measure: string }[];
  plan: { days: string; dates: string; title: string; text: string }[];
  planNotes: string[];
  assumptions: string[];
  derivation: string[];
  inputs: { question: string; answer: string }[];
}

const plural = (count: string, one: string, more: string) => `${count} ${count === '1' ? one : more}`;
/** "9 more sales", "3 fewer sales" or "no extra sales". */
const salesChange = (a: Fraction) => {
  const n = number(abs(a));
  return n === '0' ? 'no extra sales' : `${n} ${sign(a) < 0 ? 'fewer' : 'more'} ${n === '1' ? 'sale' : 'sales'}`;
};

export function setupAnswers(e: Entry): { question: string; answer: string }[] {
  const pick = (key: 'mode' | 'evidence' | 'basis') => SETUP[key].options.find((o) => o.value === e[key])!.label;
  return [
    { question: SETUP.unit.question, answer: e.unit === 'other' ? e.unitName.trim() : UNITS[e.unit || 'other'].label },
    { question: SETUP.currency.question, answer: e.currency },
    { question: SETUP.month.question, answer: monthName(e.month) },
    { question: SETUP.mode.question, answer: pick('mode') },
    { question: SETUP.evidence.question, answer: pick('evidence') },
    { question: SETUP.basis.question, answer: pick('basis') },
  ];
}

export function fieldAnswer(f: Field, e: Entry): string {
  if (e.unknown[f]) return 'I don’t know yet';
  const raw = (e.values[f] ?? '').trim();
  if (!raw) return f === 'K' ? 'Not sure' : 'No answer';
  const { suffix } = fieldWording(f, e);
  if (suffix === 'money') return `${e.currency} ${raw}`;
  if (suffix === 'of100') return `${raw} out of 100`;
  return suffix === 'months' ? plural(raw, 'month', 'months') : raw;
}

export function fieldAnswers(e: Entry, screen: 'today' | 'change'): { question: string; answer: string }[] {
  const list = activeFields(e, screen).map((f) => ({ question: fieldWording(f, e).question, answer: fieldAnswer(f, e) }));
  if (screen === 'change' && e.mode === 'detailed' && e.sameClose) {
    list.splice(1, 0, { question: 'After a proper conversation, how many could end in a sale?', answer: 'The same share as today' });
  }
  return list;
}

export function buildReport(r: Result, planStart = '', codes = false): ReportView {
  const { entry: e, derived: d, inputs: i } = r;
  const money = moneyFormat(e.currency, codes);
  const x = many(e);
  const month = monthName(e.month);
  const guess = e.evidence === 'estimate';
  const start = parseDate(planStart);

  const view: ReportView = {
    headline: 'Let’s get your real numbers first',
    lead: 'Some numbers are missing, so we won’t guess what this is worth. The list below shows how to find each one.',
    notice: r.provisional ? (guess ? 'These numbers started as a guess, so treat the result as a rough idea.' : 'Some of these numbers came from memory, so treat the result as a rough idea.') : null,
    numbers: [],
    scope: [
      `Money is in ${e.currency}. The numbers are for ${month}.`,
      `It counts ${x}, and only each new customer’s first purchase.`,
      e.basis === 'target' ? 'The “after” numbers are what you hope for. They haven’t happened yet.' : 'You compared numbers from before and after. That alone can’t prove the change caused the difference.',
    ],
    find: [...new Map(r.missing.map((f) => [FIND[f].topic, FIND[f]])).values()],
    compare: [], keepNote: '', capacity: null, cases: [], costs: [], totals: [], months: [],
    actions: r.actions.map((id) => ACTIONS[id]),
    plan: [], planNotes: [
      'Stop straight away if a message goes to the wrong person, makes a wrong promise, or reaches someone who didn’t agree to it.',
      'Only a few customers this month? Keep counting for longer, and use plain numbers like “3 out of 7”.',
    ],
    assumptions: [], derivation: [],
    inputs: [...setupAnswers(e), ...fieldAnswers(e, 'today'), ...fieldAnswers(e, 'change')],
  };
  const first = view.actions[0];
  view.plan = [
    { days: 'Days 1 to 7', dates: dates(start, 1, 7), title: 'See where you are', text: `Count this every day: ${first.measure.charAt(0).toLowerCase()}${first.measure.slice(1)}. Note who is in charge, and anything unusual.` },
    { days: 'Days 8 to 14', dates: dates(start, 8, 14), title: 'Fix it by hand', text: first.text },
    { days: 'Days 15 to 21', dates: dates(start, 15, 21), title: 'Try a little help', text: 'Test one message or reminder written by AI on ten made-up customers. A person checks every one.' },
    { days: 'Days 22 to 30', dates: dates(start, 22, 30), title: 'Compare', text: 'Count the same thing again over a similar number of days. Better? Keep it. Not better? Change it or stop.' },
  ];
  if (!d || !i) {
    if (r.missing.length === 1 && r.missing[0] === 'N' && !e.unknown.N) {
      view.lead = `You counted no ${x} in ${month}, so there is nothing to compare yet. Count another full month, then come back.`;
    }
    return view;
  }

  const P = number(i.P);
  const months = plural(P, 'month', 'months');
  const { monthly, delta, net } = d.full;
  const outOf = (a: Fraction) => `${number(mul(a, HUNDRED))} out of 100`;
  const better = (a: Fraction) => (sign(a) < 0 ? `${money(abs(a))} less` : `${money(a)} more`);
  const ahead = (a: Fraction) => (sign(a) < 0 ? `${money(abs(a))} behind` : sign(a) > 0 ? `${money(a)} ahead` : 'No better or worse off');
  const costEvery = `${money(i.C)} in new monthly costs`;

  view.headline = sign(i.N) === 0 ? 'Count one full month first'
    : sign(delta) < 0 ? 'This change could mean fewer sales'
    : sign(d.full.uncapped) === 0 ? 'These numbers show no extra sales'
    : sign(delta) === 0 ? 'You have no room for more sales yet'
    : sign(monthly) <= 0 ? 'More sales, but no extra money left'
    : sign(net) <= 0 ? `It helps, but ${months} may be too short`
    : `This could be worth ${money(monthly)} a month`;
  view.lead = `If sales go from ${number(mul(i.base, HUNDRED))} to ${number(mul(i.candidate, HUNDRED))} out of every 100 ${x}, as you typed, that means about ${salesChange(delta)} a month. After ${costEvery}, you would keep ${sign(monthly) === 0 ? 'the same as now' : `${better(monthly)} each month`}.`;
  view.numbers = [
    { value: `${sign(delta) > 0 ? '+' : ''}${number(delta)}`, label: 'sales each month' },
    { value: `${sign(monthly) > 0 ? '+' : ''}${money(monthly)}`, label: 'left for you each month' },
  ];

  const row = (label: string, a: string, b: string) => ({ label, today: a, after: b });
  const counted = (rate: Fraction) => number(mul(i.N, rate));
  view.compare = [row(`${x.charAt(0).toUpperCase()}${x.slice(1)}`, number(i.N), number(i.N))];
  if (e.mode === 'detailed') {
    const pct = (f: Field) => div(rateOf(e, f), HUNDRED);
    const e0 = e.how === 'counts' ? div(rateOf(e, 'engaged'), i.N) : pct('E0');
    view.compare.push(row('Proper conversations', counted(e0), counted(pct('E1'))));
  }
  view.compare.push(
    row('How many buy', outOf(i.base), outOf(i.candidate)),
    row('Sales', number(d.baselineSales), number(d.candidateSales)),
    row('Money coming in', money(d.currentRevenue), money(d.newRevenue)),
    row('What you keep', money(mul(d.baselineSales, d.unit)), money(addMonthly(d.baselineSales, d.unit, monthly))),
  );
  view.keepNote = '“What you keep” is what’s left after delivering each sale and paying for the change. Rent, tax, your own pay and other bills still come out of it.';

  view.capacity = sign(d.unmet) > 0
    ? `You said you can handle ${number(i.K!)} extra sales a month. These numbers would bring ${number(d.full.uncapped)}, so ${number(d.unmet)} would have to wait or go elsewhere. We only counted the ones you can handle.`
    : i.K ? null : 'You weren’t sure how many extra sales you can handle. Check that before you rely on this result.';

  const caseView = (label: string, c: Case) => ({
    label,
    rows: [
      { label: 'Sales a month', value: `${sign(c.delta) > 0 ? '+' : ''}${number(c.delta)}`, low: sign(c.delta) < 0 },
      { label: 'Money coming in', value: `${sign(c.revenue) > 0 ? '+' : ''}${money(c.revenue)}`, low: sign(c.revenue) < 0 },
      { label: 'Left for you each month', value: `${sign(c.monthly) > 0 ? '+' : ''}${money(c.monthly)}`, low: sign(c.monthly) < 0 },
      { label: `After ${months}`, value: ahead(c.net), low: sign(c.net) < 0 },
    ],
  });
  view.cases = [caseView('If nothing improves', d.none), caseView('If half of it happens', d.half), caseView('If all of it happens', d.full)];

  const p = d.payback;
  const sales = (n: bigint) => plural(number(frac(n)), 'extra sale', 'extra sales');
  const back = p.kind === 'none' ? `There is no setup cost to earn back.${sign(monthly) < 0 ? ` You would still lose ${money(abs(monthly))} each month.` : ''}`
    : p.kind === 'never' ? 'It doesn’t earn its cost back with these numbers.'
    : `After about ${plural(number(p.months, 1), 'month', 'months')}.${p.beyond ? ` That is later than the ${months} you chose.` : ''}`;
  const cannot = 'We can’t work this out, because no money is left from each sale';
  view.costs = [
    { question: `What would you spend over ${months}?`, answer: `${money(d.investment)} in total: ${money(i.S)} to set up, then ${money(i.C)} a month.` },
    { question: 'When would it earn its cost back?', answer: back },
    { question: 'How many extra sales cover the monthly cost?', answer: d.breakEvenOngoing === null ? `${cannot}.` : `${sales(d.breakEvenOngoing)} a month.` },
    { question: `How many cover everything over ${months}?`, answer: d.breakEvenPeriod === null ? (sign(d.unit) > 0 ? 'We can’t work this out, because the change has no working months in the time you chose.' : `${cannot}.`) : `${sales(d.breakEvenPeriod)} in each month the change is working.` },
    { question: 'For every 100 you spend, what comes back on top?', answer: d.roi ? (sign(d.roi) < 0 ? `You would lose ${number(abs(d.roi))} of every 100 you spend.` : `${number(d.roi)} for every 100 you spend.`) : 'You typed no costs, so there is nothing to compare with.' },
  ];
  view.totals = [
    { label: 'After your first 12 months', value: ahead(d.firstYearNet) },
    ...(compare(i.P, frac(12)) === 0 ? [] : [{ label: `After the ${months} you chose`, value: ahead(net) }]),
    { label: `Change in money coming in over ${months}`, value: money(d.periodRevenue) },
    { label: 'Change in money coming in over a full year, once it works', value: money(d.annualRevenue) },
  ];
  view.months = d.running.map((a, m) => ({ month: m, value: ahead(a) }));

  view.assumptions = [
    'Every month is like the one you picked. Real months go up and down.',
    'Money coming in is not profit. We show what you keep separately.',
    'We did not add anything for time saved, tax or people who buy again.',
    ...(sign(i.L) > 0 ? [`The change starts working after ${plural(number(i.L), 'month', 'months')}, but its monthly cost starts straight away.`] : []),
    ...(sign(i.C) === 0 && sign(i.S) === 0 ? ['You typed no costs. Add a fair price for your own time before you decide.'] : []),
    'This is an estimate from your own numbers. It is not a promise.',
  ];
  view.derivation = [
    `Share who buy today: ${outOf(i.base)}. With the change: ${outOf(i.candidate)}.${e.mode === 'detailed' ? ' That is the share you speak to, times the share of those who buy.' : ''}`,
    `Extra sales: ${number(i.N)} × (${number(mul(i.candidate, HUNDRED))} − ${number(mul(i.base, HUNDRED))}) ÷ 100 = ${number(d.full.uncapped)}.${sign(d.unmet) > 0 ? ` Limited to the ${number(i.K!)} you can handle.` : ''}`,
    `What you keep from one sale: ${money(i.V)} × ${outOf(i.M)} = ${money(d.unit)}.`,
    `Left each month: ${number(delta)} × ${money(d.unit)} − ${money(i.C)} = ${money(monthly)}.`,
    `Total spend: ${money(i.S)} + ${P} × ${money(i.C)} = ${money(d.investment)}.`,
    `After ${months}: ${number(d.activeMonths)} working months × ${money(d.full.gross)} − ${money(d.investment)} = ${money(net)}.`,
    `First 12 months: ${number(compare(i.L, frac(12)) >= 0 ? frac(0) : frac(12n - i.L.n))} working months × ${money(d.full.gross)} − 12 × ${money(i.C)} − ${money(i.S)} = ${money(d.firstYearNet)}.`,
    ...(p.kind === 'months' ? [`Earning it back: ${number(i.L)} + (${money(i.S)} + ${number(i.L)} × ${money(i.C)}) ÷ ${money(monthly)} = ${number(p.months)} months.`] : []),
    'We keep every number exact and only round what you see.',
    `Calculation rules ${r.rulesVersion}, wording ${COPY_VERSION}.`,
  ];
  return view;
}

const rateOf = (e: Entry, f: Field): Fraction => {
  const [whole, part = ''] = e.values[f]!.trim().replaceAll(',', '').split('.');
  return frac(BigInt(whole + part), 10n ** BigInt(part.length));
};
/** Today's keep plus the monthly change, which already includes the new cost. */
const addMonthly = (sales: Fraction, unit: Fraction, monthly: Fraction) => {
  const today = mul(sales, unit);
  return frac(today.n * monthly.d + monthly.n * today.d, today.d * monthly.d);
};

export function resultEmail(r: Result, firstName: string): { subject: string; lines: string[] } {
  const v = buildReport(r);
  return {
    subject: `${firstName}, here are your follow-up numbers`,
    lines: [
      `Hi ${firstName},`,
      'Thank you for using the follow-up calculator. Here is your result, so you don’t lose it.',
      `${v.headline}. ${v.lead}`,
      ...(v.notice ? [v.notice] : []),
      `Start here: ${v.actions[0].title}. ${v.actions[0].text}`,
      'Your full report is attached. These are estimates from your own numbers, not a promise.',
      'Ismail, Scale with Olaiya',
    ],
  };
}

export function reportText(r: Result, planStart = ''): string {
  const v = buildReport(r, planStart, true);
  const out: string[] = [];
  const section = (title: string, lines: string[]) => { if (lines.length) out.push('', title.toUpperCase(), ...lines); };
  out.push(`${COPY.brand} · ${COPY.toolName}`, formatCompleted(r.completedAt));
  if (r.sample) out.push(COPY.sampleLabel);
  section(v.headline, [v.lead, ...(v.notice ? [v.notice] : [])]);
  section('What this covers', v.scope);
  section('Numbers to find', v.find.map((f) => `- ${f.topic}: ${f.how}`));
  moneyText(v, section);
  section('What to do first', v.actions.flatMap((a, n) => [`${n + 1}. ${a.title}`, `   ${a.text}`, `   What to count: ${a.measure}`]));
  section('Your next 30 days', [...v.plan.map((p) => `${p.days}${p.dates ? ` (${p.dates})` : ''}: ${p.title}. ${p.text}`), ...v.planNotes]);
  section('What we assumed', v.assumptions);
  section('How we worked this out', v.derivation);
  section('Your answers', v.inputs.map((a) => `${a.question} ${a.answer}`));
  return out.join('\n');
}

export function moneyText(v: ReportView, section: (title: string, lines: string[]) => void): void {
  section('Today and with the change, each month', [...v.compare.map((c) => `${c.label}: ${c.today} today, ${c.after} with the change`), ...(v.keepNote ? [v.keepNote] : [])]);
  if (v.capacity) section('Can you handle it?', [v.capacity]);
  section('What if it doesn’t go to plan?', v.cases.flatMap((c) => [c.label, ...c.rows.map((l) => `   ${l.label}: ${l.value}`)]));
  section('Costs, and earning them back', v.costs.map((c) => `${c.question} ${c.answer}`));
  section('Over time', v.totals.map((t) => `${t.label}: ${t.value}`));
}
