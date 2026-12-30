'use client';

import { CopyDesk, type Fetch } from '@/components/business/CopyDesk';
import { useAsk } from '@/components/leads/useAsk';
import { auth } from '@/lib/firebase';

/** One piece of the copy, always with his own sign-in. A piece that doesn't arrive is asked for twice more. */
const fetchPart: Fetch = async (body) => {
  for (let tries = 1; ; tries++) {
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/leads/copy', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? ''}` }, body: JSON.stringify(body) });
      const got = await response.json().catch(() => ({}));
      if (response.ok) return got.result;
      if (tries === 3 || response.status < 500) throw new Error(got.error ?? 'The copy stopped before it was finished. Please try again.');
    } catch (e) { if (tries === 3) throw e; }
    await new Promise((r) => setTimeout(r, tries * 1500));
  }
};
const CopyPage = () => {
  const { ask, connected } = useAsk();
  return connected ? <CopyDesk ask={ask} fetch={fetchPart} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there is nothing to show.</p>;
};

export default CopyPage;
