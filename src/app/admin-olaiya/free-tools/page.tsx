'use client';

import { useCallback, useEffect, useState } from 'react';
import { collection, doc, getDocs, orderBy, query, writeBatch, type Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { SideBar } from '@/components/side/SideBar';
import { useSide } from '@/components/side/useSide';
import { useAsk } from '@/components/leads/useAsk';
import { SIDE_NAMES, type Pathway } from '@/content/pathways';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { freeTools } from '@/content/free-tools';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';

type Lead = { id: string; name: string; email: string; tool: string; tips: boolean; createdAt?: Timestamp };

const toolName = (id: string) => freeTools.find((t) => t.id === id)?.title ?? id;
const when = (lead: Lead) => (lead.createdAt ? format(lead.createdAt.toDate(), 'd MMM yyyy, h:mm a') : '');
/** Quoted, and kept from running as a formula when opened in Excel or Sheets. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

/** Some tools belong to one side by themselves. For the others, the person's lead card says it. */
const TOOL_SIDE: Record<string, Pathway> = { 'lost-patient-check': 'dental', 'lost-customer-check': 'general' };

const FreeToolLeadsPage = () => {
  const { ask } = useAsk(), [side] = useSide(), [cards, setCards] = useState<Record<string, Pathway | undefined>>({});
  useEffect(() => { ask('load').then((d) => setCards(Object.fromEntries(d.leads.map((l: { email?: string; pathway?: Pathway }) => [l.email?.toLowerCase() ?? '', l.pathway])))).catch(() => undefined); }, [ask]);
  const [all, setLeads] = useState<Lead[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [selected, setSelected] = useState<string[]>([]);
  const [tab, setTab] = useState('all');
  const { toast } = useToast();

  const load = useCallback(async () => {
    try {
      const snapshot = await getDocs(query(collection(db, 'toolLeads'), orderBy('createdAt', 'desc')));
      setLeads(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as Lead));
      setState('ready');
    } catch (error) {
      console.error('Could not load free tool contacts:', error);
      setState('failed');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const sideOf = (l: Lead) => cards[l.email.toLowerCase()] ?? TOOL_SIDE[l.tool], leads = all.filter((l) => sideOf(l) === side), loose = all.filter((l) => !sideOf(l));
  const shown = tab === 'all' ? leads : leads.filter((l) => l.tool === tab);
  const chosen = selected.length ? shown.filter((l) => selected.includes(l.id)) : shown;
  const tabs = [{ id: 'all', title: 'All tools', count: leads.length }, ...freeTools.filter((t) => !TOOL_SIDE[t.id] || TOOL_SIDE[t.id] === side || leads.some((l) => l.tool === t.id)).map((t) => ({ id: t.id, title: t.title, count: leads.filter((l) => l.tool === t.id).length }))];
  const people = new Set(leads.map((l) => l.email.toLowerCase())).size;

  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Free tool', 'Wants tips', 'Date'], ...chosen.map((l) => [l.name, l.email, toolName(l.tool), l.tips ? 'Yes' : 'No', when(l)])];
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: `${side === 'dental' ? 'dental' : 'other-business'}-${tab === 'all' ? 'free-tools' : tab}-contacts.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const remove = async () => {
    try {
      const batch = writeBatch(db);
      selected.forEach((id) => batch.delete(doc(db, 'toolLeads', id)));
      await batch.commit();
      toast({ title: `${selected.length} deleted.` });
      setSelected([]);
      await load();
    } catch {
      toast({ title: 'Could not delete. Please try again.', variant: 'destructive' });
    }
  };

  return (
    <div>
      <SideBar loose={new Set(loose.map((l) => l.email.toLowerCase())).size} onChange={() => { setSelected([]); setTab('all'); }} />
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Free Tools</h1>
          <p className="mt-1 text-muted-foreground">{state === 'ready' ? `${people} ${people === 1 ? 'person has' : 'people have'} used your free tools, from ${SIDE_NAMES[side].toLowerCase()}. Each line is one tool they opened. To see which tool brings calls and sales, open Links and Views.` : 'People who used your free tools.'}</p>
        </div>
        <div className="flex gap-2">
          {selected.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild><Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4" />Delete ({selected.length})</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This permanently deletes {selected.length} from this list.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={remove}>Delete</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button size="sm" onClick={exportCsv} disabled={!shown.length}><Download className="mr-2 h-4 w-4" />Export {selected.length ? `(${selected.length})` : 'all'}</Button>
        </div>
      </div>
      <div role="group" aria-label="Choose a free tool" className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Button key={t.id} size="sm" variant={tab === t.id ? 'default' : 'outline'} aria-pressed={tab === t.id} onClick={() => { setTab(t.id); setSelected([]); }}>{t.title} ({t.count})</Button>
        ))}
      </div>
      <Card>
        <CardContent className="pt-6">
          {state === 'loading' ? <Loader2 className="mx-auto my-16 h-8 w-8 animate-spin text-primary" />
            : state === 'failed' ? <p className="py-16 text-center text-muted-foreground">This list could not open. The Firebase rules may still need the “toolLeads” update.</p>
            : !shown.length ? <p className="py-16 text-center text-muted-foreground">Nobody yet. New names and emails will appear here.</p>
            : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="w-10"><Checkbox aria-label="Select all" checked={selected.length === shown.length} onCheckedChange={() => setSelected(selected.length === shown.length ? [] : shown.map((l) => l.id))} /></TableHead>
                  <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Free tool</TableHead><TableHead>Wants tips</TableHead><TableHead className="text-right">Date</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {shown.map((lead) => (
                    <TableRow key={lead.id}>
                      <TableCell><Checkbox aria-label={`Select ${lead.name}`} checked={selected.includes(lead.id)} onCheckedChange={() => setSelected((now) => (now.includes(lead.id) ? now.filter((id) => id !== lead.id) : [...now, lead.id]))} /></TableCell>
                      <TableCell className="font-medium">{lead.name}</TableCell><TableCell>{lead.email}</TableCell><TableCell>{toolName(lead.tool)}</TableCell><TableCell>{lead.tips ? 'Yes' : 'No'}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{when(lead)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FreeToolLeadsPage;
