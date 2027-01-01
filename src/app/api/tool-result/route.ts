import { NextResponse } from 'next/server';
import { isPathway } from '@/content/pathways';
import { practice } from '@/lib/leads/config';
import { MAX_COPIES, MAX_TEXT, TOOLS, resultsEmailOn, sendResult } from '@/lib/results-email';

export const dynamic = 'force-dynamic';

const answer = (sent: boolean, status = 200) => NextResponse.json({ sent }, { status });

// A light brake on one visitor sending many. The daily limit for each address is in sendResult.
const recent = new Map<string, number[]>();
function tooMany(visitor: string): boolean {
  const hourAgo = Date.now() - 3_600_000;
  if (recent.size > 2000) recent.clear();
  const times = (recent.get(visitor) ?? []).filter((t) => t > hourAgo);
  recent.set(visitor, [...times, Date.now()]);
  return times.length >= 12;
}

// A preview never emails anyone.
const emailOn = () => resultsEmailOn() && !practice();

/** Tells the free tools whether results can be emailed yet. */
export const GET = () => NextResponse.json({ on: emailOn() });

export async function POST(request: Request) {
  if (!emailOn()) return answer(false, 503);
  const origin = request.headers.get('origin');
  let from = '';
  try { from = new URL(origin ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return answer(false, 403);
  if (Number(request.headers.get('content-length')) > MAX_TEXT * 4) return answer(false, 413);

  const body = await request.json().catch(() => null);
  const { tool, name, email, result, copy, pathway } = body ?? {};
  if (typeof tool !== 'string' || !Object.hasOwn(TOOLS, tool) || typeof name !== 'string' || name.length > 80
    || typeof email !== 'string' || email.length > 254 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(email)
    || typeof result !== 'string' || result.trim().length < 40 || result.length > MAX_TEXT
    || !Number.isInteger(copy) || copy < 1 || copy > MAX_COPIES) return answer(false, 400);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return answer(false, 429);

  try {
    const sent = await sendResult({ tool, name, email, result, copy, ...(isPathway(pathway) && { side: pathway }) });
    return answer(sent, sent ? 200 : 502);
  } catch (error) {
    console.error('Results email: could not send', error instanceof Error ? error.name : 'error');
    return answer(false, 502);
  }
}
