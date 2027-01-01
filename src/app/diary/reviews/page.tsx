import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AllReviews from '@/components/AllReviews';
import CheckBand from '@/components/CheckBand';
import NetField from '@/components/NetField';
import ReviewCards from '@/components/ReviewCards';
import { diaryMeta } from '../meta';

export const metadata: Metadata = diaryMeta({ title: 'Client Reviews | Scale with Olaiya', description: 'What business owners say about working with Ismail Olaiya.', path: '/diary/reviews' });

const ReviewsPage = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="flex-grow pt-20">
      <section className="ambient relative overflow-hidden py-16 sm:py-20">
        <NetField />
        <div className="container relative mx-auto px-6">
          <header className="mx-auto mb-12 max-w-3xl text-center">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Client Reviews</h1>
            <p className="mt-4 text-lg text-muted-foreground">Look through them one by one, or scroll down to read them all.</p>
          </header>
          <ReviewCards />
        </div>
      </section>
      <section className="border-t border-border py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="mb-10 text-center text-3xl font-semibold tracking-tight">Every Review, Word for Word</h2>
          <AllReviews />
          <CheckBand className="mx-auto mt-16 max-w-5xl" label="Your turn" text="They asked your price, then went quiet. Seven quick questions show you what that cost last month, and which mistake to fix first." />
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default ReviewsPage;
