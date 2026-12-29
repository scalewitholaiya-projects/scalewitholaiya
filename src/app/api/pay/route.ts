import { NextResponse } from 'next/server';
import { brake } from '@/lib/leads/guard';
import { paymentsReady, startPayment } from '@/lib/leads/pay';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const tooMany = brake(30);

/** The Pay button. Answers with Paystack's page to go to, or says that the payment page has changed. */
export async function POST(request: Request) {
  const no = (status: number, problem = 'Something went wrong. Nothing was charged. Please try again.') => NextResponse.json({ problem }, { status });
  let from = '';
  try { from = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return no(403);
  if (Number(request.headers.get('content-length')) > 2000) return no(413);
  if (!paymentsReady()) return no(503);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no(429, 'Too many tries from here. Please wait an hour, or message Ismail.');
  const body = await request.json().catch(() => null);
  if (typeof body?.card !== 'string' || typeof body?.key !== 'string') return no(400);
  try {
    return NextResponse.json(await startPayment(body.card, body.key));
  } catch (error) {
    console.error('Payments: could not start one', error instanceof Error ? error.message : 'error');
    return no(500);
  }
}
