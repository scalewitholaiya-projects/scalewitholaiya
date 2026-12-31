import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The audit's money-back guarantee, on the Services page and the home page. The words come from pricing.ts. */
export const GuaranteeBox = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('flex gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4', className)}>
    <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
    <p><strong className="font-semibold text-foreground">Our guarantee:</strong> {children}</p>
  </div>
);
