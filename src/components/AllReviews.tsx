'use client';

import { Quote, Stars, useReviews } from './ReviewWall';

const AllReviews = () => (
  <div className="columns-1 gap-6 md:columns-2 lg:columns-3">
    {useReviews().map((review) => (
      <article key={review.id} className="glow glass-card mb-6 break-inside-avoid rounded-2xl p-6">
        <p className="font-semibold">{review.name}</p>
        {review.title && <p className="text-sm text-muted-foreground">{review.title}</p>}
        {review.rating && <div className="mt-2"><Stars rating={review.rating} /></div>}
        <Quote review={review} className="mt-4 text-muted-foreground" />
      </article>
    ))}
  </div>
);

export default AllReviews;
