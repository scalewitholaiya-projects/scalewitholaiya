import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { siteReviews, type Review } from '@/content/reviews';

/** The website's own reviews, with anything added or changed in the admin on top. */
export async function loadReviews(): Promise<Review[]> {
  const saved = (await getDocs(collection(db, 'testimonials'))).docs.map((d) => {
    const x = d.data();
    return {
      id: d.id, name: x.name ?? '', title: x.title ?? '', quote: x.quote ?? '', highlight: x.highlight ?? '',
      topics: Array.isArray(x.topics) ? x.topics : [], rating: x.rating || null, order: x.order ?? 0, hidden: x.hidden === true,
    } as Review;
  });
  return [...saved, ...siteReviews.filter((r) => !saved.some((s) => s.id === r.id))].sort((a, b) => a.order - b.order);
}
