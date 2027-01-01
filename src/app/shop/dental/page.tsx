import type { Metadata } from 'next';
import FreeToolsPage from '@/components/FreeToolsPage';

// Pick up changes made in the admin within about five minutes, without republishing the site.
export const revalidate = 300;

const title = 'Free Tools for Dental Practices | Scale with Olaiya', description = 'Three free tools for private dental practices. See what last month cost you, what patients notice on your website, and what your front desk can write today.';
export const metadata: Metadata = {
  title, description, keywords: ['lost patient check', 'dental practice follow-up', 'free dental website check', 'Ismail Olaiya'],
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/shop/dental', images: [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }] },
};

export default function DentalShopPage() { return <FreeToolsPage side="dental" />; }
