'use client';

import { useEffect } from 'react';
import { carry, foundPlace } from '@/lib/found';

/** Someone who came through one of our links, such as /from/tiktok, keeps that place on the links they press next. For anyone else this does nothing. */
export function FoundBy() {
  useEffect(() => {
    if (!foundPlace()) return;
    const mark = (e: Event) => {
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null, place = foundPlace();
      const to = link && place && carry(link.getAttribute('href')!, window.location.href, place);
      if (to) link.setAttribute('href', to);
    };
    document.addEventListener('pointerdown', mark, true); document.addEventListener('click', mark, true);
    return () => { document.removeEventListener('pointerdown', mark, true); document.removeEventListener('click', mark, true); };
  }, []);
  return null;
}
