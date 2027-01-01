'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';

/** Nothing comes from YouTube until someone presses play. */
export function WinBackVideo({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="aspect-video overflow-hidden rounded-3xl bg-[#0F1B2D] text-white shadow-2xl">
      {on ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="h-full w-full border-0" />
        : <button type="button" onClick={() => setOn(true)} className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-[#C9A227]">
          <span className="grid h-20 w-20 place-items-center rounded-full bg-[#C9A227] text-[#0F1B2D]"><Play className="ml-1 h-9 w-9" aria-hidden="true" fill="currentColor" /></span>
          <span className="font-display text-2xl font-semibold sm:text-3xl">{title}</span>
          <span className="text-sm text-[#D5DCE4]">The video plays from YouTube.</span>
        </button>}
    </div>
  );
}
