// Checks what /build-my-brand sends in, before any of it reaches a card.
import { cleanBrand } from '../../content/brand-brief.ts';
import { isPlace } from '../../content/business.ts';
import { cleanPhone, validEmail } from '../leads/guard.ts';
import type { GivenBrand } from './card.ts';

const text = (v: unknown, most: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, most) : '');

/** Checks what the page sent. Null when the name, email or brand is missing. */
export function readBrand(body: unknown): GivenBrand | null {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, any>;
  const name = text(b.name, 80), email = text(b.email, 255).toLowerCase();
  const answers = cleanBrand(b.answers);
  if (!name || !validEmail(email) || !answers.brand || !answers.does) return null;
  const phone = cleanPhone(b.phone);
  const ref = typeof b.ref?.id === 'string' && typeof b.ref?.key === 'string' ? { id: b.ref.id.slice(0, 60), key: b.ref.key.slice(0, 60) } : undefined;
  return { name, email, ...(phone && { phone }), whatsapp: Boolean(phone) && b.whatsapp === true, answers, done: b.done === true, ...(ref && { ref }), ...(isPlace(b.place) && { place: b.place }) };
}
