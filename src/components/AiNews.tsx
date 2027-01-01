'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Lightbulb, Newspaper } from 'lucide-react';
import type { Story } from '@/lib/ai-news';

/** A question to act on, and the free tool or article that helps with it. */
const challenges: Record<Story['theme'], { ask: string; href: string; tool: string }> = {
  work: { ask: 'Which job in your business could AI start, so your people only have to finish it?', href: '/prompts/dental', tool: 'Start with ready-made words' },
  customers: { ask: 'When a new customer messages you today, how long do they wait for a reply?', href: '/lost-patient-check', tool: 'See what slow replies cost you' },
  selling: { ask: 'If someone asked an AI assistant for what you sell, would your offer be clear enough to choose?', href: '/website-check/dental', tool: 'Check what your website says' },
  safety: { ask: 'Who in your business checks what goes into an AI tool, and what comes out?', href: '/blog/what-ai-should-and-should-not-say-to-your-patients', tool: 'Read what AI should never say' },
  tools: { ask: 'What is one task in your practice that this could change next year?', href: '/lost-patient-check', tool: 'Start where patients slip away' },
};

/** Today's story. If there isn't a good one, or the news can't be reached, nothing shows. */
const AiNews = () => {
  const [story, setStory] = useState<Story | null>(null);
  useEffect(() => {
    fetch('/api/ai-news').then((r) => r.json()).then((r) => setStory(r.story ?? null)).catch(() => {});
  }, []);
  if (!story) return null;
  const challenge = challenges[story.theme];

  return (
    <section id="ai-news" className="py-16" aria-labelledby="ai-news-title">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="news-3d mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-xl md:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col p-6 sm:p-9">
            <h2 id="ai-news-title" className="flex items-center gap-2 font-sans text-sm font-semibold text-primary"><Newspaper className="h-5 w-5" aria-hidden="true" />Today’s AI Business Story</h2>
            <h3 className="mt-4 font-display text-2xl font-semibold leading-tight sm:text-3xl">{story.title}</h3>
            {story.summary && <p className="mt-3 text-muted-foreground">{story.summary}</p>}
            <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-6 text-sm">
              <a href={story.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline underline-offset-4">Read the full story on TechCrunch<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
              <span className="text-muted-foreground">{new Date(story.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' })}</span>
            </p>
          </div>
          <div className="flex flex-col bg-primary/10 p-6 text-foreground dark:bg-[#0F1B2D] sm:p-9">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary"><Lightbulb className="h-5 w-5" aria-hidden="true" />Now ask yourself</p>
            <p className="mt-4 text-lg leading-relaxed">{challenge.ask}</p>
            <a href={challenge.href} className="mt-auto inline-flex min-h-11 items-center gap-2 pt-6 font-semibold text-primary hover:underline">{challenge.tool}<ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AiNews;
