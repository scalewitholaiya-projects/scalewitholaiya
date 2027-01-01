import type { Metadata } from 'next';
import ServicesPage from '@/components/ServicesPage';

const title = 'Services and Prices | Scale with Olaiya', description = 'What it costs to have everyone who asks answered quickly and followed up, so you keep the customers you already have and get your evenings back.';
const images = [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }];
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/services', images },
  twitter: { card: 'summary_large_image', title, description, images: ['https://www.scalewitholaiya.com/share.png'] },
};

export default function GeneralServicesPage() { return <ServicesPage side="general" />; }
