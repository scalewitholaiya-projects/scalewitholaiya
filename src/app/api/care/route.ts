import { NextResponse } from 'next/server';
import { stopCare } from '@/lib/leads/billing';
import { Refused } from '@/lib/leads/deal';
import { brake } from '@/lib/leads/guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const tooMany = brake(20);

/** A client stops their own Monthly Care from the page of one of its invoices. Only a press on that page does it, never a link that was opened. */
export async function POST(request: Request) {
  const no = (status: number, problem = 'Something went wrong, so nothing changed. Please try again, or message Ismail.') => NextResponse.json({ problem }, { status });
  let origin = '';
  try { origin = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (!origin || origin !== request.headers.get('host')) return no(403);
  const raw = await request.text().catch(() => '');
  if (raw.length > 1000) return no(413);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no(429, 'Too many tries from here. Please message Ismail and he’ll stop it for you.');
  let body: any = null;
  try { body = JSON.parse(raw); } catch { /* not ours */ }
  if (!body || typeof body !== 'object') return no(400);
  try { await stopCare(body); return NextResponse.json({ ok: true }); } catch (error) {
    if (error instanceof Refused) return no(409, error.message);
    console.error('Care: a stop could not be saved', error instanceof Error ? error.message : 'error');
    return no(500);
  }
}
