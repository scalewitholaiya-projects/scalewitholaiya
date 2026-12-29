import { NextResponse } from 'next/server';
import { leadsOn } from '@/lib/leads/config';
import { readCalendly } from '@/lib/leads/forms';
import { fromCalendly } from '@/lib/leads/guard';
import { callBooked, callCancelled } from '@/lib/leads/run';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** Calendly tells us here when a Growth Call is booked, moved or cancelled. */
export async function POST(request: Request) {
  if (!leadsOn()) return NextResponse.json({ ok: false }, { status: 503 });
  const body = await request.text();
  if (!fromCalendly(request.headers.get('calendly-webhook-signature'), body)) return NextResponse.json({ ok: false }, { status: 401 });
  let news: ReturnType<typeof readCalendly> = null;
  try { news = readCalendly(JSON.parse(body)); } catch { /* not a message we know */ }
  if (!news) return NextResponse.json({ ok: true, note: 'Nothing to do.' });
  try {
    if (news.kind === 'booked') await callBooked(news.booking);
    else await callCancelled(news.email, news.event, news.moved);
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Calendly tries again later when it gets an error.
    console.error('Leads: a booking could not be saved', error instanceof Error ? error.message : 'error');
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
