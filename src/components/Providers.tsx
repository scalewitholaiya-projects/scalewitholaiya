'use client';

import { useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ThemeProvider } from '@/components/ThemeProvider';
import { CartProvider } from '@/components/CartProvider';
import NextTopLoader from 'nextjs-toploader';
import Cursor from '@/components/Cursor';
import PointerGlow from '@/components/PointerGlow';
import { Toaster } from '@/components/ui/toaster';
import { lookOf } from '@/content/general-pages';

const useEarly = typeof window === 'undefined' ? () => {} : useLayoutEffect;

/** The dental pages open in white. Every other page has the normal Scale with Olaiya look: navy and gold, with ivory behind the switch. Each look remembers its own choice. */
export function Providers({ children }: { children: React.ReactNode }) {
  const look = lookOf(usePathname()), general = look === 'general';
  useEarly(() => { document.documentElement.dataset.look = look; }, [look]);
  return (
    <>
      {/* Before the first paint, so a page never opens in the other look. */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.dataset.look='${look}'` }} />
      <ThemeProvider
        key={look}
        attribute="class"
        defaultTheme={general ? 'dark' : 'light'}
        storageKey={general ? 'theme-general' : 'theme'}
        enableSystem={false}
        disableTransitionOnChange
      >
        <CartProvider>
          <NextTopLoader color="hsl(var(--primary))" showSpinner={false} />
          <Cursor look={look} />
          <PointerGlow />
          {children}
          <Toaster />
        </CartProvider>
      </ThemeProvider>
    </>
  );
}
