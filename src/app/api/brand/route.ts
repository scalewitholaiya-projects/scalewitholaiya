import { NextResponse } from 'next/server';
import { readBrand } from '@/lib/brand/read';
import { saveBrand } from '@/lib/brand/run';
import { leadsOn, practice } from '@/lib/leads/config';
import { brake } from '@/lib/leads/guard';

export const dynamic = 'force-dynamic';

// Filling in the page once saves about seven times.
const tooMany = brake(60);
const LARGEST = 80_000;

/** Saves someone's brand answers from /build-my-brand to their lead card. */
export async function POST(request: Request) {
  const no = (status: number, why = 'failed') => NextResponse.json({ ok: false, why }, { status });
  let from = '';
  try { from = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return no(403);
  if (Number(request.headers.get('content-length')) > LARGEST) return no(413);
  const raw = await request.text().catch(() => '');
  if (raw.length > LARGEST) return no(413);
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(raw); } catch { /* not JSON */ }
  // People never see this box, so only a robot fills it in.
  if (body?.fax) return NextResponse.json({ ok: true, ref: { id: 'x', key: 'x' } });
  const given = readBrand(body);
  if (!given) return no(400, 'details');
  if (practice()) return NextResponse.json({ ok: true, practice: true, ref: { id: 'practice', key: 'practice' } });
  if (!leadsOn()) return no(503);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no(429);
  try {
    const ref = await saveBrand(given);
    return ref ? NextResponse.json({ ok: true, ref }) : no(409, 'full');
  } catch (error) {
    console.error('Brands: could not save', error instanceof Error ? error.message : 'error');
    return no(502);
  }
}
