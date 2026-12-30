'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Edit, Eye, EyeOff, Loader2, Plus, Trash2 } from 'lucide-react';
import { db } from '@/lib/firebase';
import { loadReviews } from '@/lib/reviews';
import { siteReviews, topics, type Review } from '@/content/reviews';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useAsk } from '@/components/leads/useAsk';
import { proofState } from '@/lib/leads/results-plan';
import { dateText } from '@/lib/leads/deal';
import type { Lead, Proof } from '@/lib/leads/types';
import TestimonialEditor from '../TestimonialEditor';

// Reviews that came with the website can be hidden or changed. Only ones added here can be deleted.
const cameWithSite = (id: string) => siteReviews.some((r) => r.id === id);

const AdminTestimonialsPage = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Review | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  // The written yes behind each review is on the client's own card, never on the public list.
  const { ask } = useAsk(), [proofs, setProofs] = useState<Map<string, Proof> | null>(null);
  useEffect(() => { ask('load').then((d: { leads: Lead[] }) => setProofs(new Map(d.leads.flatMap((l) => l.proofs ?? []).filter((p) => p.shown).map((p) => [p.shown!, p])))).catch(() => {}); }, [ask]);
  const record = (id: string) => { const p = proofs?.get(id); return !proofs ? null : !p ? 'No written yes on record' : proofState(p) === 'down' ? `They asked you to take it down on ${dateText(p.down!.on)}` : p.yes ? `Written yes, ${dateText(p.yes.on)}` : null; };

  const refresh = useCallback(async () => {
    try { setReviews(await loadReviews()); }
    catch { toast({ title: 'Couldn’t load the reviews', description: 'Please refresh the page.', variant: 'destructive' }); }
    setLoading(false);
  }, [toast]);
  useEffect(() => { void refresh(); }, [refresh]);

  const run = async (work: () => Promise<void>, done: string) => {
    try { await work(); toast({ title: done }); await refresh(); }
    catch { toast({ title: 'That didn’t work', description: 'Please try again.', variant: 'destructive' }); }
  };
  const toggle = (r: Review) => run(() => setDoc(doc(db, 'testimonials', r.id), { ...r, hidden: !r.hidden }), r.hidden ? 'It’s on your website again' : 'Hidden from your website');
  const open = (r: Review | null) => { setEditing(r); setIsOpen(true); };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Testimonials</h1>
          <p className="mt-1 text-muted-foreground">These show on the review wall, on your homepage and Reviews page. A client’s written yes is kept under <Link className="underline underline-offset-2" href="/admin-olaiya/results?tab=reviews">After the Work</Link>, and a review can go on the wall from there.</p>
        </div>
        <Button onClick={() => open(null)}><Plus className="mr-2 h-4 w-4" />Add a review</Button>
      </div>

      {loading ? <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <Card key={r.id} className={r.hidden ? 'opacity-60' : ''}>
              <CardHeader><CardTitle>{r.name}</CardTitle><CardDescription>{r.hidden ? 'Hidden from your website' : r.title}</CardDescription></CardHeader>
              <CardContent>
                <p className="line-clamp-4 text-sm text-muted-foreground">“{r.quote}”</p>
                <p className="mt-4 text-sm">{topics.filter((t) => r.topics.includes(t.id)).map((t) => t.short).join(', ') || 'No question chosen'}{r.rating ? ` · ${r.rating} stars` : ''}</p>
                {record(r.id) && <p className={`mt-2 text-sm ${proofs?.get(r.id)?.down ? 'font-semibold text-red-700 dark:text-red-400' : 'text-muted-foreground'}`}>{record(r.id)}</p>}
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" size="icon" aria-label={r.hidden ? `Show ${r.name}` : `Hide ${r.name}`} onClick={() => toggle(r)}>{r.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Button>
                <Button variant="outline" size="icon" aria-label={`Edit ${r.name}`} onClick={() => open(r)}><Edit className="h-4 w-4" /></Button>
                {!cameWithSite(r.id) && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="destructive" size="icon" aria-label={`Delete ${r.name}`}><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader><AlertDialogTitle>Delete this review?</AlertDialogTitle><AlertDialogDescription>The review from {r.name} will be gone for good. You can hide it instead.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>Keep it</AlertDialogCancel><AlertDialogAction onClick={() => run(() => deleteDoc(doc(db, 'testimonials', r.id)), 'Review deleted')}>Delete</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? 'Edit review' : 'Add a review'}</DialogTitle><DialogDescription>Use the person’s real words, and only with their permission.</DialogDescription></DialogHeader>
          <TestimonialEditor key={editing?.id ?? 'new'} testimonial={editing} onSave={() => { setIsOpen(false); void refresh(); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminTestimonialsPage;
