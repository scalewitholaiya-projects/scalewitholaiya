'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PayButton({ card, link, label }: { card?: string; link?: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const pay = async () => {
    if (!card || !link) { setProblem('This is a practice page, so there’s nothing to pay.'); return; }
    setBusy(true); setProblem('');
    try {
      const response = await fetch('/api/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ card, key: link }) });
      const got = await response.json();
      if (typeof got.go === 'string' && got.go.startsWith('https://checkout.paystack.com/')) { window.location.assign(got.go); return; }
      // It is already paid, cancelled or being checked. Show the page as it is now.
      if (got.again) { window.location.reload(); return; }
      setProblem(got.problem ?? 'Something went wrong. Nothing was charged. Please try again.');
    } catch { setProblem('We couldn’t reach the payment page. Nothing was charged. Check your connection and try again.'); }
    setBusy(false);
  };
  return (
    <div>
      <Button size="lg" className="h-14 w-full text-base" disabled={busy} onClick={() => void pay()}>{busy && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}{label}</Button>
      {problem && <p role="alert" className="mt-3 text-sm font-medium">{problem}</p>}
    </div>
  );
}
