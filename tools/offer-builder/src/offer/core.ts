// The brief's sums, ported from its reference.mjs. Money is in whole pence, cents or kobo.
// Rates are in hundredths of a percent. Nothing here uses decimals for money, or reads the clock.
const BP = 10000;
const isInt = (n: unknown): n is number => Number.isSafeInteger(n);
const isCount = (n: unknown): n is number => isInt(n) && n >= 0;
type Num = number | null;

/** Whole-number division that rounds up. Used for prices that must cover something. */
export function divCeil(num: number, den: number): Num {
  if (!isCount(num) || !isInt(den) || den <= 0) return null;
  const r = num % den;
  return (num - r) / den + (r ? 1 : 0);
}
/** Whole-number division that rounds halves away from zero. Used for amounts we show. */
export function divRound(num: number, den: number): Num {
  if (!isInt(num) || !isInt(den) || den <= 0) return null;
  const sign = num < 0 ? -1 : 1, a = Math.abs(num), r = a % den, q = (a - r) / den;
  return sign * (2 * r >= den ? q + 1 : q);
}

// ---------- which group of buyers to test ----------
export const MARKET_LABELS = ['pain', 'purchasing power', 'reach', 'demand trend'];
const MARKET_MIN = [2, 2, 2, 1];
export function market(ratings: Num[], repeat = true, contradictions = false) {
  const valid = Array.isArray(ratings) && ratings.length === 4 && ratings.every((n) => n === null || (isInt(n) && n >= 0 && n <= 3));
  if (!valid) return { score: null as Num, eligible: false, unknown: MARKET_LABELS, deficits: [] as string[] };
  const unknown = MARKET_LABELS.filter((_, i) => ratings[i] === null);
  const deficits = MARKET_LABELS.filter((_, i) => ratings[i] !== null && ratings[i]! < MARKET_MIN[i]);
  if (repeat !== true) deficits.push('would not repeat at these terms');
  if (contradictions) deficits.push('evidence contradicts an answer');
  const score: Num = unknown.length ? null : (ratings.reduce<number>((a, b) => a + b!, 0) * 100) / 12;
  return { score, eligible: unknown.length === 0 && deficits.length === 0, unknown, deficits };
}
export interface Segment { id: string; ratings: Num[]; repeat?: boolean; contradictions?: boolean; wins?: Num }
/** Best first. An exact tie is left to the owner. */
export function rankSegments(segments: Segment[]) {
  const known = (x: unknown): x is number => x !== undefined && x !== null;
  const ev = segments.map((x) => ({ ...x, r: market(x.ratings, x.repeat, x.contradictions) })).filter((x) => x.r.eligible);
  const cmp = (a: (typeof ev)[0], b: (typeof ev)[0]) => b.r.score! - a.r.score! || b.ratings[0]! - a.ratings[0]! || (known(a.wins) && known(b.wins) ? b.wins - a.wins : 0);
  ev.sort(cmp);
  return { order: ev.map((x) => x.id), ownerChooses: ev.length > 1 && cmp(ev[0], ev[1]) === 0 };
}

// ---------- the 16 checks: O1 to O4, L1 to L4, T1 to T4, E1 to E4 ----------
export type Flag = 0 | 1 | null;
export const LEVERS = ['O', 'L', 'T', 'E'] as const;
export function clarity(flags: Flag[]) {
  if (flags.length !== 16) throw new Error('needs 16 checks');
  const cards = [0, 4, 8, 12].map((i) => {
    const part = flags.slice(i, i + 4);
    const yes = part.filter((v) => v === 1).length;
    return [25 * yes, 25 * (yes + part.filter((v) => v === null).length)] as [number, number];
  });
  const total: Num = flags.includes(null) ? null : (flags.reduce<number>((a, b) => a + b!, 0) * 100) / 16;
  const band = total === null ? 'answer the open checks' : total < 50 ? 'clarify fundamentals' : total < 75 ? 'refine the weakest lever' : 'ready for a buyer comprehension test';
  return { cards, total, band };
}
const WORRY: Record<string, string> = { trust: 'L', time: 'T', effort: 'E', risk: 'E', comparison: 'O', price: 'O' };
/** The one thing to fix next. Anything unsafe comes first, then open questions, then the weakest part. */
export function nextFix(flags: Flag[], hesitation: string | null = null, blockers: string[] = []): { id: string | null; reason: string } {
  if (blockers.length) return { id: blockers[0], reason: 'blocker' };
  const order = [...new Set([WORRY[hesitation ?? ''], ...LEVERS].filter(Boolean))];
  const card = (l: string) => { const i = (LEVERS as readonly string[]).indexOf(l) * 4; return flags.slice(i, i + 4); };
  const open = order.find((l) => card(l).includes(null));
  if (open) return { id: `${open}${card(open).indexOf(null) + 1}`, reason: 'unknown' };
  const yes = (l: string) => card(l).filter((v) => v === 1).length;
  const weakest = [...order].sort((a, b) => yes(a) - yes(b) || order.indexOf(a) - order.indexOf(b))[0];
  const i = card(weakest).indexOf(0);
  return i === -1 ? { id: null, reason: 'all checks pass: run a buyer test' } : { id: `${weakest}${i + 1}`, reason: 'weakest lever' };
}

