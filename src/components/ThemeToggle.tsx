'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Goes by the visitor's choice, not the menu's colour, which is dark on some pages even in light mode.
  const light = mounted && resolvedTheme === 'light';
  const Icon = light ? Sun : Moon;

  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(light ? 'dark' : 'light')} aria-label={light ? 'Change to dark mode' : 'Change to light mode'}>
      <Icon key={light ? 'sun' : 'moon'} className="theme-icon h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
    </Button>
  );
}
