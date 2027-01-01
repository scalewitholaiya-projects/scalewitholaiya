// The links for each place he posts, such as /from/tiktok/offer. One press adds one to that week's total. Nobody is identified, and nothing is stored on their device.
import { BOOKING_LINK } from '../../content/booking.ts';
import { LINKED, PAGES, isPlace, type Place } from '../../content/business.ts';
import type { Pathway } from '../../content/pathways.ts';
import type { Headline } from '../../../tools/free-tools/src/lost-patient-check/model.ts';
import type { Step } from '../../../tools/free-tools/src/lost-patient-check/headline.ts';
import { mondayOf } from './business.ts';
import { lagosDay } from './score.ts';
import { addOne } from './store.ts';

/** Where a link leads. It can only be a page of this website, or his own booking page. */
export function leadsTo(place: string, to: string[], origin: string): { url: string; place?: Place } {
  const from = isPlace(place) && LINKED.includes(place) ? place : undefined, path = to.length && to.length <= 4 && to.every((x) => /^[A-Za-z0-9][\w-]{0,80}$/.test(x)) ? to.join('/') : '';
  const url = new URL(path === 'book' ? BOOKING_LINK : `/${path}`, origin);
  if (from) url.searchParams.set(path === 'book' ? 'utm_source' : 'from', from);
  return { url: url.href, ...(from && { place: from }) };
}
/** Apps open a link by themselves to draw its little picture. Those aren't people. */
export const isRobot = (agent: string | null) => !agent || /bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|whatsapp|embed|curl|wget|python|headless|monitor/i.test(agent);
/** The test of the two headlines: one more person who saw one, started the check, or reached their number. Totals only. */
export const countStep = (headline: Headline, step: Step, now = Date.now(), pathway: Pathway = 'dental') => addOne(`check-${mondayOf(lagosDay(now))}`, `${pathway === 'general' ? 'general_' : ''}${headline}_${step}`);
/** Which side the page behind a link speaks to, or nothing when it fits both. */
export const sideOfPage = (path: string): Pathway | undefined => PAGES.find(([p]) => p === path)?.[2];
/** One press, for the place, and for that side of it when the page belongs to one. */
export const countTap = async (place: Place, now = Date.now(), side?: Pathway) => { const week = `taps-${mondayOf(lagosDay(now))}`; await addOne(week, place); if (side) await addOne(week, `${side}_${place}`); };
