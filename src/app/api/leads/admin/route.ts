import { NextResponse } from 'next/server';
import { app } from '@/lib/firebase';
import { ADMIN_EMAILS } from '@/content/admin';
import { Refused, act } from '@/lib/leads/admin';
import { leadsOn } from '@/lib/leads/config';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Asks Firebase whose sign-in this is. Only the admin address gets any further. */
async function isAdmin(request: Request): Promise<boolean> {
  const idToken = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!idToken) return false;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${app.options.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }), cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return false;
  const user = (await response.json()).users?.[0];
  return Boolean(user?.email) && !user.disabled && ADMIN_EMAILS.includes(user.email);
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin(request))) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
    if (!leadsOn()) return NextResponse.json({ error: 'not-connected' }, { status: 503 });
    const { action, ...body } = await request.json();
    const result = JSON.stringify({ result: await act(action, body) }, (key, value) => (key === 'stopKey' ? undefined : value)); // Only email links need it.
    return new NextResponse(result, { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    if (error instanceof Refused) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('Lead desk:', error instanceof Error ? error.message : 'error');
    return NextResponse.json({ error: 'Something went wrong. Reload the page to see what was saved, then try again.' }, { status: 500 });
  }
}
