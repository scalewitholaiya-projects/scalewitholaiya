'use client';

import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useAsk } from '@/components/leads/useAsk';
import { ResultsDesk, type Wall } from '@/components/results/ResultsDesk';
import { db } from '@/lib/firebase';

/** The same list the Testimonials page writes to. It holds only what every visitor may read. */
const wall: Wall = {
  put: async (r) => { await setDoc(doc(db, 'testimonials', r.id), { ...r, createdAt: serverTimestamp() }); },
  hide: async (id) => { await deleteDoc(doc(db, 'testimonials', id)); },
};
const Results = () => {
  const { ask, connected } = useAsk(), tab = useSearchParams().get('tab') ?? undefined;
  return connected ? <ResultsDesk ask={ask} wall={wall} first={{ tab }} /> : <p className="py-16 text-center text-muted-foreground">Your lead list isn’t connected here, so there are no clients to show.</p>;
};
const ResultsPage = () => <Suspense><Results /></Suspense>;

export default ResultsPage;
