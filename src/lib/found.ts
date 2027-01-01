import { isPlace, type Place } from '../content/business.ts';

// The place in the link someone came through, such as "tiktok". It comes from the address of the first page they open, and is kept
// in this page's memory only: no cookie, nothing stored on their device, and gone when they leave.
let place: Place | undefined;

export function foundPlace(): Place | undefined {
  if (!place && typeof window !== 'undefined') { const from = new URLSearchParams(window.location.search).get('from'); if (isPlace(from)) place = from; }
  return place;
}

/** Pages that open by themselves and not inside the website's own pages, so the place has to travel in their address. */
const APART = ['/lost-patient-check', '/lost-customer-check', '/offer', '/assessment', '/calculator', '/checklist', '/prompts', '/diagnostic', '/website-check', '/questions', '/build-my-brand'];
/** The same link, with the place on it. Undefined when it needs none. */
export function carry(href: string, here: string, from: Place): string | undefined {
  let url: URL;
  try { url = new URL(href, here); } catch { return undefined; }
  if (url.hostname === 'calendly.com') { if (url.searchParams.has('utm_source')) return undefined; url.searchParams.set('utm_source', from); return url.href; }
  if (url.origin !== new URL(here).origin || url.searchParams.has('from') || !APART.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) return undefined;
  url.searchParams.set('from', from);
  return url.href;
}
