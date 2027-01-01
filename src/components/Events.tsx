'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { type Event, getAllEvents } from '@/lib/events';
import { cn } from '@/lib/utils';
import MotionWrap from './MotionWrap';
import Link from 'next/link';
import { Calendar, ChevronLeft, ChevronRight, Loader2, MapPin } from 'lucide-react';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const key = (year: number, month: number, day: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

// Event dates are plain days such as "2027-01-15", so they are read as UTC to stop them moving a day.
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });

/** The month calendar. The homepage and the Events page both show this one, so an event only needs adding once. */
const Events = ({ onEventsPage = false }: { onEventsPage?: boolean }) => {
    const [events, setEvents] = useState<Event[] | null>(null);
    const [today, setToday] = useState('');
    const [view, setView] = useState({ year: 0, month: 0 });
    const [selected, setSelected] = useState<string | null>(null);

    useEffect(() => {
        const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
        const show = (date: string) => setView({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) - 1 });
        setToday(now);
        show(now);
        const fromGoogle: Promise<Event[]> = fetch('/api/calendar').then((r) => (r.ok ? r.json() : [])).catch(() => []);
        Promise.all([getAllEvents(), fromGoogle]).then((lists) => {
            const all = lists.flat();
            const dated = all.filter((e) => /^\d{4}-\d{2}-\d{2}/.test(e.date)).map((e) => ({ ...e, date: e.date.slice(0, 10) }));
            dated.sort((a, b) => a.date.localeCompare(b.date));
            setEvents(dated);
            const next = dated.find((e) => e.date >= now);
            if (next) show(next.date);
        });
    }, []);

    const move = (by: number) => {
        const d = new Date(Date.UTC(view.year, view.month + by, 1));
        setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
        setSelected(null);
    };

    const blanks = (new Date(Date.UTC(view.year, view.month, 1)).getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();
    const onDay = (date: string) => (events ?? []).filter((e) => e.date === date);
    const upcoming = (events ?? []).filter((e) => e.date >= today).slice(0, 3);
    const listed = selected ? onDay(selected) : upcoming;

    return (
        <MotionWrap>
            <section id="events" className="scroll-mt-24 py-20 bg-secondary/20" style={{'--animation-delay': '0.7s'} as React.CSSProperties}>
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <header className="text-center mb-12 max-w-3xl mx-auto">
                        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-2 text-sm font-medium mb-6 anim d-1">
                            <Calendar className="w-4 h-4" />
                            <span>{onEventsPage ? 'Pick a date' : 'AI Events Calendar'}</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">{onEventsPage ? 'Upcoming events' : 'Learn AI Live With Me'}</h2>
                        <p className="mt-4 text-lg text-muted-foreground">
                            {onEventsPage ? 'New dates appear here as they are booked. Tap a highlighted day to see what’s on.' : 'AI webinars, workshops and open Q&A for practice owners and their teams. New dates appear here as they are booked.'}
                        </p>
                    </header>

                    {!events ? (
                        <div className="flex justify-center items-center h-64">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.2fr_1fr]">
                            <div className="glass-card rounded-2xl border border-border p-4 sm:p-6">
                                <div className="mb-4 flex items-center justify-between">
                                    <Button variant="ghost" size="icon" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft className="h-5 w-5" /></Button>
                                    <h3 className="text-lg font-semibold" aria-live="polite">{format(key(view.year, view.month, 1), { month: 'long', year: 'numeric' })}</h3>
                                    <Button variant="ghost" size="icon" onClick={() => move(1)} aria-label="Next month"><ChevronRight className="h-5 w-5" /></Button>
                                </div>
                                <div className="grid grid-cols-7 gap-1 text-center text-sm">
                                    {WEEKDAYS.map((d) => <div key={d} className="py-2 text-xs font-medium text-muted-foreground">{d}</div>)}
                                    {Array.from({ length: blanks }, (_, i) => <div key={`blank-${i}`} />)}
                                    {Array.from({ length: days }, (_, i) => {
                                        const date = key(view.year, view.month, i + 1);
                                        const booked = onDay(date);
                                        const box = cn('relative grid h-11 place-items-center rounded-lg', date === today && 'ring-1 ring-primary');
                                        return booked.length ? (
                                            <button
                                                key={date}
                                                type="button"
                                                onClick={() => setSelected(selected === date ? null : date)}
                                                aria-pressed={selected === date}
                                                aria-label={`${format(date, { day: 'numeric', month: 'long' })}: ${booked.map((e) => e.title).join(', ')}`}
                                                className={cn(box, 'bg-primary font-semibold text-primary-foreground transition hover:bg-primary/90', selected === date && 'ring-2 ring-[#C9A227] ring-offset-2 ring-offset-background')}
                                            >
                                                {i + 1}
                                                <span className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-[#C9A227]" />
                                            </button>
                                        ) : (
                                            <div key={date} className={cn(box, 'text-muted-foreground')} aria-current={date === today ? 'date' : undefined}>{i + 1}</div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="glass-card flex flex-col rounded-2xl border border-border p-6">
                                <h3 className="text-lg font-semibold">{selected ? format(selected, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Coming up'}</h3>
                                {listed.length > 0 ? (
                                    <ul className="mt-4 space-y-4">
                                        {listed.map((event) => (
                                            <li key={event.id} className="flex gap-4 rounded-xl border border-border bg-background/40 p-4">
                                                <div className="w-12 flex-shrink-0 text-center">
                                                    <div className="text-2xl font-semibold leading-none">{format(event.date, { day: 'numeric' })}</div>
                                                    <div className="mt-1 text-xs uppercase text-primary">{format(event.date, { month: 'short' })}</div>
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-medium">{event.title}</h4>
                                                    {event.time && <p className="mt-0.5 text-xs font-medium text-primary">{event.time} (Lagos time)</p>}
                                                    <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                                                    {(event.location || event.category) && (
                                                        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{event.location || event.category}</p>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-3 text-muted-foreground">The next AI session hasn’t been booked yet. Join the newsletter to hear about it first, or invite me to speak to your team.</p>
                                )}
                                <div className="mt-auto flex flex-col gap-3 pt-6">
                                    {upcoming.length > 0
                                        ? <Button asChild><Link href={onEventsPage ? '#details' : '/events'}>See event details</Link></Button>
                                        : <Button asChild><Link href={onEventsPage ? "#newsletter" : "/#contact"}>Tell me about the next one</Link></Button>}
                                    <Button asChild variant="outline"><Link href="/keynote">Invite me to speak on AI</Link></Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </MotionWrap>
    );
};

export default Events;
