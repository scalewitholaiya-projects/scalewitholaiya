import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Services & Pricing | Scale with Olaiya',
  description: 'AI strategy sessions and team workshops for business owners, online or in person, with a two-week follow-up. See what is included and compare prices.',
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
