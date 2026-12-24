import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ReviewWall from '@/components/ReviewWall';
import AllReviews from '@/components/AllReviews';

export const metadata: Metadata = {
  title: 'Client Reviews | Scale with Olaiya',
  description: 'What business owners say about working with Ismail Olaiya.',
};

const ReviewsPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow pt-20">
      <section className="ambient overflow-hidden py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Client Reviews</h1>
            <p className="mt-4 text-lg text-muted-foreground">Pick a question, or scroll down to read them all.</p>
          </header>
          <ReviewWall />
        </div>
      </section>
      <section className="border-t border-border py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="mb-10 text-center text-3xl font-semibold tracking-tight">Every Review, Word for Word</h2>
          <AllReviews />
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default ReviewsPage;
