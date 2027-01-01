import type { ReactNode } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TopNet from '@/components/TopNet';

export const LegalSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-4">
    <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
    {children}
  </section>
);

export const legalList = 'list-disc space-y-2 pl-6';
export const legalLink = 'font-medium text-primary underline underline-offset-4';

const LegalPage = ({ title, intro, updated = '23 December 2026', children }: { title: string; intro: string; updated?: string; children: ReactNode }) => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="relative flex-grow pt-24">
      <TopNet />
      <article className="container relative mx-auto max-w-3xl space-y-10 px-6 py-16 leading-relaxed text-muted-foreground">
        <header className="space-y-4">
          <h1 className="text-4xl font-bold text-foreground md:text-5xl">{title}</h1>
          <p className="text-lg">{intro}</p>
          <p className="text-sm">Last updated: {updated}</p>
        </header>
        {children}
      </article>
    </main>
    <Footer />
  </div>
);

export default LegalPage;
