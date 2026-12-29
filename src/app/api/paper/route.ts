import { NextResponse } from 'next/server';
import { Refused } from '@/lib/leads/deal';
import { brake, from } from '@/lib/leads/guard';
import { clientPaper } from '@/lib/leads/paperwork';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const tooMany = brake(60);

/** What a client can do on their own proposal or agreement: say yes, ask for a code, and sign. */
export async function POST(request: Request) {
  const no = (status: number, problem = 'Something went wrong, so nothing was saved. Please try again, or message Ismail.') => NextResponse.json({ problem }, { status });
  let origin = '';
  try { origin = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (origin !== request.headers.get('host')) return no(403);
  if (Number(request.headers.get('content-length')) > 4000) return no(413);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no(429, 'Too many tries from here. Please wait an hour, or message Ismail.');
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return no(400);
  try {
    return NextResponse.json(await clientPaper(body, from(request)));
  } catch (error) {
    if (error instanceof Refused) return no(400, error.message);
    console.error('Papers: a client’s step failed', error instanceof Error ? error.message : 'error');
    return no(500);
  }
}
