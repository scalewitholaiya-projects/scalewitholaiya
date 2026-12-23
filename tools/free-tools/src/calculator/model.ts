// The calculator's rules, from 02_Revenue.md. No wording and no screen code.
import { ZERO, add, ceil, compare, div, frac, min, mul, parse, sign, sub } from '../fraction.ts';
import type { Fraction } from '../fraction.ts';

export const RULES_VERSION = '1.0';

export type Field = 'N' | 'engaged' | 'wins' | 'E0' | 'R0' | 'B0' | 'V' | 'cost' | 'M' | 'E1' | 'R1' | 'B1' | 'C' | 'S' | 'K' | 'L' | 'P';
export type Unit = 'enquiry' | 'visit' | 'quote' | 'order' | 'other';

/** Exactly what the visitor chose and typed. */
export interface Entry {
  unit: Unit | '';
  unitName: string;
  currency: string;
  /** yyyy-mm */
  month: string;
  /** detailed: conversations are counted separately from sales. */
  mode: 'detailed' | 'direct' | '';
  evidence: 'records' | 'partial' | 'estimate' | '';
  basis: 'measured' | 'target' | '';
  how: 'counts' | 'percent';
  margin: 'cost' | 'percent';
  sameClose: boolean;
  values: Partial<Record<Field, string>>;
  unknown: Partial<Record<Field, boolean>>;
}
export const emptyEntry = (): Entry => ({
  unit: '', unitName: '', currency: '', month: '', mode: '', evidence: '', basis: '',
  how: 'counts', margin: 'cost', sameClose: true, values: { L: '0', P: '12' }, unknown: {},
});

// ---------- currency ----------

const CURRENCIES = new Set(Intl.supportedValuesOf('currency'));
export const currencyList = () => [...CURRENCIES];
export const isCurrency = (code: string) => CURRENCIES.has(code);
export const moneyPlaces = (code: string) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;

// ---------- reading entries ----------

const COUNTS: Field[] = ['N', 'engaged', 'wins', 'K'];
const RATES: Field[] = ['E0', 'R0', 'B0', 'E1', 'R1', 'B1', 'M'];
const MONTHS: Field[] = ['L', 'P'];
/** These can be ticked "I don't know yet". K may simply be left empty. */
export const canBeUnknown = (f: Field) => f !== 'K' && !MONTHS.includes(f);

/** Only the questions in use. Anything typed in another mode is ignored. */
export function activeFields(e: Entry, screen: 'today' | 'change'): Field[] {
  const detailed = e.mode === 'detailed';
  if (screen === 'change') return [...(detailed ? (e.sameClose ? ['E1'] : ['E1', 'R1']) : ['B1']), 'C', 'S', 'K', 'L', 'P'] as Field[];
  const today = e.how === 'counts' ? (detailed ? ['engaged', 'wins'] : ['wins']) : detailed ? ['E0', 'R0'] : ['B0'];
  return ['N', ...today, 'V', e.margin === 'cost' ? 'cost' : 'M'] as Field[];
}

export type Read = { value: Fraction } | { error: string } | { unknown: true } | { empty: true };

const BILLION = frac(1_000_000_000);
const TRILLION = frac(1_000_000_000_000);
const HUNDRED = frac(100);

export function readField(e: Entry, f: Field): Read {
  if (canBeUnknown(f) && e.unknown[f]) return { unknown: true };
  const raw = (e.values[f] ?? '').trim();
  if (!raw) {
    if (f === 'K') return { empty: true };
    return { error: canBeUnknown(f) ? 'Please type a number, or tick “I don’t know yet”.' : 'Please type a number of months.' };
  }
  if (raw.startsWith('-')) return { error: 'This can’t be below zero.' };
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(raw)) return { error: 'Please use digits only, for example 1500 or 12.5.' };
  const text = raw.replaceAll(',', '');
  if (text.length > 30) return { error: 'That number is too long.' };
  const value = parse(text);
  const places = text.split('.')[1]?.length ?? 0;

  if (COUNTS.includes(f) || MONTHS.includes(f)) {
    if (places && value.d !== 1n) return { error: 'Please use a whole number.' };
    if (f === 'L' && compare(value, frac(12)) > 0) return { error: 'Please choose from 0 to 12 months.' };
    if (f === 'P' && (sign(value) === 0 || compare(value, frac(36)) > 0)) return { error: 'Please choose from 1 to 36 months.' };
    if (compare(value, BILLION) > 0) return { error: 'That number is too big for this calculator.' };
  } else if (RATES.includes(f)) {
    if (compare(value, HUNDRED) > 0) return { error: 'This can’t be more than 100 out of 100.' };
    if (places > 4) return { error: 'Please use no more than 4 digits after the point.' };
  } else {
    if (compare(value, TRILLION) > 0) return { error: 'That amount is too big for this calculator.' };
    const allowed = isCurrency(e.currency) ? moneyPlaces(e.currency) : 2;
    if (places > allowed) return { error: allowed ? `Please use no more than ${allowed} digits after the point.` : `${e.currency} has no smaller coins, so please use a whole number.` };
  }

  // Checks against another answer, only when that answer is itself readable.
  const other = (g: Field) => { const r = readField(e, g); return 'value' in r ? r.value : null; };
  const limit = f === 'engaged' ? other('N') : f === 'wins' ? other(e.mode === 'detailed' ? 'engaged' : 'N') : f === 'cost' ? other('V') : null;
  if (limit && compare(value, limit) > 0) {
    if (f === 'cost') return { error: 'This is more than the customer pays, so every sale loses money. Fix the price or the cost first. This calculator can’t help until then.' };
    return { error: `This can’t be more than the ${limit.n} you typed above.` };
  }
  return { value };
}

