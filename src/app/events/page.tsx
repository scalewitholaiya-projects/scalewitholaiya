import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, MapPin, MessageCircle } from 'lucide-react';
import Events from '@/components/Events';
import FlipCalendar from '@/components/FlipCalendar';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import NetField from '@/components/NetField';
import { Button } from '@/components/ui/button';
import { getAllEvents, type Event } from '@/lib/events';
import { getGoogleEvents } from '@/lib/google-calendar';

export const metadata: Metadata = {
  title: 'Events & Sessions | Scale with Olaiya',
  description: 'Learn AI live with Ismail Olaiya: webinars, workshops, masterclasses and open Q&A for business owners and teams. See the calendar of upcoming events.',
  keywords: ['AI business events', 'AI workshops', 'AI masterclass', 'business strategy webinars', 'Ismail Olaiya events'],
};

// Pick up changes made in the admin or Google Calendar within about five minutes, without republishing the site.
export const revalidate = 300;

const heading = 'text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl';

// Event dates are plain days such as "2027-01-15", so they are read as UTC to stop them moving a day.
const longDate = (date: string) => new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const askLink = (event: Event) => `https://wa.me/2348100985574?text=${encodeURIComponent(`Hello, I would like to know more about ${event.title} on ${longDate(event.date)}.`)}`;

const EventCard = ({ event, past = false }: { event: Event; past?: boolean }) => (
  <article className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
    <div className="min-w-0">
      <p className="flex items-start gap-2 font-medium text-primary"><CalendarDays className="mt-0.5 h-5 w-5 flex-none" aria-hidden="true" />{longDate(event.date)}{event.time && `, ${event.time} (Lagos time)`}</p>
      <h3 className="mt-2 text-2xl font-semibold sm:text-3xl">{event.title}</h3>
      {event.description && <p className="mt-2 whitespace-pre-line text-muted-foreground">{event.description}</p>}
      {(event.location || event.category) && <p className="mt-3 flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 flex-none" aria-hidden="true" />{event.location || event.category}</p>}
    </div>
    {!past && <Button asChild size="lg" className="flex-none"><a href={askLink(event)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-5 w-5" aria-hidden="true" />Ask about this event</a></Button>}
  </article>
);

const EventsPage = async () => {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
  const events = (await Promise.all([getAllEvents(), getGoogleEvents()])).flat().filter((e) => /^\d{4}-\d{2}-\d{2}/.test(e.date));
  const upcoming = events.filter((e) => e.date.slice(0, 10) >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => e.date.slice(0, 10) < today).sort((a, b) => b.date.localeCompare(a.date));
  const next = upcoming[0];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        <section className="dark top-band relative overflow-hidden">
          <NetField />
          <div className="container relative mx-auto grid items-center gap-12 px-6 pb-16 pt-28 md:pb-20 lg:min-h-[44rem] lg:grid-cols-2 lg:gap-8">
            <div className="min-w-0">
              <p className="text-sm/6 text-quiet">Events</p>
              <h1 className="mt-3 text-balance text-5xl font-semibold tracking-tight md:text-6xl">Learn practical AI, live</h1>
              <p className="mt-4 max-w-xl text-lg text-quiet">Webinars, workshops, masterclasses and open Q&A for business owners and teams. Plain words, real examples and time for your questions.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-14 px-8 text-base font-semibold"><a href="#events">See the calendar</a></Button>
                <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base"><Link href="#newsletter">Tell me about the next one</Link></Button>
              </div>
            </div>
            <div className="min-w-0">
              <FlipCalendar next={next && { title: next.title, date: longDate(next.date), time: next.time, place: next.location || next.category }} />
            </div>
          </div>
        </section>

        <Events onEventsPage />

        {upcoming.length > 0 && (
          <section id="details" className="scroll-mt-16 py-16 md:py-24">
            <div className="container mx-auto max-w-5xl px-6">
              <h2 className={heading}>Event details</h2>
              <div className="mt-8 space-y-5">{upcoming.map((event) => <EventCard key={event.id} event={event} />)}</div>
            </div>
          </section>
        )}

        {past.length > 0 && (
          <section className="py-16 md:py-24">
            <div className="container mx-auto max-w-5xl px-6">
              <h2 className={heading}>Past events</h2>
              <div className="mt-8 space-y-5">{past.map((event) => <EventCard key={event.id} event={event} past />)}</div>
            </div>
          </section>
        )}

        <section className="dark bg-[#0E7C66] py-16 text-white md:py-20">
          <div className="container mx-auto flex max-w-5xl flex-col items-start gap-8 px-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className={heading}>Want this for your own team?</h2>
              <p className="mt-3 max-w-xl text-lg">Invite Ismail to give a talk, run a workshop or train your staff.</p>
            </div>
            <Button asChild size="lg" className="h-14 flex-none px-8 text-base font-semibold"><Link href="/keynote#plan">Plan your session</Link></Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default EventsPage;
