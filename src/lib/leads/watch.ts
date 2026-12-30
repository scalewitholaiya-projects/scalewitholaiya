// The daily look at each care client's own page, Module 7. It opens the page once, the way a visitor would, and never fills in or sends anything.
import { CouldNotOpen, openPage, readAddress, type Opened } from '../website-check/open.ts';
import { log, iso } from './card.ts';
import { findCare, pageProblem, stateOf, caresOf } from './care-plan.ts';
import { lagosDay } from './score.ts';
import { changeLead } from './store.ts';
import type { CarePage, Lead } from './types.ts';
import { nameOf } from './work-plan.ts';

/** Only the tests change these. */
export const eyes: { open: (url: URL) => Promise<Pick<Opened, 'html'>>; wait: number } = { open: (url) => openPage(url), wait: 6000 };
const WHY = { 'not-found': 'The address wasn’t found', 'no-answer': 'It didn’t open', refused: 'It turned our check away. Open it yourself to be sure', 'not-a-page': 'Something else opened, and not a web page' } as const;

/** What is wrong with the page, or nothing. A page that fails is tried again a few seconds later, so one slow moment doesn't raise an alarm. */
export async function lookAt(page: Pick<CarePage, 'url' | 'form' | 'words'>): Promise<string | undefined> {
  const url = readAddress(page.url);
  if (!url) return 'The address isn’t a web address';
  let why: string | undefined;
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise((r) => setTimeout(r, eyes.wait));
    try { why = pageProblem((await eyes.open(url)).html, page); } catch (e) { why = WHY[e instanceof CouldNotOpen ? e.why : 'no-answer']; }
    if (!why) return undefined;
  }
  return why;
}
const MOST_FALLS = 30;
/** Writes what was seen on the card. Answers with the trouble, if it began now. */
export async function savePage(id: string, sale: number, url: string, why: string | undefined, now = Date.now()): Promise<{ lead: Lead | null; began: boolean }> {
  let began = false;
  const lead = await changeLead(id, (card) => {
    began = false;
    const c = findCare(card, sale), page = c?.sale.care?.page;
    if (!page || page.url !== url) return false; // He changed the address a moment ago.
    page.last = { at: iso(now), ok: !why };
    if (why) { if (!page.down) { began = true; page.down = { since: iso(now), why }; log(card, 'note', `Their page had a problem: ${why}`, iso(now)); } else page.down.why = why; }
    else if (page.down) { page.falls = [...(page.falls ?? []), { from: page.down.since, to: iso(now), why: page.down.why }].slice(-MOST_FALLS); delete page.down; log(card, 'note', 'Their page works again', iso(now)); }
  });
  return { lead, began };
}
/** Every page of a client whose care is running. Answers with the ones where trouble began today. */
export async function dailyPages(leads: Lead[], now = Date.now()): Promise<{ leads: Lead[]; fell: { id: string; name: string; why: string; url: string }[] }> {
  const today = lagosDay(now), fell: { id: string; name: string; why: string; url: string }[] = [], fresh = new Map(leads.map((l) => [l.id, l]));
  const list = leads.flatMap((l) => caresOf(l).filter((c) => c.sale.care?.page && ['on', 'ending', 'paused'].includes(stateOf(c, today))).map((c) => ({ lead: l, sale: c.sale.sale, page: c.sale.care!.page! })));
  // Eight at a time, so many clients can't hold up the morning.
  for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(async ({ lead, sale, page }) => {
    try {
      const why = await lookAt(page), got = await savePage(lead.id, sale, page.url, why, now);
      if (got.lead) fresh.set(lead.id, got.lead);
      if (why && got.began) fell.push({ id: lead.id, name: nameOf(lead), why, url: page.url });
    } catch (error) { console.error('Monthly Care: a page was not checked today', error instanceof Error ? error.message : 'error'); }
  }));
  return { leads: leads.map((l) => fresh.get(l.id)!), fell };
}
