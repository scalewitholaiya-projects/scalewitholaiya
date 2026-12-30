// Days as plain text, such as 2027-03-19. Nothing here knows about clocks.
import { DAY } from './score.ts';

export const add = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** 0 is Sunday and 5 is Friday. */
export const weekdayOf = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
export const mondayOf = (d: string) => add(d, -((weekdayOf(d) + 6) % 7));
export const nextMonth = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
/** The Friday of the week a day is in. */
export const fridayOf = (d: string) => add(mondayOf(d), 4);
