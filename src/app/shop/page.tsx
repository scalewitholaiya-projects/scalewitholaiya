import type { Metadata } from 'next';
import FreeToolsPage from '@/components/FreeToolsPage';

// Pick up changes made in the admin within about five minutes, without republishing the site.
export const revalidate = 300;

const title = 'Free Resources | Scale with Olaiya', description = 'Three free tools for owners who do everything themselves. See what last month cost you, what your website says, and what to write today.';
export const metadata: Metadata = {
  title, description, keywords: ['lost customer check', 'free website check', 'free business tools', 'AI business resources', 'Ismail Olaiya'],
  openGraph: { title, description, type: 'website', url: 'https://www.scalewitholaiya.com/shop', images: [{ url: 'https://www.scalewitholaiya.com/share.png', width: 1200, height: 630, alt: 'Scale with Olaiya. Practical AI. Principled growth.' }] },
};

export default function ShopPage() { return <FreeToolsPage side="general" />; }
