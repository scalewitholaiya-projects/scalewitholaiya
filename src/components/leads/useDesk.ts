'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { Act, Card as LeadData, Loaded } from './shared';

/** Loads the cards and settings, and keeps them fresh after every press. The leads page and the invoices page both use it. */
export function useDesk(ask: Act, banner?: string) {
  const [data, setData] = useState<Loaded | null>(null);
  const [problem, setProblem] = useState('');
  const { toast } = useToast();

  const load = useCallback(async () => {
    try { setData(await ask('load')); setProblem(''); } catch (e) { setProblem(e instanceof Error ? e.message : 'Something went wrong.'); }
  }, [ask]);
  useEffect(() => { void load(); }, [load]);

  const act: Act = useCallback(async (action, body) => {
    try {
      const result = await ask(action, body);
      const lead: LeadData | undefined = result?.lead ?? (result?.history ? result : undefined);
      if (['invSee', 'paperSee', 'penSee', 'penStart', 'penPiece'].includes(action)) return result;
      if (result?.billing) setData((d) => d && { ...d, billing: result.billing });
      else if (result?.numbers) setData((d) => d && { ...d, numbers: result.numbers });
      else if (action === 'settings') {
        setData((d) => d && { ...d, settings: result.settings });
        if (result.failed) toast({ title: `${result.failed} waiting ${result.failed === 1 ? 'reminder' : 'reminders'} could not be stopped. Check Resend.`, variant: 'destructive' });
      } else if (lead && action !== 'join' && action !== 'add') setData((d) => d && { ...d, leads: d.leads.map((l) => (l.id === lead.id ? lead : l)) });
      else await load();
      if (result?.said) toast({ title: result.said });
      if (action === 'missed') toast({ title: result.sent ? 'Marked as missed. The message has gone.' : 'Marked as missed. No message went out, so you can send one yourself.' });
      if (action === 'wrote') toast({ title: 'Saved. The next step is on the card.' });
      return result ?? true;
    } catch (e) {
      toast({ title: e instanceof Error ? e.message : 'Something went wrong.', variant: banner ? 'default' : 'destructive' });
      return undefined;
    }
  }, [ask, banner, load, toast]);

  return { data, problem, load, act };
}
