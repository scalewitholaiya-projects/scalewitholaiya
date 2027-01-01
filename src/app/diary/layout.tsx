import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Diary | Scale with Olaiya',
  description: 'Getting business owners their evenings back with AI, one job at a time. Street interviews, lessons, builds and makeovers from Ismail Olaiya.',
};

export default function DiaryLayout({ children }: { children: ReactNode }) {
  return children;
}