// ---------- what one sale costs and leaves ----------
export function labour(roles: { minutes: Num; hourlyMinor: Num }[]): Num {
  if (!roles.every((r) => isCount(r.minutes) && isCount(r.hourlyMinor))) return null;
  return roles.reduce((sum, r) => sum + divCeil(r.minutes! * r.hourlyMinor!, 60)!, 0);
}
export function expectedCost(items: { useBp: Num; costMinor: Num }[]): Num {
  if (!items.every((i) => isCount(i.useBp) && i.useBp <= BP && isCount(i.costMinor))) return null;
  return divCeil(items.reduce((sum, i) => sum + i.useBp! * i.costMinor!, 0), BP);
}
export interface Economics { needsReview?: string; breakEven?: Num; floor?: Num; warning?: string; contribution?: number; marginBp?: Num; status?: 'loss' | 'margin miss' | 'meets target' }
export function economics(o: { costMinor: Num; feeBp: Num; marginBp: Num; priceMinor?: Num; refundBp?: number; zeroCostConfirmed?: boolean }): Economics | null {
  const { costMinor, feeBp, marginBp, priceMinor = null, refundBp = 0, zeroCostConfirmed = false } = o;
  if (!isCount(costMinor) || !isCount(feeBp) || !isCount(marginBp) || !isCount(refundBp)) return null;
  if (priceMinor !== null && !isCount(priceMinor)) return null;
  if (costMinor === 0 && !zeroCostConfirmed) return { needsReview: 'zero direct cost must be confirmed' };
  const f = feeBp + refundBp;
  const out: Economics = {
    breakEven: f < BP ? divCeil(costMinor * BP, BP - f) : null,
    floor: f + marginBp < BP ? divCeil(costMinor * BP, BP - f - marginBp) : null,
  };
  if (out.floor === null) out.warning = 'fees + refunds + margin reach 100%: no finite floor';
  if (priceMinor !== null) {
    out.contribution = divRound(priceMinor * (BP - f) - costMinor * BP, BP)!;
    out.marginBp = priceMinor > 0 ? divRound(out.contribution * BP, priceMinor) : null;
    out.status = out.contribution < 0 ? 'loss' : out.floor !== null && priceMinor < out.floor! ? 'margin miss' : 'meets target';
  }
  return out;
}
export function capacity(pairs: [Num, Num][]): Num {
  if (!pairs.length || pairs.some(([a, b]) => !isCount(a) || !isInt(b) || b <= 0)) return null;
  return Math.min(...pairs.map(([a, b]) => Math.floor(a! / b!)));
}
export function overheadVolume(overheadMinor: Num, contributionMinor: Num): Num {
  if (!isCount(overheadMinor) || !isInt(contributionMinor) || contributionMinor <= 0) return null;
  return divCeil(overheadMinor, contributionMinor);
}
export function remainder(forecastUnits: Num, cap: Num, contributionMinor: Num, overheadMinor: Num): Num {
  if (!isCount(forecastUnits) || !isCount(cap) || !isCount(overheadMinor) || !isInt(contributionMinor)) return null;
  return Math.min(forecastUnits, cap) * contributionMinor - overheadMinor;
}
export function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b), n = v.length;
  return n % 2 ? v[(n - 1) / 2] : divRound(v[n / 2 - 1] + v[n / 2], 2)!;
}
export function suggestTestPrice(floorMinor: Num, comparablesMinor: number[] = [], acceptedMinor: Num = null) {
  if (floorMinor === null) return { price: null as Num, median: null as Num, note: 'missing inputs' };
  const med: Num = comparablesMinor.length >= 3 ? median(comparablesMinor) : null;
  const evidence = [med, acceptedMinor].filter((x) => x !== null);
  const note = !evidence.length ? 'economics floor only: no payment evidence'
    : floorMinor > Math.max(...evidence) ? 'floor exceeds every accepted price: validate price or redesign scope' : 'test price';
  return { price: Math.max(floorMinor, ...evidence) as Num, median: med, note };
}

