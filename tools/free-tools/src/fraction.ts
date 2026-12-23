// Exact arithmetic on whole-number fractions, so money never picks up the small
// errors ordinary computer decimals make. Rounding happens only when displaying.
export interface Fraction { readonly n: bigint; readonly d: bigint }

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));

export function frac(n: bigint | number, d: bigint | number = 1n): Fraction {
  let [top, bottom] = [BigInt(n), BigInt(d)];
  if (bottom === 0n) throw new RangeError('Cannot divide by zero');
  if (bottom < 0n) [top, bottom] = [-top, -bottom];
  const g = gcd(top < 0n ? -top : top, bottom) || 1n;
  return { n: top / g, d: bottom / g };
}
export const ZERO = frac(0);
export const add = (a: Fraction, b: Fraction) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Fraction, b: Fraction) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Fraction, b: Fraction) => frac(a.n * b.n, a.d * b.d);
export const div = (a: Fraction, b: Fraction) => frac(a.n * b.d, a.d * b.n);
export const abs = (a: Fraction) => (a.n < 0n ? frac(-a.n, a.d) : a);
/** Below, equal to or above zero: -1, 0 or 1. */
export const sign = (a: Fraction) => (a.n < 0n ? -1 : a.n > 0n ? 1 : 0);
export const compare = (a: Fraction, b: Fraction) => sign(sub(a, b));
export const min = (a: Fraction, b: Fraction) => (compare(a, b) <= 0 ? a : b);
export const ceil = (a: Fraction): bigint => (a.n >= 0n ? (a.n + a.d - 1n) / a.d : -(-a.n / a.d));
/** For drawing only. */
export const toNumber = (a: Fraction) => Number(toFixed(a, 6));

/** Reads a plain decimal such as "12.5". The caller has already checked its shape. */
export function parse(text: string): Fraction {
  const [whole, part = ''] = text.split('.');
  return frac(BigInt(whole + part), 10n ** BigInt(part.length));
}

/** Decimal text with halves rounded away from zero, and never "-0". */
export function toFixed(a: Fraction, places: number): string {
  const scale = 10n ** BigInt(places);
  const top = (a.n < 0n ? -a.n : a.n) * scale;
  const rounded = (top * 2n + a.d) / (a.d * 2n);
  const digits = rounded.toString().padStart(places + 1, '0');
  const text = places ? `${digits.slice(0, -places)}.${digits.slice(-places)}` : digits;
  return a.n < 0n && rounded > 0n ? `-${text}` : text;
}
