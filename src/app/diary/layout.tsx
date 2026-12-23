import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Diary | Scale with Olaiya',
  description: 'Stories, lessons and conversations from Ismail Olaiya’s work helping businesses grow with practical AI.',
};

export default function DiaryLayout({ children }: { children: ReactNode }) {
  return children;
}
