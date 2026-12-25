import { NextResponse, after } from 'next/server';
import { addToNewsletter, validEmail } from '@/lib/newsletter';

// A light brake on one visitor adding many people.
const recent = new Map<string, number[]>();
function tooMany(visitor: string): boolean {
  const hourAgo = Date.now() - 3_600_000;
  if (recent.size > 2000) recent.clear();
  const times = (recent.get(visitor) ?? []).filter((t) => t > hourAgo);
  recent.set(visitor, [...times, Date.now()]);
  return times.length >= 10;
}

/** The sign-up forms save to Firebase themselves, then tell this so the person is added to the newsletter. */
export async function POST(request: Request) {
  let from = '';
  try { from = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return NextResponse.json({ ok: false }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (typeof body?.email !== 'string' || !validEmail(body.email.trim())) return NextResponse.json({ ok: false }, { status: 400 });
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return NextResponse.json({ ok: false }, { status: 429 });

  after(() => addToNewsletter({ email: body.email, firstName: body.firstName, lastName: body.lastName }));
  return NextResponse.json({ ok: true });
}
