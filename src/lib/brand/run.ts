// Saves a brand from /build-my-brand to the person's lead card, and tells Ismail once it is finished.
import { randomUUID } from 'node:crypto';
import { missing, offerGaps, words, QUESTIONS } from '../../content/brand-brief.ts';
import { tellIsmail } from '../leads/email.ts';
import { getSettings, upsertLead } from '../leads/store.ts';
import { GROUPS } from '../leads/types.ts';
import { BRAND_SOURCE, putBrand, type GivenBrand, type Kept, type Ref } from './card.ts';

const row = (id: string, a: GivenBrand['answers']) => { const q = QUESTIONS.find((x) => x.id === id)!; const w = words(q, a).replace(/\s*\n\s*/g, ', '); return w ? [`${q.short}: ${w.slice(0, 300)}`] : []; };

/** One card for each email address, like everything else in Leads. Null when the card is full. */
export async function saveBrand(given: GivenBrand): Promise<Ref | null> {
  const fresh = { id: randomUUID(), key: randomUUID() };
  let kept = null as Kept | null;
  const lead = await upsertLead(given, BRAND_SOURCE, (card, isNew) => { kept = putBrand(card, given, isNew, fresh); return kept ? undefined : false; });
  if (!kept) return null;
  if (kept.finished) {
    const a = given.answers, blank = missing(a);
    // The answers are saved already, so a problem with the email never loses them.
    await tellIsmail(await getSettings(), kept.back ? `${lead.name} stopped your emails before, and now wants a brand` : `New brand to build: ${String(a.brand)}`, [
      kept.back ? `**${lead.name}** (${lead.email}) once stopped all emails. Someone has now registered a brand with that address. If you believe it is them, reply yourself and move the card out of Do not contact.` : `**${lead.name}** finished the questions for **${String(a.brand).replace(/\*/g, '')}**.`, '',
      ...['does', 'field', 'stage', 'say', 'items', 'timing', 'date', 'decides'].flatMap((id) => row(id, a)), '',
      `Group: ${GROUPS[lead.group ?? 'unknown']}, ${lead.score ?? 0} points`, `Email: ${lead.email}`,
      `WhatsApp: ${lead.phone ? `${lead.phone}${lead.may.whatsapp && !lead.may.whatsapp.stoppedAt ? '' : ' (they did not agree to WhatsApp messages)'}` : 'not given'}`,
      `Missing for print: ${blank.map((q) => q.short).join(', ') || 'nothing'}`, '', 'Every answer is on the lead card, under Brands.',
      `A first draft of their offer is there too, and only you can see it. ${offerGaps(a).length ? `${offerGaps(a).length} of the answers it uses are empty` : 'They answered everything it uses'}.`,
    ], `brand-${kept.ref.id}`).catch(() => console.error('Brands: could not email Ismail'));
  }
  return kept.ref;
}
