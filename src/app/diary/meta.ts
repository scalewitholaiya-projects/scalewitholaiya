import type { Metadata } from 'next';

const URL = 'https://www.scalewitholaiya.com';

/** The search result and the link preview for a page of the Diary. */
export const diaryMeta = ({ title, description, path }: { title: string; description: string; path: string }): Metadata => {
  const images = [{ url: `${URL}/share.png`, width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }];
  return { title, description, openGraph: { title, description, type: 'website', url: `${URL}${path}`, images }, twitter: { card: 'summary_large_image', title, description, images } };
};
