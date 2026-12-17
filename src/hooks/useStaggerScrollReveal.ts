import { useEffect, useRef, useState } from 'react';

interface StaggerScrollOptions {
  index?: number;
  lowPerf?: boolean;
  active?: boolean;
}

export function useStaggerScrollReveal<T extends HTMLElement = HTMLDivElement>(
  indexOrOptions: number | StaggerScrollOptions = 0,
  lowPerfArg: boolean = false,
  activeArg: boolean = true
) {
  const index =
    typeof indexOrOptions === 'number' ? indexOrOptions : (indexOrOptions.index ?? 0);
  const lowPerf =
    typeof indexOrOptions === 'number' ? lowPerfArg : (indexOrOptions.lowPerf ?? false);
  const active =
    typeof indexOrOptions === 'number' ? activeArg : (indexOrOptions.active ?? true);

  const ref = useRef<T | null>(null);
  const prefersReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const [isVisible, setIsVisible] = useState<boolean>(
    () => prefersReduced || index < 3
  );

  useEffect(() => {
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    if (!active) {
      if (index >= 3) {
        setIsVisible(false);
      }
      return;
    }

    if (index < 3) {
      const delay = Math.min(index, 6) * (lowPerf ? 28 : 55);
      if (delay <= 0) {
        setIsVisible(true);
        return;
      }
      setIsVisible(false);
      const t = window.setTimeout(() => setIsVisible(true), delay);
      return () => window.clearTimeout(t);
    }

    const node = ref.current;
    if (!node) {
      setIsVisible(true);
      return;
    }

    let timerId: number | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const delay = Math.min(index, 6) * (lowPerf ? 28 : 55);
            timerId = window.setTimeout(() => {
              setIsVisible(true);
            }, delay);
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px 36px 0px',
      }
    );

    observer.observe(node);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      observer.disconnect();
    };
  }, [active, index, lowPerf, prefersReduced]);

  return { ref, isVisible, visible: isVisible };
}
