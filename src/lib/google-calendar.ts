import ICAL from 'ical.js';
import type { Event } from './events';

// The public Google calendar made only for events (Settings > Integrate calendar > Calendar ID).
// It isn't a secret. Leave it empty to show only the events added in the admin.
const EVENTS_CALENDAR_ID = '982dc99e9c0b5e177160c7cc7881f0b81143f044fb6518cf4586bca867fdceb8@group.calendar.google.com';

const DAY = 24 * 60 * 60 * 1000;
const LAGOS = 'Africa/Lagos';
const lagosDate = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: LAGOS });

/** Turns the calendar's rich text into plain text, without call links, so strangers can't join from the website. */
function plainText(text: string | null): string {
    return (text ?? '')
        .replace(/-::~[\s\S]*?~::-/g, '')
        .replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !/meet\.google\.com|zoom\.us|teams\.(microsoft|live)\.com/i.test(line))
        .join('\n');
}

function toEvent(id: string, item: ICAL.Event, start: ICAL.Time): Event {
    const at = start.toJSDate();
    const date = start.isDate ? start.toString() : lagosDate(at);
    const location = plainText(item.location);
    const online = !location && /https?:/i.test(item.location ?? '');
    return {
        id,
        date,
        day: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }),
        time: start.isDate ? undefined : at.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: LAGOS }),
        title: item.summary,
        description: plainText(item.description),
        location: online || /^https?:/i.test(location) ? 'Online' : location || undefined,
        featured: false,
    };
}

/** Events from 90 days ago to a year ahead. A repeating event shows its next 12 dates. */
export function readCalendar(ics: string, now = new Date()): Event[] {
    const calendar = new ICAL.Component(ICAL.parse(ics));
    calendar.getAllSubcomponents('vtimezone').forEach((zone) => ICAL.TimezoneService.register(zone));
    const from = now.getTime() - 90 * DAY;
    const until = now.getTime() + 365 * DAY;
    const today = lagosDate(now);
    const events: Event[] = [];
    // "Busy" means the calendar hides its details, so there is nothing to show.
    const add = (id: string, item: ICAL.Event, start: ICAL.Time) => {
        const status = item.component.getFirstPropertyValue('status');
        if (status !== 'CANCELLED' && item.summary && item.summary !== 'Busy') events.push(toEvent(id, item, start));
    };

    for (const component of calendar.getAllSubcomponents('vevent')) {
        const event = new ICAL.Event(component);
        if (!event.startDate || event.isRecurrenceException()) continue;
        if (!event.isRecurring()) {
            const time = event.startDate.toJSDate().getTime();
            if (time >= from && time <= until) add(event.uid, event, event.startDate);
            continue;
        }
        const dates = event.iterator();
        let shown = 0;
        for (let next = dates.next(), i = 0; next && i < 5000 && shown < 12; next = dates.next(), i++) {
            if (next.toJSDate().getTime() > until) break;
            const { item, startDate } = event.getOccurrenceDetails(next);
            if ((startDate.isDate ? startDate.toString() : lagosDate(startDate.toJSDate())) < today) continue;
            add(`${event.uid}-${next.toString()}`, item, startDate);
            shown++;
        }
    }
    return events;
}

export async function getGoogleEvents(): Promise<Event[]> {
    // Only a separate events calendar is accepted, never someone's personal one.
    if (!EVENTS_CALENDAR_ID.endsWith('@group.calendar.google.com')) return [];
    try {
        const url = `https://calendar.google.com/calendar/ical/${encodeURIComponent(EVENTS_CALENDAR_ID)}/public/basic.ics`;
        const response = await fetch(url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw new Error(`Google Calendar answered ${response.status}`);
        return readCalendar(await response.text());
    } catch (error) {
        console.error('Error reading the Google events calendar:', error);
        return [];
    }
}
