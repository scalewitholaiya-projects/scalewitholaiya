'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CopyMessage({ words, title }: { words: string; title: string }) {
  const [said, setSaid] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(words); setSaid('Copied'); } catch { setSaid('Press and hold the words to copy them'); }
    setTimeout(() => setSaid(''), 2500);
  };
  return <>
    <Button type="button" variant="outline" className="h-11 bg-transparent px-5" onClick={() => void copy()} aria-label={`Copy the message: ${title}`}>{said === 'Copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{said || 'Copy this message'}</Button>
    <span role="status" className="sr-only">{said}</span>
  </>;
}