export type Setup = 'unit' | 'unitName' | 'currency' | 'month' | 'mode' | 'evidence' | 'basis';
export function setupErrors(e: Entry): Partial<Record<Setup, string>> {
  const out: Partial<Record<Setup, string>> = {};
  if (!e.unit) out.unit = 'Please choose one.';
  if (e.unit === 'other' && !e.unitName.trim()) out.unitName = 'Please type what you count.';
  if (!isCurrency(e.currency)) out.currency = 'Please type a three-letter money code, for example NGN, GBP or USD.';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(e.month)) out.month = 'Please choose a month.';
  for (const key of ['mode', 'evidence', 'basis'] as const) if (!e[key]) out[key] = 'Please choose one.';
  return out;
}
export function fieldErrors(e: Entry, screen: 'today' | 'change'): Partial<Record<Field, string>> {
  const out: Partial<Record<Field, string>> = {};
  for (const f of activeFields(e, screen)) { const r = readField(e, f); if ('error' in r) out[f] = r.error; }
  return out;
}

// ---------- the calculation ----------

export interface Inputs {
  N: Fraction; base: Fraction; candidate: Fraction; V: Fraction; M: Fraction;
  C: Fraction; S: Fraction; K: Fraction | null; L: Fraction; P: Fraction;
}
export interface Case { uncapped: Fraction; delta: Fraction; revenue: Fraction; gross: Fraction; monthly: Fraction; net: Fraction }
export type Payback = { kind: 'none' } | { kind: 'never' } | { kind: 'months'; months: Fraction; beyond: boolean };
export interface Derived {
  baselineSales: Fraction; candidateSales: Fraction; currentRevenue: Fraction; newRevenue: Fraction;
  unit: Fraction; full: Case; half: Case; none: Case;
  activeMonths: Fraction; periodRevenue: Fraction; investment: Fraction; roi: Fraction | null;
  annualRevenue: Fraction; firstYearNet: Fraction; payback: Payback;
  /** null means it cannot be worked out. */
  breakEvenOngoing: bigint | null; breakEvenPeriod: bigint | null;
  unmet: Fraction;
  /** Running total at the end of each month, from month 0. */
  running: Fraction[];
}

const YEAR = frac(12);
const atLeastZero = (a: Fraction) => (sign(a) < 0 ? ZERO : a);

export function calculate(i: Inputs): Derived {
  const unit = mul(i.V, i.M);
  const activeMonths = atLeastZero(sub(i.P, i.L));
  const investment = add(i.S, mul(i.P, i.C));
  const change = mul(i.N, sub(i.candidate, i.base));
  const scenario = (share: Fraction): Case => {
    const uncapped = mul(change, share);
    const delta = i.K ? min(uncapped, i.K) : uncapped;
    const gross = mul(delta, unit);
    return { uncapped, delta, revenue: mul(delta, i.V), gross, monthly: sub(gross, i.C), net: sub(mul(activeMonths, gross), investment) };
  };
  const full = scenario(frac(1));
  const baselineSales = mul(i.N, i.base);
  const candidateSales = add(baselineSales, full.delta);
  const upfront = add(i.S, mul(i.L, i.C));
  let payback: Payback = { kind: 'none' };
  if (sign(upfront) > 0) {
    if (sign(full.monthly) <= 0) payback = { kind: 'never' };
    else {
      const months = add(i.L, div(upfront, full.monthly));
      payback = { kind: 'months', months, beyond: compare(months, i.P) > 0 };
    }
  }
  const perMonth = mul(activeMonths, unit);
  return {
    baselineSales, candidateSales, currentRevenue: mul(baselineSales, i.V), newRevenue: mul(candidateSales, i.V),
    unit, full, half: scenario(frac(1, 2)), none: scenario(ZERO),
    activeMonths, periodRevenue: mul(activeMonths, full.revenue), investment,
    roi: sign(investment) > 0 ? mul(HUNDRED, div(full.net, investment)) : null,
    annualRevenue: mul(YEAR, full.revenue),
    firstYearNet: sub(sub(mul(atLeastZero(sub(YEAR, i.L)), full.gross), mul(YEAR, i.C)), i.S),
    payback,
    breakEvenOngoing: sign(unit) > 0 ? ceil(div(i.C, unit)) : null,
    breakEvenPeriod: sign(perMonth) > 0 ? ceil(div(investment, perMonth)) : null,
    unmet: sub(full.uncapped, full.delta),
    running: Array.from({ length: Number(i.P.n) + 1 }, (_, m) =>
      sub(sub(mul(atLeastZero(sub(frac(m), i.L)), full.gross), mul(frac(m), i.C)), i.S)),
  };
}

