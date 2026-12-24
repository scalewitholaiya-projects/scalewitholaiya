import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Services & Pricing | Scale with Olaiya',
  description: 'Prices for the AI Business Growth Engine, monthly care, growth audits, one-to-one strategy sessions and team workshops for small and medium businesses.',
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
