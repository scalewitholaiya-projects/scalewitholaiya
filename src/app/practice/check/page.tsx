import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PracticeBusiness } from '@/components/business/practice';
import { practice } from '@/lib/leads/config';

export const metadata: Metadata = { title: 'Practice: Second Check', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** The page called “Second Check”, with made-up records. Not on the live website. */
const PracticePage = () => {
  if (!practice()) notFound();
  return <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6"><PracticeBusiness page="check" /></main>;
};

export default PracticePage;
