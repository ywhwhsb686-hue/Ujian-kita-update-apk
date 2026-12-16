import { useEffect, useRef, useState } from 'react';

export function useSmoothScrollReveal<T extends HTMLElement>(
  staggerIndex: number = 0,
  lowPerf: boolean = false,
  active: boolean = true
) {
  const ref = useRef<T | null>(null);
  const prefersReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const [visible, setVisible] = useState(() => prefersReduced);

  useEffect(() => {
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    if (!active) {
      setVisible(false);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const delay = lowPerf
      ? Math.min(staggerIndex, 4) * 28
      : Math.min(staggerIndex, 5) * 52;

    let timeoutId: number | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (delay <= 0) {
              setVisible(true);
            } else {
              timeoutId = window.setTimeout(() => {
                setVisible(true);
              }, delay);
            }
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: '0px 0px -8px 0px',
      }
    );

    observer.observe(el);

    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [active, lowPerf, prefersReduced, staggerIndex]);

  return { ref, visible };
}
