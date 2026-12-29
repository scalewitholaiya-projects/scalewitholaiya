import { NextResponse } from 'next/server';
import { env, leadsOn } from '@/lib/leads/config';
import { same } from '@/lib/leads/guard';
import { dailyRun } from '@/lib/leads/run';

export const dynamic = 'force-dynamic';
export const maxDuration = 180;

/** Vercel calls this once a day (vercel.json) and signs it with CRON_SECRET. */
export async function GET(request: Request) {
  if (!leadsOn()) return NextResponse.json({ ok: false, note: 'The lead system is not connected.' }, { status: 503 });
  if (!same(request.headers.get('authorization') ?? '', `Bearer ${env.cronSecret()}`)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const { sent, closed, hot, skipped } = await dailyRun();
    // Counts only, so no names end up in the logs.
    return NextResponse.json({ ok: true, sent: sent.length, closed, hot, skipped });
  } catch (error) {
    console.error('Leads: the daily run failed', error instanceof Error ? error.message : 'error');
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
