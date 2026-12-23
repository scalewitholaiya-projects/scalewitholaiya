'use client';

import { useState } from 'react';
import { Check, RotateCw } from 'lucide-react';
import { formats } from '@/content/speaking';
import { cn } from '@/lib/utils';

/** Three cards that turn over in 3D to show what happens in each kind of session. */
const FormatCards = () => {
  const [open, setOpen] = useState<string[]>([]);
  const turn = (id: string) => setOpen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {formats.map((format) => {
        const turned = open.includes(format.id);
        return (
          <button key={format.id} type="button" onClick={() => turn(format.id)} aria-expanded={turned} className="flip-3d">
            <span className={cn('flip-3d-inner', turned && 'is-turned')}>
              <span className="flip-3d-face border border-border bg-card" aria-hidden={turned}>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><format.icon className="h-7 w-7" aria-hidden="true" /></span>
                <span className="mt-5 font-display text-3xl font-semibold">{format.title}</span>
                <span className="mt-2 text-muted-foreground">{format.best}</span>
                <span className="mt-auto flex items-center gap-2 pt-4 font-semibold text-primary"><RotateCw className="h-4 w-4" aria-hidden="true" />See what happens</span>
              </span>
              <span className="flip-3d-face flip-3d-back bg-[#0E7C66] text-white" aria-hidden={!turned}>
                <span className="font-display text-2xl font-semibold">What happens</span>
                {format.happens.map((item) => <span key={item} className="mt-3 flex items-start gap-3 text-lg leading-snug"><Check className="mt-1 h-5 w-5 flex-none text-[#F0D98A]" aria-hidden="true" />{item}</span>)}
                <span className="mt-auto flex items-center gap-2 pt-4 font-semibold"><RotateCw className="h-4 w-4" aria-hidden="true" />Turn back</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default FormatCards;
