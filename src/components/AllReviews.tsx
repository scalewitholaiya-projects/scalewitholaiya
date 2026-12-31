'use client';

import { Quote, Stars, useReviews } from './ReviewWall';

const AllReviews = () => (
  <div className="columns-1 gap-6 md:columns-2 lg:columns-3">
    {useReviews().map((review) => (
      <article key={review.id} className="review-tray mb-6 break-inside-avoid"><div className="review-tray-card !block p-6">
        <p className="font-display text-xl font-semibold leading-tight">{review.name}</p>
        {review.title && <p className="text-sm text-muted-foreground">{review.title}</p>}
        {review.rating && <div className="mt-2"><Stars rating={review.rating} /></div>}
        <Quote review={review} className="mt-4 text-soft" />
      </div></article>
    ))}
  </div>
);

export default AllReviews;
