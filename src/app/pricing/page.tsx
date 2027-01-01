import type { Metadata } from 'next';
import ServicesPage from '@/components/ServicesPage';

const title = 'Services and Prices for Dental Practices | Scale with Olaiya', description = 'What it costs to have every braces, aligner and implant enquiry answered quickly and followed up. For owners of private dental practices in Dubai, the UAE and Saudi Arabia.';
const images = [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }];
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/pricing', images },
  twitter: { card: 'summary_large_image', title, description, images: ['https://www.scalewitholaiya.com/share.png'] },
};

export default function PricingPage() { return <ServicesPage side="dental" />; }
