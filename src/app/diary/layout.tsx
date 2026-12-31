import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Diary | Scale with Olaiya',
  description: 'How dental practices lose patients before they book, and how to put it right. Lessons, makeovers and builds from Ismail Olaiya.',
};

export default function DiaryLayout({ children }: { children: ReactNode }) {
  return children;
}
