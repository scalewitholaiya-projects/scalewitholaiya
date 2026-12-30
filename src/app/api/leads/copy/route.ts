import { NextResponse } from 'next/server';
import { Refused } from '@/lib/leads/deal';
import { leadsOn } from '@/lib/leads/config';
import { copyPart } from '@/lib/leads/copy-server';
import { admin } from '@/lib/leads/who';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** The full copy of the records, piece by piece. Only Ismail's own sign-in gets an answer, and nothing on the way may keep one. */
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    if (!await admin(request)) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401, headers });
    if (!leadsOn()) return NextResponse.json({ error: 'not-connected' }, { status: 503, headers });
    return NextResponse.json({ result: await copyPart(await request.json()) }, { headers });
  } catch (error) {
    if (error instanceof Refused) return NextResponse.json({ error: error.message }, { status: 400, headers });
    console.error('Copy:', error instanceof Error ? error.message : 'error');
    return NextResponse.json({ error: 'The copy stopped before it was finished, so nothing was saved. Please try again.' }, { status: 500, headers });
  }
}
