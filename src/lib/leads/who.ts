import { app } from '../firebase';
import { ADMIN_EMAILS } from '../../content/admin';

/** Asks Firebase whose sign-in this is. Only the admin address gets any further. */
export async function admin(request: Request): Promise<string | undefined> {
  const idToken = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!idToken) return undefined;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${app.options.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }), cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return undefined;
  const user = (await response.json()).users?.[0];
  return user?.email && !user.disabled && ADMIN_EMAILS.includes(user.email) ? user.email : undefined;
}
