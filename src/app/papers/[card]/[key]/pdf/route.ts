import { paperFile } from '@/lib/leads/paperwork';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** The same paper as a PDF, behind the same private key. */
export async function GET(request: Request, { params }: { params: Promise<{ card: string; key: string }> }) {
  const { card, key } = await params;
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  try {
    const got = await paperFile(card, key, new URL(request.url).searchParams.get('copy') === 'paper');
    if (!got) return new Response('This link isn’t open. Message Ismail and he’ll send you the right one.', { status: 404, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
    return new Response(new Uint8Array(got.file), { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${got.name}"` } });
  } catch (error) {
    console.error('Papers: a PDF could not be made', error instanceof Error ? error.message : 'error');
    return new Response('The PDF didn’t load. Please try again in a few minutes.', { status: 500, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
