import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Services & Pricing | Scale with Olaiya',
  description: 'Prices for the AI Business Growth Engine, monthly care, the Lost Patient Audit, one-to-one strategy sessions and team workshops for private dental practices.',
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
