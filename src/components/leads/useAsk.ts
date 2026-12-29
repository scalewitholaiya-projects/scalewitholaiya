'use client';

import { useCallback, useState } from 'react';
import type { Act } from './shared';
import { auth } from '@/lib/firebase';

/** How the admin pages talk to the website: always with his own sign-in. */
export function useAsk(): { ask: Act; connected: boolean } {
  const [connected, setConnected] = useState(true);
  const ask: Act = useCallback(async (action, body) => {
    const token = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/leads/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? ''}` }, body: JSON.stringify({ ...body, action }) });
    const got = await response.json().catch(() => ({}));
    if (got.error === 'not-connected') { setConnected(false); return new Promise(() => {}); }
    if (!response.ok) throw new Error(got.error ?? 'Something went wrong. Please try again.');
    return got.result;
  }, []);
  return { ask, connected };
}
