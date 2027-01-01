'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { isPathway, type Pathway } from '@/content/pathways';

// Which side of the business he is looking at. Every page shares it, and the browser remembers it, so it stays where he put it.
const KEY = 'swo-side', heard = new Set<() => void>();
let now: Pathway | undefined;
const inAddress = () => { const v = new URLSearchParams(window.location.search).get('side'); return isPathway(v) ? v : undefined; };
const stored = (): Pathway => { try { const v = localStorage.getItem(KEY); return isPathway(v) ? v : 'dental'; } catch { return 'dental'; } };
const read = () => (now ??= inAddress() ?? stored());
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
function put(side: Pathway) {
  now = side;
  try { localStorage.setItem(KEY, side); } catch { /* A browser that keeps nothing still works until it is closed. */ }
  // The address no longer says another side than the page.
  const url = new URL(window.location.href);
  if (url.searchParams.has('side')) { url.searchParams.delete('side'); window.history.replaceState(window.history.state, '', url); }
  for (const f of heard) f();
}

export function useSide(): [Pathway, (side: Pathway) => void] {
  const side = useSyncExternalStore(listen, read, () => 'dental' as const);
  // A link such as /leads?side=general chooses the side, also when he was on another page already.
  useEffect(() => { const asked = inAddress(); if (asked) put(asked); }, []);
  return [side, useCallback((s: Pathway) => put(s), [])];
}
