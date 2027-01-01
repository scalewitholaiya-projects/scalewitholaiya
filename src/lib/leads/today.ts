// Who he should contact today, each side by itself. The admin and the morning email both read it from here, so they never say two things.
import { BOTH, SIDE_NAMES, type Pathway } from '../../content/pathways.ts';
import { morningList, type Section } from './card.ts';
import { dueProspects, whatNext, type Prospect } from './prospects.ts';
import type { Lead } from './types.ts';

/** "none": cards that wait for him to say which side they are on. They show too, so nobody is missed before they are sorted. */
export type SideKey = Pathway | 'none';
export interface TodaySide { key: SideKey; name: string; people: Section[]; meet: Section['items']; count: number }
export function todayOf(leads: Lead[], list: Prospect[] = [], now = Date.now()): TodaySide[] {
  return ([...BOTH, 'none'] as SideKey[]).map((key) => {
    const people = morningList(leads.filter((l) => (l.pathway ?? 'none') === key), now), meet = dueProspects(list.filter((p) => (p.path ?? 'none') === key), now).map((p) => ({ id: '', name: p.name, text: whatNext(p) }));
    return { key, name: SIDE_NAMES[key], people, meet, count: people.reduce((n, s) => n + s.items.length, 0) + meet.length };
  });
}
