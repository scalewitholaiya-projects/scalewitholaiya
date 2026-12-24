'use client';

import { useState } from 'react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { topics, type Review } from '@/content/reviews';

const blank = { name: '', title: '', quote: '', highlight: '', topics: [], rating: null, order: 0, hidden: false } satisfies Omit<Review, 'id'>;

const TestimonialEditor = ({ testimonial, onSave }: { testimonial?: Review | null; onSave: () => void }) => {
  const { toast } = useToast();
  const [form, setForm] = useState<Omit<Review, 'id'>>(testimonial ?? blank);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (change: Partial<Review>) => setForm((f) => ({ ...f, ...change }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = form.name.trim(), quote = form.quote.trim(), highlight = form.highlight.trim();
    if (!name || !quote) return setError('Please add a name and their words.');
    if (highlight && !quote.includes(highlight)) return setError('The gold words must be copied exactly from the review.');
    setError(''); setSaving(true);
    try {
      const list = collection(db, 'testimonials');
      const target = testimonial ? doc(list, testimonial.id) : doc(list);
      await setDoc(target, { id: target.id, name, title: form.title.trim(), quote, highlight, topics: form.topics, rating: form.rating, order: form.order, hidden: form.hidden === true, createdAt: serverTimestamp() });
      toast({ title: 'Saved', description: `The review from ${name} is on your website.` });
      onSave();
    } catch (e) {
      console.error(e);
      setError('That didn’t save. Please try again.');
      setSaving(false);
    }
  };

  const label = 'mb-1.5 block text-sm font-medium', hint = 'mt-1 text-sm text-muted-foreground';
  return (
    <form onSubmit={submit} className="max-h-[70vh] space-y-5 overflow-y-auto p-1">
      <div><label className={label} htmlFor="r-name">Name</label><Input id="r-name" value={form.name} onChange={(e) => set({ name: e.target.value })} /></div>
      <div><label className={label} htmlFor="r-title">Role or business (you can leave this empty)</label><Input id="r-title" value={form.title} onChange={(e) => set({ title: e.target.value })} /></div>
      <div><label className={label} htmlFor="r-quote">Their exact words</label><Textarea id="r-quote" rows={6} value={form.quote} onChange={(e) => set({ quote: e.target.value })} /></div>
      <div><label className={label} htmlFor="r-highlight">Words to mark in gold (you can leave this empty)</label><Input id="r-highlight" value={form.highlight} onChange={(e) => set({ highlight: e.target.value })} /><p className={hint}>Copy a few words from the review above.</p></div>
      <fieldset>
        <legend className={label}>Which questions does it answer?</legend>
        <div className="space-y-2">{topics.map((t) => <label key={t.id} className="flex items-center gap-2 text-sm"><Checkbox checked={form.topics.includes(t.id)} onCheckedChange={(on) => set({ topics: on ? [...form.topics, t.id] : form.topics.filter((x) => x !== t.id) })} />{t.question}</label>)}</div>
      </fieldset>
      <div>
        <label className={label} htmlFor="r-rating">Stars they gave</label>
        <select id="r-rating" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.rating ?? ''} onChange={(e) => set({ rating: e.target.value ? Number(e.target.value) : null })}>
          <option value="">They didn’t give stars</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
      <div><label className={label} htmlFor="r-order">Place in the list</label><Input id="r-order" type="number" value={form.order} onChange={(e) => set({ order: Number(e.target.value) || 0 })} /><p className={hint}>Lower numbers show first. New reviews start at 0, so they go to the front.</p></div>
      {error && <p role="alert" className="text-sm font-medium text-red-500">{error}</p>}
      <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save review'}</Button>
    </form>
  );
};

export default TestimonialEditor;
