import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Services & Pricing | Scale with Olaiya',
  description: 'Prices for the Never-Closed Front Desk, the Never-Forget Follow-Up System, the Self-Running Front Office, Monthly Care, the Lost Patient Audit and team workshops for private dental practices.',
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