// ---------- the result ----------

export type ActionId = 'measure' | 'capacity' | 'trial' | 'recover' | 'sensitive' | 'pilot' | 'time';
export interface Result {
  assetId: '02'; rulesVersion: string; completedAt: string; sample: boolean;
  entry: Entry;
  /** Questions with no usable answer. Any here means no forecast at all. */
  missing: Field[];
  inputs: Inputs | null; derived: Derived | null;
  provisional: boolean;
  actions: ActionId[];
  exclusions: string[];
}

export function assess(entry: Entry, completedAt: string, sample = false): Result {
  const problems = { ...setupErrors(entry), ...fieldErrors(entry, 'today'), ...fieldErrors(entry, 'change') };
  if (Object.keys(problems).length) throw new Error(`Cannot calculate: ${Object.keys(problems).join(', ')}`);
  const fields = [...activeFields(entry, 'today'), ...activeFields(entry, 'change')];
  const v: Partial<Record<Field, Fraction>> = {};
  const missing: Field[] = [];
  for (const f of fields) {
    const r = readField(entry, f);
    if ('value' in r) v[f] = r.value;
    else if ('unknown' in r) missing.push(f);
  }
  // A share of nobody is not zero. It is unknown, so ask for a real count instead.
  if (entry.how === 'counts') {
    if (v.N && sign(v.N) === 0) missing.push('N');
    else if (entry.mode === 'detailed' && v.engaged && sign(v.engaged) === 0) missing.push('engaged');
  }

  const result: Result = {
    assetId: '02', rulesVersion: RULES_VERSION, completedAt, sample, entry: structuredClone(entry), missing,
    inputs: null, derived: null, provisional: entry.evidence !== 'records', actions: ['measure'],
    exclusions: ['time saved', 'tax', 'later purchases'],
  };
  if (missing.length) return result;

  const rate = (f: Field) => div(v[f]!, HUNDRED);
  const counts = entry.how === 'counts';
  let base: Fraction;
  let candidate: Fraction;
  if (entry.mode === 'detailed') {
    const [e0, r0] = counts ? [div(v.engaged!, v.N!), div(v.wins!, v.engaged!)] : [rate('E0'), rate('R0')];
    base = mul(e0, r0);
    candidate = mul(rate('E1'), entry.sameClose ? r0 : rate('R1'));
  } else {
    base = counts ? div(v.wins!, v.N!) : rate('B0');
    candidate = rate('B1');
  }
  const M = entry.margin === 'percent' ? rate('M') : sign(v.V!) > 0 ? div(sub(v.V!, v.cost!), v.V!) : ZERO;
  const inputs: Inputs = { N: v.N!, base, candidate, V: v.V!, M, C: v.C!, S: v.S!, K: v.K ?? null, L: v.L!, P: v.P! };
  const d = calculate(inputs);

  const actions: ActionId[] = [];
  if (sign(inputs.N) === 0 || entry.evidence === 'estimate') actions.push('measure');
  if (sign(d.unmet) > 0) actions.push('capacity');
  if (sign(d.full.monthly) <= 0) actions.push('trial');
  else if (sign(d.full.net) <= 0) actions.push('recover');
  else if (sign(d.half.monthly) <= 0 || sign(d.half.net) <= 0) actions.push('sensitive');
  else actions.push('pilot');
  if (sign(inputs.C) === 0 && sign(inputs.S) === 0) actions.push('time');
  return { ...result, inputs, derived: d, actions: actions.slice(0, 3) };
}
