import { ArrowRight, CalendarCheck } from 'lucide-react';
import Flow3D from '@/components/Flow3D';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import NetField from '@/components/NetField';
import { Button } from '@/components/ui/button';
import { BOOKING_LINK } from '@/content/booking';
import type { Pathway } from '@/content/pathways';
import { WIN_BACK, videoId } from '@/content/win-back';
import { leadsOn } from '@/lib/leads/config';
import { getSettings } from '@/lib/leads/store';
import { cn } from '@/lib/utils';
import { CopyMessage } from './CopyMessage';
import { WinBackVideo } from './WinBackVideo';

/** The video Ismail added in his admin, if there is one. The page works the same without it. */
async function video(pathway: Pathway): Promise<string | undefined> {
  if (!leadsOn()) return undefined;
  try { const s = await getSettings(); return videoId(pathway === 'general' ? s.videoGeneral : s.videoDental); } catch { return undefined; }
}

export async function WinBackPage({ pathway }: { pathway: Pathway }) {
  const w = WIN_BACK[pathway], id = await video(pathway);
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        <section className={cn('top-band relative overflow-hidden', pathway === 'general' && 'dark')}>
          <NetField />
          <div className="container relative mx-auto grid items-center gap-x-10 gap-y-6 px-6 pb-14 pt-28 md:pb-16 lg:grid-cols-2">
            <div className="min-w-0">
            <p className="inline-flex items-center gap-2.5 rounded-3xl bg-foreground/5 px-4 py-1.5 text-sm font-medium ring-1 ring-inset ring-foreground/15"><span className="h-2 w-2 flex-none rounded-full bg-[#C9A227]" />{w.eyebrow}</p>
            <h1 className="mt-6 text-balance text-5xl font-semibold leading-[1.02] tracking-tight md:text-6xl">{w.title[0]} <span className="font-accent font-medium italic text-primary">{w.title[1]}</span></h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">{w.intro}</p>
            </div>
            <Flow3D kind={pathway === 'general' ? 'win-back' : 'win-back-dental'} className="mx-auto w-full min-w-0 max-w-xl lg:max-w-none" />
          </div>
        </section>

        <div className="container mx-auto max-w-4xl px-6 py-14 md:py-20">
          {id && <section className="mb-14" aria-label="Video"><WinBackVideo id={id} title={w.video} /></section>}

          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Where did they stop?</h2>
          <p className="mt-3 text-muted-foreground">Start with your five newest quiet chats. Fill in the [square brackets] before you send.</p>
          <ol className="mt-8 space-y-6">
            {w.messages.map((m, i) => (
              <li key={m.title} className="rounded-3xl border border-border bg-card p-6 sm:p-8">
                <div className="flex gap-4">
                  <span className="grid h-11 w-11 flex-none place-items-center rounded-full bg-primary font-display text-xl font-semibold text-primary-foreground" aria-hidden="true">{i + 1}</span>
                  <div><h3 className="text-2xl font-semibold leading-tight">{m.title}</h3><p className="mt-1 text-muted-foreground">{m.spot}</p></div>
                </div>
                <p className="mt-5 whitespace-pre-line rounded-2xl rounded-br-sm bg-[#E9F4F0] p-5 leading-relaxed text-[#0F1B2D]">{m.words}</p>
                <div className="mt-4"><CopyMessage words={m.words} title={m.title} /></div>
              </li>
            ))}
          </ol>
          <p className="mt-6 border-l-4 border-[#C9A227] pl-4">{w.rule}</p>

          <h2 className="mt-16 text-3xl font-semibold tracking-tight md:text-4xl">When they write back</h2>
          <dl className="mt-6 divide-y border-y">
            {w.answers.map(([when, then]) => <div key={when} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6"><dt className="font-semibold">{when}</dt><dd className="text-muted-foreground">{then}</dd></div>)}
          </dl>

          <section className="mt-16 rounded-3xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold leading-tight sm:text-3xl">{w.plan.name}</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{w.plan.text}</p>
            <Button asChild variant="outline" className="mt-5 h-12 bg-transparent px-6"><a href={`https://wa.me/2348100985574?text=${encodeURIComponent(w.plan.ask)}`} target="_blank" rel="noopener noreferrer">Ask for my plan<ArrowRight aria-hidden="true" /></a></Button>
            <p className="mt-3 text-sm text-muted-foreground">WhatsApp opens with your message typed in. Nothing goes until you press send.</p>
          </section>

          <section className="mt-8 rounded-3xl bg-[#0F1B2D] dark:bg-[#0B5E4E] p-6 text-white sm:p-10">
            <h2 className="max-w-2xl text-balance text-3xl font-semibold leading-tight md:text-4xl">{w.end.title}</h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#D5DCE4]">{w.end.text}</p>
            <Button asChild size="lg" className="mt-7 h-14 bg-[#C9A227] px-7 text-base font-semibold text-[#0F1B2D] hover:bg-[#D9B544]"><a href={BOOKING_LINK} target="_blank" rel="noopener noreferrer"><CalendarCheck aria-hidden="true" />Book a free Growth Call</a></Button>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
