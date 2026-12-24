import { permanentRedirect } from 'next/navigation';

// The reviews used to be on two pages. They now share one.
export default function TestimonialsPage() {
  permanentRedirect('/diary/reviews');
}
