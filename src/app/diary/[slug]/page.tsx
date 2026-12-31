import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CalendarClock, Check, Clock, MonitorPlay, Video } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SeriesArt from '@/components/SeriesArt';
import { Button } from '@/components/ui/button';
import { channels, diaryLinks, seriesList } from '@/content/series';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => seriesList.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const series = seriesList.find((s) => s.slug === slug);
  return series ? { title: `${series.title} | Scale with Olaiya`, description: `${series.intro} Coming soon.` } : {};
}

const SeriesPage = async ({ params }: Props) => {
  const { slug } = await params;
  const series = seriesList.find((s) => s.slug === slug);
  if (!series) notFound();

  const [main, second] = series.watch.map((c) => channels[c]);
  const details = [
    { icon: CalendarClock, label: 'Frequency', text: series.frequency },
    { icon: Video, label: 'Format', text: series.format },
    { icon: Clock, label: 'Length', text: series.length },
    { icon: MonitorPlay, label: 'Where to watch', text: series.watchNote },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow pt-16">
        <section className="top-band">
          <div className="container mx-auto grid items-center gap-10 px-6 py-12 md:py-20 lg:grid-cols-2 lg:gap-14">
            <div>
              <Link href="/diary" className="text-sm font-medium text-quiet hover:text-foreground">← The Diary</Link>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">{series.title}</h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-quiet">{series.intro}</p>
              <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-foreground/20 px-4 py-2 text-sm font-medium"><span className="h-2 w-2 rounded-full bg-[#C9A227]" />Episodes coming soon</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Button asChild size="lg"><a href={main.href} target="_blank" rel="noopener noreferrer">Follow on {main.name}</a></Button>
                <Button asChild size="lg" variant="outline" className="border-foreground/60 bg-transparent text-foreground hover:bg-foreground hover:text-background"><Link href="/#contact">Tell Me When It Starts</Link></Button>
              </div>
            </div>
            <SeriesArt name={series.slug} className="aspect-[8/5] w-full rounded-2xl border border-foreground/10 shadow-2xl" />
          </div>
        </section>

        <section className="container mx-auto grid max-w-6xl gap-12 px-6 py-16 md:py-20 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-semibold tracking-tight">About the Series</h2>
            {series.about.map((p) => <p key={p} className="mt-4 text-lg leading-relaxed text-muted-foreground">{p}</p>)}

            <h2 className="mt-12 text-3xl font-semibold tracking-tight">What You’ll Learn in Each Episode</h2>
            <ul className="mt-6 space-y-4">
              {series.learn.map((item) => (
                <li key={item} className="flex items-start gap-3 text-lg"><span className="mt-1 grid h-6 w-6 flex-shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Check className="h-4 w-4" aria-hidden="true" /></span>{item}</li>
              ))}
            </ul>

            <blockquote className="my-12 border-l-4 border-primary pl-5 font-display text-2xl leading-snug">{series.quote}</blockquote>

            <h2 className="text-3xl font-semibold tracking-tight">How an Episode Runs</h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-2">
              {series.steps.map((step, i) => (
                <li key={step.title} className="rounded-2xl border border-border bg-card p-5">
                  <span className="font-display text-3xl font-semibold lining-nums leading-none text-primary">{i + 1}</span>
                  <h3 className="mt-3 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-1 text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <aside>
            <div className="space-y-6 rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-24">
              <h2 className="text-2xl font-semibold">Series Details</h2>
              <dl className="space-y-5">
                {details.map((d) => (
                  <div key={d.label} className="flex items-start gap-3">
                    <d.icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                    <div><dt className="font-semibold">{d.label}</dt><dd className="text-muted-foreground">{d.text}</dd></div>
                  </div>
                ))}
              </dl>
              <div className="space-y-3 border-t border-border pt-6">
                <Button asChild className="w-full"><a href={main.href} target="_blank" rel="noopener noreferrer">Follow on {main.name}</a></Button>
                <Button asChild variant="outline" className="w-full"><a href={second.href} target="_blank" rel="noopener noreferrer">Follow on {second.name}</a></Button>
              </div>
            </div>
          </aside>
        </section>

        <section className="bg-secondary/30 py-16 md:py-20">
          <div className="container mx-auto max-w-6xl px-6">
            <div className="text-center">
              <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{series.topicsTitle}</h2>
              <p className="mt-3 text-lg text-muted-foreground">The first episodes will appear here when they’re ready.</p>
            </div>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {series.topics.map((topic) => (
                <li key={topic} className="flex min-h-[11rem] flex-col rounded-2xl border border-dashed border-primary/40 bg-card p-5">
                  <span className="self-start rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{series.topicTag ?? 'Coming soon'}</span>
                  <h3 className="mt-5 text-xl font-semibold leading-snug">{topic}</h3>
                </li>
              ))}
            </ul>
            <div className="mt-12 flex flex-col items-start gap-6 rounded-2xl border border-primary/25 bg-primary/10 p-6 dark:border-transparent dark:bg-[#0F1B2D] md:flex-row md:items-center md:justify-between md:p-10">
              <div>
                <p className="text-sm font-medium text-primary">While you wait</p>
                <h2 className="mt-1 text-2xl font-semibold md:text-3xl">{series.tool.title}</h2>
                <p className="mt-2 max-w-xl text-quiet">{series.tool.text}</p>
              </div>
              <Button asChild size="lg" className="flex-shrink-0"><a href={series.tool.href}>{series.tool.button}</a></Button>
            </div>
          </div>
        </section>

        <section className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
          <h2 className="text-3xl font-semibold tracking-tight">More From the Diary</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {diaryLinks.filter((item) => item.art !== series.slug).map((item) => (
              <Link key={item.href} href={item.href} className="group overflow-hidden rounded-2xl border border-border bg-card transition hover:border-primary/50 hover:shadow-xl">
                <SeriesArt name={item.art} className="aspect-[8/5] w-full" />
                <div className="p-5"><h3 className="text-xl font-semibold">{item.label}</h3><p className="mt-1 text-sm text-muted-foreground">{item.description}</p><span className="mt-3 inline-flex items-center text-sm font-medium text-primary">{item.action}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></span></div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default SeriesPage;