// ---------- honest limits, dates and promises ----------
export function availability(total: Num, booked: Num, operationalCap: Num = null): Num {
  if (!isCount(total) || !isCount(booked) || booked > total) return null;
  return operationalCap === null ? total - booked : Math.min(total - booked, operationalCap);
}
export function urgencyAllowed(o: { cutoff?: string; now: string; reason?: string; consequence?: string; verifiedBy?: string }): { ok: boolean; why?: string } {
  if (!/(Z|[+-]\d\d:\d\d)$/.test(o.cutoff ?? '')) return { ok: false, why: 'cutoff needs an explicit offset or zone' };
  const t = Date.parse(o.cutoff!), n = Date.parse(o.now);
  if (!Number.isFinite(t) || !Number.isFinite(n)) return { ok: false, why: 'invalid instant' };
  if (t <= n) return { ok: false, why: 'expired' };
  if (!o.reason || !o.consequence || !o.verifiedBy) return { ok: false, why: 'needs a real reason, a consequence and a verifier' };
  return { ok: true };
}
/** The worst case: everyone you could serve asks for the remedy. */
export function remedyExposure(cap: Num, perClaimMinor: Num, reserveMinor: Num, budgetMinor: Num) {
  if (!isCount(cap) || !isCount(perClaimMinor) || !isCount(reserveMinor) || !isCount(budgetMinor)) return null;
  const worst = cap * perClaimMinor;
  return { worst, reserve: reserveMinor, withinBudget: worst <= budgetMinor };
}
export interface Span { n: number; unit: string; start: string }
export function timing(first: Span | null, done: Span | null): { ok: boolean; why?: string } {
  if (!first || !done) return { ok: false, why: 'missing' };
  if (first.unit !== done.unit) return { ok: false, why: 'units differ: ask the owner, never convert silently' };
  if (first.start !== done.start) return { ok: false, why: 'different start events' };
  if (first.n > done.n) return { ok: false, why: 'first milestone after completion' };
  return { ok: true };
}

// ---------- typed amounts ----------
/** "1,200.50" to "1200.50", or null if it isn't a plain amount up to 999,999,999.99. */
export function plainNumber(value: string): string | null {
  const v = value.replace(/[,\s]/g, '');
  return /^\d{1,9}(\.\d{1,2})?$/.test(v) ? v : null;
}
export function decimalsOf(currency: string): number {
  try { return Math.min(2, new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2); } catch { return 2; }
}
export function toMinor(value: string, currency: string): Num {
  const v = plainNumber(value);
  if (v === null) return null;
  const [whole, part = ''] = v.split('.'), d = decimalsOf(currency);
  if (part.replace(/0+$/, '').length > d) return null;
  return Number(whole) * 10 ** d + (d ? Number(part.padEnd(d, '0').slice(0, d)) : 0);
}
/** A percentage such as "2.5" to hundredths of a percent. */
export const toBp = (value: string): Num => { const v = toMinor(value, 'USD'); return v !== null && v <= BP ? v : null; };
export function showMoney(minor: number, currency: string): string {
  const d = decimalsOf(currency), scale = 10 ** d, a = Math.abs(minor), part = a % scale;
  const whole = String((a - part) / scale).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${minor < 0 ? '−' : ''}${currency} ${whole}${part ? `.${String(part).padStart(d, '0')}` : ''}`;
}
export const showBp = (bp: number): string => `${Math.round(bp / 10) / 10}%`;
