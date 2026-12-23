// Dates for plans and reports. Pure: nothing here reads the clock.
const DAY = 86_400_000;

/** Accepts only a real yyyy-mm-dd date between 2000 and 2100. */
export function parseDate(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const time = Date.UTC(y, mo - 1, d);
  const back = new Date(time);
  if (y < 2000 || y > 2100 || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return time;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "1 Jan 2026 to 7 Jan 2026" for days counted from a start date, or nothing without one. */
export function dates(start: number | null, from: number, to: number): string {
  if (start === null) return '';
  return `${dateFormat.format(start + (from - 1) * DAY)} to ${dateFormat.format(start + (to - 1) * DAY)}`;
}

export function localTimestamp(d: Date): string {
  const p = (n: number) => String(Math.trunc(Math.abs(n))).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${off < 0 ? '-' : '+'}${p(off / 60)}:${p(off % 60)}`;
}

export function formatCompleted(completedAt: string): string {
  const time = parseDate(completedAt.slice(0, 10));
  return time === null ? completedAt : `${dateFormat.format(time)}, ${completedAt.slice(11, 16)}`;
}
