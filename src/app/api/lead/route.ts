import { NextResponse, after } from 'next/server';
import { leadsOn, practice } from '@/lib/leads/config';
import { readForm } from '@/lib/leads/forms';
import { brake } from '@/lib/leads/guard';
import { answered, checkDone, toolFinished } from '@/lib/leads/run';
import { getSettings } from '@/lib/leads/store';

export const dynamic = 'force-dynamic';

const tooMany = brake(20);
const questionsOn = async () => (practice() ? true : leadsOn() && (await getSettings()).questions);

/** Tells the free tools whether to show the seven questions, and whether a finished tool is noted. */
export async function GET() {
  try {
    return NextResponse.json({ on: await questionsOn(), cards: leadsOn() });
  } catch {
    return NextResponse.json({ on: false, cards: false });
  }
}

/** Saves answers someone chose to send, or notes that they finished a tool. */
export async function POST(request: Request) {
  const no = (status: number) => NextResponse.json({ ok: false }, { status });
  let from = '';
  try { from = new URL(request.headers.get('origin') ?? '').host; } catch { /* no usable origin */ }
  if (from !== request.headers.get('host')) return no(403);
  if (Number(request.headers.get('content-length')) > 8000) return no(413);
  const form = readForm(await request.json().catch(() => null));
  if (!form) return no(400);
  if (practice()) return NextResponse.json({ ok: true, practice: true });
  if (!leadsOn()) return no(503);
  if (tooMany(request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown')) return no(429);

  try {
    if (form.kind === 'finished') {
      after(() => toolFinished(form.email, form.tool, form.found).catch(() => console.error('Leads: could not note a finished tool')));
      return NextResponse.json({ ok: true });
    }
    if (form.kind === 'check') {
      await checkDone(form.given);
      return NextResponse.json({ ok: true });
    }
    if (!(await getSettings()).questions) return no(503);
    await answered(form.given);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Leads: could not save the answers', error instanceof Error ? error.message : 'error');
    return no(502);
  }
}
