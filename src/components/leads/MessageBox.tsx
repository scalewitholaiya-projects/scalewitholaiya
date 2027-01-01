'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { greeted, type Message } from '@/content/lead-messages';
import type { Permission } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { CopyButton, type Act, type Card } from './shared';

const active = (p?: Permission) => Boolean(p && !p.stoppedAt);

/** One message he can change, open in his own email or WhatsApp, and record. Nothing is sent from here. */
export function MessageBox({ lead, message: plain, act, first, followUp }: { lead: Card; message: Message; act: Act; first?: boolean; followUp?: boolean }) {
  const message: Message = { ...plain, email: greeted(plain.email, lead.greet), whatsapp: greeted(plain.whatsapp, lead.greet) };
  const byWhatsApp = Boolean(lead.phone) && active(lead.may.whatsapp);
  const [by, setBy] = useState<'email' | 'whatsapp'>(lead.email ? 'email' : 'whatsapp');
  // The words follow the card until he changes them. After that they are his.
  const [mine, setMine] = useState<{ words: string; from: string } | null>(null);
  const words = mine?.words ?? message[by];
  const setWords = (text: string) => setMine({ words: text, from: message[by] });
  const blanks = /\[[^\]]+\]/.test(words);
  const choose = (next: 'email' | 'whatsapp') => { setBy(next); setMine(null); };
  const open = by === 'email'
    ? `mailto:${lead.email}?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(words)}`
    : `https://wa.me/${lead.phone?.replace(/\D/g, '')}?text=${encodeURIComponent(words)}`;
  const can = by === 'email' ? Boolean(lead.email) : byWhatsApp;
  return (
    <div className={cn('rounded-lg border p-4', first && 'border-primary/50 bg-primary/5')}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="mr-auto text-sm font-semibold">{message.name}</span>
        {(['email', 'whatsapp'] as const).map((k) => <Button key={k} type="button" size="sm" variant={by === k ? 'default' : 'outline'} aria-pressed={by === k} onClick={() => choose(k)}>{k === 'email' ? 'Email' : 'WhatsApp'}</Button>)}
      </div>
      {by === 'email' && <p className="mb-2 text-sm text-muted-foreground">Subject: {message.subject}</p>}
      <Textarea aria-label={`${message.name}, ${by}`} value={words} onChange={(e) => setWords(e.target.value)} rows={by === 'email' ? 10 : 5} className="bg-background" />
      {!can && <p className="mt-2 text-sm text-muted-foreground">{by === 'email' ? 'There’s no email address on this card.' : lead.phone ? 'They haven’t agreed to WhatsApp messages from you. Email them, or wait until they message you first.' : 'There’s no WhatsApp number on this card.'}</p>}
      {mine && mine.from !== message[by] && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">Something on the card changed after you edited this. <button type="button" className="font-medium underline" onClick={() => setMine(null)}>Use the new words</button></p>}
      {blanks && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">Fill in the words in [brackets] before you send this.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {can && !blanks && <Button asChild size="sm"><a href={open} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Open in {by === 'email' ? 'your email' : 'WhatsApp'}</a></Button>}
        <CopyButton text={words} />
        <Button size="sm" variant="outline" onClick={() => void act('wrote', { id: lead.id, by, text: words, ...(followUp && { followUp }) })}>I sent it</Button>
      </div>
    </div>
  );
}
