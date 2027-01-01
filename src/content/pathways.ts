// The two roads into the business, agreed on Jan 1, 2027. Every lead and every check result carries one of these in a field called "pathway".
// The Lost Patient Check sets "dental". A lead from before this, or from anywhere else, has none until something or someone says which it is.
export const PATHWAYS = { dental: 'Dental practice', general: 'Every other business' } as const;
export type Pathway = keyof typeof PATHWAYS;
/** How the numbers name each one. */
export const SIDE_NAMES = { dental: 'Dental practices', general: 'Every other business', none: 'Not set yet' } as const;
export const isPathway = (v: unknown): v is Pathway => typeof v === 'string' && Object.hasOwn(PATHWAYS, v);
