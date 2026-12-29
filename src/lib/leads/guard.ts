import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './config.ts';

/** Compares two secrets without giving away how much of a guess was right. */
export function same(a: string, b: string): boolean {
  const hash = (v: string) => createHash('sha256').update(v).digest();
  return Boolean(a) && Boolean(b) && timingSafeEqual(hash(a), hash(b));
}

/** The key Calendly signs its messages with. Made from the cron secret, so there is one less thing to keep. */
export const calendlyKey = () => createHmac('sha256', env.cronSecret()).update('calendly-webhook').digest('hex');

/** True only for a message Calendly signed in the last five minutes. */
export function fromCalendly(header: string | null, body: string, now = Date.now()): boolean {
  const parts = Object.fromEntries((header ?? '').split(',').map((p) => p.trim().split('=') as [string, string]));
  if (!parts.t || !parts.v1 || Math.abs(now / 1000 - Number(parts.t)) > 300 || !env.cronSecret()) return false;
  return same(createHmac('sha256', calendlyKey()).update(`${parts.t}.${body}`).digest('hex'), parts.v1);
}

/** A light brake on one visitor sending many. */
export function brake(most: number) {
  const recent = new Map<string, number[]>();
  return (visitor: string): boolean => {
    const hourAgo = Date.now() - 3_600_000;
    if (recent.size > 2000) recent.clear();
    const times = (recent.get(visitor) ?? []).filter((t) => t > hourAgo);
    recent.set(visitor, [...times, Date.now()]);
    return times.length >= most;
  };
}

export const validEmail = (email: string) => email.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(email);
/** Digits with an optional plus. Nigerian numbers written from 0 get their country code. */
export function cleanPhone(given: unknown): string | undefined {
  if (typeof given !== 'string') return undefined;
  const digits = given.replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (!/^\+?\d{7,15}$/.test(digits)) return undefined;
  return digits.startsWith('+') ? digits : /^0\d{10}$/.test(digits) ? `+234${digits.slice(1)}` : `+${digits}`;
}

/** Where a request came from, for the record of a signature. */
export const from = (request: Request): { ip?: string; agent?: string } => {
  const ip = (request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0])?.trim().slice(0, 60), agent = request.headers.get('user-agent')?.trim().slice(0, 300);
  return { ...(ip && { ip }), ...(agent && { agent }) };
};
