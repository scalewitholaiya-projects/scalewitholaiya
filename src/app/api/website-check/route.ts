import { NextResponse } from 'next/server';
import { brake } from '@/lib/leads/guard';
import { CouldNotOpen, openPage, readAddress } from '@/lib/website-check/open';
import { readPage } from '@/lib/website-check/read';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const tooMany = brake(15);

/** Opens the page a visitor typed in, once, and says what a new customer would notice. Nothing is saved here. */
export async function POST(request: Request) {
  const no = (why: string, status: number) => NextResponse.json({ ok: false, why }, { status });
  let from = '';
  try { from = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return no('refused', 403);
  if (Number(request.headers.get('content-length')) > 2000) return no('address', 413);
  const body = await request.json().catch(() => null);
  const address = typeof body?.address === 'string' ? readAddress(body.address) : null;
  if (!address) return no('address', 400);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no('busy', 429);
  try {
    const page = await openPage(address);
    return NextResponse.json({ ok: true, host: page.url.hostname.replace(/^www\./, ''), ...readPage(page.html, page.url.href, page.ms) });
  } catch (error) {
    if (!(error instanceof CouldNotOpen)) console.error('Website Check: could not read a page', error instanceof Error ? error.name : 'error');
    // 200, because the check itself worked. The website is what didn't open.
    return no(error instanceof CouldNotOpen ? error.why : 'no-answer', 200);
  }
}
