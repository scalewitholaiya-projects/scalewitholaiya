'use client';

import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { audiences, formats, topics } from '@/content/speaking';
import { cn } from '@/lib/utils';

const questions = [
  { id: 'format', title: 'What would you like?', options: formats.map((f) => f.title) },
  { id: 'topic', title: 'What should it be about?', options: [...topics.map((t) => t.title), 'I’m not sure yet'] },
  { id: 'audience', title: 'Who is it for?', options: audiences },
  { id: 'place', title: 'Where?', options: ['In person', 'Online', 'Not sure yet'] },
] as const;

/** Visitors tap their choices and the WhatsApp message writes itself. Nothing is saved or sent from here. */
const SessionPlanner = () => {
  const [picked, setPicked] = useState<Record<string, string>>({});
  const message = [
    'Hello, I would like to ask about booking Ismail to speak.',
    picked.format && `Type: ${picked.format}`,
    picked.topic && `Topic: ${picked.topic}`,
    picked.audience && `For: ${picked.audience}`,
    picked.place && `Where: ${picked.place}`,
  ].filter(Boolean).join('\n');

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
      <div className="space-y-7">
        {questions.map((q) => (
          <div key={q.id} role="group" aria-labelledby={`plan-${q.id}`}>
            <h3 id={`plan-${q.id}`} className="font-display text-2xl font-semibold">{q.title}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {q.options.map((option) => {
                const on = picked[q.id] === option;
                return <button key={option} type="button" aria-pressed={on} onClick={() => setPicked((now) => ({ ...now, [q.id]: on ? '' : option }))} className={cn('min-h-11 rounded-2xl border px-4 py-2 text-left font-medium transition-colors', on ? 'border-[#C9A227] bg-[#C9A227] text-[#0F1B2D]' : 'border-foreground/25 text-soft hover:border-[#C9A227] hover:text-foreground')}>{option}</button>;
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="phone-3d rounded-3xl border border-foreground/15 bg-white dark:bg-[#1B2C43] p-5 shadow-2xl">
          <p className="text-sm text-quiet">Your message</p>
          <p aria-live="polite" className="mt-3 min-h-44 whitespace-pre-line rounded-2xl rounded-tr-sm bg-[#0E7C66] p-4 text-lg leading-relaxed text-white">{message}</p>
          <Button asChild size="lg" className="mt-5 h-14 w-full text-base font-semibold">
            <a href={`https://wa.me/2348100985574?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" aria-hidden="true" />Send on WhatsApp</a>
          </Button>
          <p className="mt-3 text-center text-sm text-quiet">WhatsApp opens with this ready. You can change it before you send.</p>
        </div>
      </div>
    </div>
  );
};

export default SessionPlanner;
