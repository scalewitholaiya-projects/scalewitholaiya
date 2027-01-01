import { NextResponse, after } from 'next/server';
import { leadsOn } from '@/lib/leads/config';
import { countTap, isRobot, leadsTo, sideOfPage } from '@/lib/leads/links';

export const dynamic = 'force-dynamic';

/** A link he shares, such as /from/tiktok/offer: counts one press, then opens the page. */
export async function GET(request: Request, { params }: { params: Promise<{ place: string; to?: string[] }> }) {
  const { place, to = [] } = await params, { url, place: known } = leadsTo(place.toLowerCase(), to, new URL(request.url).origin);
  if (known && leadsOn() && !isRobot(request.headers.get('user-agent'))) after(() => countTap(known, Date.now(), sideOfPage(to.join('/'))).catch(() => console.error('Links: could not count one')));
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
/** Asking only whether the page is there isn't a visit. */
export async function HEAD(request: Request, { params }: { params: Promise<{ place: string; to?: string[] }> }) {
  const { place, to = [] } = await params;
  return NextResponse.redirect(leadsTo(place.toLowerCase(), to, new URL(request.url).origin).url, { status: 302, headers: { 'Cache-Control': 'no-store' } });
}
