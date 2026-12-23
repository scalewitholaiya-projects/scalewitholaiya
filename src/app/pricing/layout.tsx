import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Services & Pricing | Scale with Olaiya',
  description: 'AI growth audits, done-for-you AI systems and managed services for service businesses, plus one-to-one strategy sessions and team workshops.',
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
