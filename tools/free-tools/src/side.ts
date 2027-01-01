// Three tools have two versions: one for dental practices, and one for every other business. They share one set of rules.
// The page says which it is (<html data-look="dental">). Without a page, as in the tests and on the website's own side, it's the general one.
export type Pathway = 'dental' | 'general';
const page = (globalThis as { document?: Document }).document;
export const PATHWAY: Pathway = page?.documentElement?.dataset?.look === 'dental' ? 'dental' : 'general';
export const DENTAL = PATHWAY === 'dental';

/** Where this version of a tool lives: /prompts, or /prompts/dental. */
export const address = (tool: string) => `/${tool}${DENTAL ? '/dental' : ''}`;
/** The two-minute check for this side, and the pages with our prices and websites. */
export const CHECK_PAGE = DENTAL ? '/lost-patient-check' : '/lost-customer-check';
export const PRICES_PAGE = DENTAL ? '/pricing#start-small' : '/services#start-small';
export const SITES_PAGE = DENTAL ? '/websites' : '/services/websites';

const WORDS: [RegExp, string][] = [[/\bCustomers/g, 'Patients'], [/\bcustomers/g, 'patients'], [/\bCustomer/g, 'Patient'], [/\bcustomer/g, 'patient'], [/Businesses/g, 'Practices'], [/businesses/g, 'practices'], [/Business/g, 'Practice'], [/business/g, 'practice']];
/** Our own general words, as a dentist would say them. Never used on words a visitor typed. */
export const asDental = (text: string): string => WORDS.reduce((t, [from, to]) => t.replace(from, to), text);
export const say = (text: string): string => (DENTAL ? asDental(text) : text);

const deep = (value: unknown): unknown => (typeof value === 'string' ? asDental(value)
  : Array.isArray(value) ? value.map(deep)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, FIXED.has(k) ? v : deep(v)])) : value);
/** Names the rules go by. They stay the same on both sides. */
const FIXED = new Set(['id', 'area', 'value', 'key', 'icon', 'category', 'n']);
/** The general words as they are, or their dental version with its own words on top. */
export const words = <T>(general: T, dental?: unknown): T => (DENTAL ? over(deep(general), dental) : general) as T;
function over(base: unknown, own: unknown): unknown {
  if (own === undefined) return base;
  if (base && own && typeof base === 'object' && typeof own === 'object' && !Array.isArray(base) && !Array.isArray(own)) {
    const out: Record<string, unknown> = { ...(base as object) };
    for (const [k, v] of Object.entries(own)) out[k] = over(out[k], v);
    return out;
  }
  return own;
}
/** The same, for a list where each item has an id. */
export const wordsFor = <T extends { id: string }>(general: readonly T[], dental: Record<string, unknown>): T[] => general.map((item) => words(item, dental[item.id]));
