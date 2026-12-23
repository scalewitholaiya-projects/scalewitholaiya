import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Counts up by itself while the element is on screen, so visitors see how something works.
 * It stops for good once they choose, and never starts if they ask for less motion.
 */
export function useAutoStep<T extends HTMLElement>(ms: number) {
  const ref = useRef<T>(null);
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || stopped || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setStep((n) => n + 1), ms);
    return () => clearInterval(timer);
  }, [visible, stopped, ms]);

  const choose = useCallback((next: number | ((n: number) => number)) => { setStopped(true); setStep(next); }, []);
  return { ref, step, choose };
}
