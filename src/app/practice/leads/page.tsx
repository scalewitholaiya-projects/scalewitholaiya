import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PracticeDesk } from '@/components/leads/PracticeDesk';
import { practice } from '@/lib/leads/config';

export const metadata: Metadata = { title: 'Practice: your lead desk', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** The lead desk with made-up people, for looking at before anything is connected. Not on the live website. */
const PracticePage = () => {
  if (!practice()) notFound();
  return <main className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6"><PracticeDesk why="Look around, open a card, and read the emails." /></main>;
};

export default PracticePage;
