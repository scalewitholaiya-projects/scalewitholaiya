// Puts someone from /build-my-brand on their lead card. No secrets here, so the practice page uses it too.
import { BRAND_WORDING, POINTS_NOTICE, SAVE_NOTICE, isDental, missing, type BrandAnswers } from '../../content/brand-brief.ts';
import { WHATSAPP_ASK } from '../../../tools/free-tools/src/questions/data.v1.ts';
import type { Place } from '../../content/business.ts';
import { iso, log, move, refresh } from '../leads/card.ts';
import { takeSide } from '../leads/pathway.ts';
import type { Brand, Lead } from '../leads/types.ts';

export const BRAND_SOURCE = 'Build My Brand';
/** One person can register a few brands. More than this is not a real client. */
export const MOST_BRANDS = 6;

export interface Ref { id: string; key: string }
export interface GivenBrand { name: string; email: string; phone?: string; whatsapp: boolean; answers: BrandAnswers; done: boolean; ref?: Ref; place?: Place }

export type Kept = { ref: Ref; first: boolean; finished: boolean; back: boolean };
/** Adds the brand to a card, or brings it up to date. Null when this card already holds too many brands. */
export function putBrand(card: Lead, given: GivenBrand, isNew: boolean, fresh: Ref, now = iso()): Kept | null {
  const back = card.stage === 'stop';
  const brands = card.brands ?? [];
  // Only the browser that registered a brand holds its key, so nobody else can change it.
  let brand: Brand | undefined = given.ref && brands.find((b) => b.id === given.ref!.id && b.key === given.ref!.key);
  const first = !brand;
  if (!brand) {
    if (brands.length >= MOST_BRANDS) return null;
    brand = { id: fresh.id, key: fresh.key, at: now, savedAt: now, wording: BRAND_WORDING, answers: {} };
    brands.push(brand);
  }
  const finished = given.done && !brand.doneAt;
  Object.assign(brand, { savedAt: now, answers: given.answers, wording: BRAND_WORDING, ...(finished && { doneAt: now }) });
  card.brands = brands;

  const a = given.answers;
  card.answers = { ...card.answers, what: a.does as string, ...(a.timing && { timing: a.timing as string }), ...(a.decides && { decides: a.decides as string }) };
  // What kind of business it is says which side they belong on. A side he has set himself stays.
  if (a.field) takeSide(card, isDental(a) ? 'dental' : 'general');
  card.business.name ||= (a.brand as string).slice(0, 120);
  if (given.phone) card.phone = given.phone;
  if (!isNew && first) card.source.latest = BRAND_SOURCE;
  if (isNew && given.place) card.source.place = given.place;
  delete card.imported;
  // Someone who stopped everything stays stopped until Ismail has checked that it is really them.
  if (!back) {
    if (!card.may.contact || card.may.contact.stoppedAt) card.may.contact = { at: now, wording: `“${SAVE_NOTICE}” (${BRAND_SOURCE}, ${BRAND_WORDING})` };
    if (given.phone && given.whatsapp && (!card.may.whatsapp || card.may.whatsapp.stoppedAt)) card.may.whatsapp = { at: now, wording: `“${WHATSAPP_ASK}” (${BRAND_SOURCE}, ${BRAND_WORDING})` };
  }
  if (first) log(card, 'answers', `Registered a brand: ${a.brand}\nNotice shown: “${POINTS_NOTICE.title} ${POINTS_NOTICE.text}” (${BRAND_WORDING})`, now);
  if (finished) { const n = missing(a).length; log(card, 'answers', `Finished the brand questions for ${a.brand}. ${n ? `${n} ${n === 1 ? 'detail is' : 'details are'} missing for print` : 'Nothing is missing for print'}`, now); }
  else if (given.done && !first) log(card, 'answers', `Changed their brand answers for ${a.brand}`, now);
  if (first || finished) { delete card.repliedAt; if (!card.next?.own) delete card.next; }
  if (['new', 'nurturing', 'quiet', 'closed', 'later', 'lost', 'notfit'].includes(card.stage)) move(card, 'qualifying', now);
  card.lastActivityAt = now;
  refresh(card, Date.parse(now));
  return { ref: { id: brand.id, key: brand.key }, first, finished, back };
}
