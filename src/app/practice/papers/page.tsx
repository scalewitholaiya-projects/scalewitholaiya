import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PracticePapers } from '@/components/leads/PracticeDesk';
import { practice } from '@/lib/leads/config';

export const metadata: Metadata = { title: 'Practice: proposals and agreements', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** The papers page with made-up clients. Not on the live website. */
const PracticePage = () => {
  if (!practice()) notFound();
  return <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6"><PracticePapers /></main>;
};

export default PracticePage;
