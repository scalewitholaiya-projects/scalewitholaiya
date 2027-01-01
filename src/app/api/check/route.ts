import { NextResponse, after } from 'next/server';
import { leadsOn, practice } from '@/lib/leads/config';
import { brake } from '@/lib/leads/guard';
import { countStep, isRobot } from '@/lib/leads/links';
import { STEPS } from '../../../../tools/free-tools/src/lost-patient-check/headline';
import { HEADLINES } from '../../../../tools/free-tools/src/lost-patient-check/model';

export const dynamic = 'force-dynamic';

const tooMany = brake(12);

/** The test of the two headlines. One person adds one to a total. No name, no answers and nothing else about them is sent or kept. */
export async function POST(request: Request) {
  const no = (status: number) => NextResponse.json({ ok: false }, { status });
  let from = '';
  try { from = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return no(403);
  if (Number(request.headers.get('content-length')) > 200) return no(413);
  const body = await request.json().catch(() => null);
  const headline = HEADLINES.find((x) => x === body?.headline), step = STEPS.find((x) => x === body?.step);
  if (!headline || !step) return no(400);
  if (practice() || !leadsOn() || isRobot(request.headers.get('user-agent'))) return NextResponse.json({ ok: true });
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no(429);
  after(() => countStep(headline, step, Date.now(), body?.check === 'general' ? 'general' : 'dental').catch(() => console.error('The two headlines: could not count one')));
  return NextResponse.json({ ok: true });
}
