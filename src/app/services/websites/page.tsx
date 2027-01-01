import type { Metadata } from 'next';
import WebsitesPage from '@/components/WebsitesPage';

const title = 'Websites | Scale with Olaiya', description = 'Customers look you up before they call. A website that shows them why they can trust you, and makes it easy to ask. Three prices, in US dollars.';
const images = [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }];
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/services/websites', images },
  twitter: { card: 'summary_large_image', title, description, images: ['https://www.scalewitholaiya.com/share.png'] },
};

export default function GeneralWebsitesPage() { return <WebsitesPage side="general" />; }
