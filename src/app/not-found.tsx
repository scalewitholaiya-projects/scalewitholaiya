import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import { BrandMark } from '@/components/brand/BrandMark';
import NetField from '@/components/NetField';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Page not found | Scale with Olaiya' };

const NotFound = () => (
  <div className="flex min-h-screen flex-col">
    <Header />
    <main className="relative grid flex-grow place-items-center overflow-hidden px-6 pb-16 pt-28 text-center">
      <NetField />
      <div className="relative">
        <BrandMark className="mx-auto h-28 w-auto text-foreground" title="" />
        <h1 className="mt-8 text-5xl font-semibold tracking-tight md:text-6xl">We can’t find that page</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted-foreground">The link may be old or typed wrongly. Try one of these instead.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg"><Link href="/start">See what last month cost you</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/shop">See the free tools</Link></Button>
        </div>
      </div>
    </main>
  </div>
);

export default NotFound;
