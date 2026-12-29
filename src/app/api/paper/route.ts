import { NextResponse } from 'next/server';
import { Refused } from '@/lib/leads/deal';
import { brake, from } from '@/lib/leads/guard';
import { clientPaper } from '@/lib/leads/paperwork';

export const dynamic = 'force-dynamic';
export const maxDuration = 180;

// A signed copy comes up in many small pieces, so those have a brake of their own.
const tooMany = brake(60), tooManyPieces = brake(300);

/** What a client can do on their own proposal or agreement: say yes, ask for a code, sign, and send back a copy signed by hand. */
export async function POST(request: Request) {
  const no = (status: number, problem = 'Something went wrong, so nothing was saved. Please try again, or message Ismail.') => NextResponse.json({ problem }, { status });
  let origin = '';
  try { origin = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (origin !== request.headers.get('host')) return no(403);
  if (Number(request.headers.get('content-length')) > 700_000) return no(413);
  const raw = await request.text().catch(() => ''), size = raw.length, who = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  if (size > 700_000) return no(413);
  if (size > 8000 ? tooManyPieces(who) : tooMany(who)) return no(429, 'Too many tries from here. Please wait an hour, or message Ismail.');
  let body: any = null;
  try { body = JSON.parse(raw); } catch { /* not ours */ }
  if (!body || typeof body !== 'object' || (size > 8000 && body.do !== 'piece')) return no(400);
  try {
    return NextResponse.json(await clientPaper(body, from(request)));
  } catch (error) {
    if (error instanceof Refused) return no(400, error.message);
    console.error('Papers: a client’s step failed', error instanceof Error ? error.message : 'error');
    return no(500);
  }
}
