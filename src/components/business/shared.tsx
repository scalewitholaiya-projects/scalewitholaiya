'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Act } from '@/components/leads/shared';
import type { Sum } from '@/lib/leads/business';
import { money } from '@/lib/leads/deal';
import type { Money } from '@/lib/leads/types';
import { cn } from '@/lib/utils';
import { useBusiness, type Business } from './useBusiness';

const signed = (n: number, cur: Money) => (n < 0 ? `−${money(-n, cur)}` : money(n, cur));
/** Dollars and naira side by side, and never added together. Nothing at all shows as $0. */
export const sums = (s: Sum, none = '$0'): string[] => { const list = [...(s.usd ? [signed(s.usd, 'USD')] : []), ...(s.ngn ? [signed(s.ngn, 'NGN')] : [])]; return list.length ? list : [none]; };
export const sumText = (s: Sum, none?: string) => sums(s, none).join(' and ');

export const Warn = ({ children }: { children: ReactNode }) => <p className="mb-6 rounded-lg border border-amber-500/60 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">{children}</p>;
export const Panel = ({ title, note, action, children, className }: { title?: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn('rounded-3xl border bg-card p-5 sm:p-7', className)}>
    {title && <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{title}</h2>{note && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{note}</p>}</div>{action}</div>}
    {children}
  </section>
);
export const Title = ({ name, children, action }: { name: string; children?: ReactNode; action?: ReactNode }) => <div className="mb-8 flex flex-wrap items-end justify-between gap-6"><div><h1 className="text-3xl font-bold">{name}</h1>{children && <p className="mt-1 max-w-2xl text-muted-foreground">{children}</p>}</div>{action}</div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;

/** Loads the records for one of the business pages, and shows what went wrong if they can't be read. */
export function WithBusiness({ ask, banner, children }: { ask: Act; banner?: string; children: (b: Business, act: Act) => ReactNode }) {
  const { data, problem, load, act } = useBusiness(ask, banner);
  if (problem) return <div className="py-16 text-center"><p className="mb-4 text-muted-foreground">{problem}</p><Button variant="outline" onClick={() => void load()}>Try again</Button></div>;
  if (!data) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-primary" aria-label="Loading" />;
  return <>{banner && <Warn>{banner}</Warn>}{children(data, act)}</>;
}
