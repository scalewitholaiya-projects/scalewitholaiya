// Which of the two pathways a card and its sale are on. A sale follows its card until its papers go out. After that it keeps the pathway they went out with.
import type { Pathway } from '../../content/pathways.ts';
import type { Lead, OneSale, Tool } from './types.ts';

/** Its papers have gone out, or they said yes. Papers that were all taken back don't count, because new ones follow. */
export const wentOut = (d?: Pick<OneSale, 'sentAt' | 'agreedAt' | 'signedAt' | 'papers'>) => Boolean(d && (d.sentAt || d.agreedAt || d.signedAt)) && !(d!.papers?.length && d!.papers.every((p) => p.stopped));
export function followPath(lead: Lead): void {
  const d = lead.deal;
  if (!d || wentOut(d)) return;
  if (lead.pathway) d.path = lead.pathway; else delete d.path;
}
/** The pathway of one sale, or of the card where the sale doesn't say. Nothing means that nobody has said yet, and it is never guessed. */
export const pathOf = (lead: Pick<Lead, 'pathway'>, sale?: Pick<OneSale, 'path'>): Pathway | undefined => sale?.path ?? lead.pathway;
/** Cards that wait for him to say which side they belong on. Someone who asked him to stop isn't waiting for anything. */
export const unsorted = <T extends Pick<Lead, 'pathway' | 'stage'>>(leads: T[]): T[] => leads.filter((l) => !l.pathway && l.stage !== 'stop');

/** What a free tool or form already tells us: the page they used was written for one side. It fills an empty side only, and never changes one that is set. */
const TOOL_SIDE: Partial<Record<Tool, Pathway>> = { 'lost-patient-check': 'dental', 'lost-customer-check': 'general' };
export function takeSide(lead: Lead, said?: Pathway, tool?: Tool): void {
  const side = said ?? (tool && TOOL_SIDE[tool]);
  if (side && !lead.pathway) lead.pathway = side;
}
