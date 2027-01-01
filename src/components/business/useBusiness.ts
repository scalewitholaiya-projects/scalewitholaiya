'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Act, Card } from '@/components/leads/shared';
import { useToast } from '@/hooks/use-toast';
import { recordsOf, type Docs, type Records } from '@/lib/leads/business';
import type { Lead } from '@/lib/leads/types';

export interface Business { leads: Lead[]; docs: Docs; records: Records; rate?: { value: number; date: string } }

/** Loads the lead cards with the hours, costs, views and links, and keeps them fresh after every press. */
export function useBusiness(ask: Act, banner?: string) {
  const [data, setData] = useState<Omit<Business, 'records'> | null>(null), [problem, setProblem] = useState(''), { toast } = useToast();
  const load = useCallback(async () => {
    try { const got = await ask('numbers'); setData({ ...got, leads: got.leads as Card[] as Lead[] }); setProblem(''); } catch (e) { setProblem(e instanceof Error ? e.message : 'Something went wrong.'); }
  }, [ask]);
  useEffect(() => { void load(); }, [load]);
  const act: Act = useCallback(async (action, body) => {
    try {
      const got = await ask(action, body);
      const lead: Lead | undefined = got?.lead ?? (got?.history ? got : undefined);
      if (lead) setData((d) => d && { ...d, leads: d.leads.map((l) => (l.id === lead.id ? lead : l)) });
      if (got?.docs) setData((d) => d && { ...d, docs: { ...d.docs, ...got.docs } });
      return got ?? true;
    } catch (e) { toast({ title: e instanceof Error ? e.message : 'Something went wrong.', variant: banner ? 'default' : 'destructive' }); return undefined; }
  }, [ask, banner, toast]);
  return { data: data && { ...data, records: recordsOf(data.docs) }, problem, load, act };
}
