import { useEffect, useRef, useState } from 'react';

export function useOneByOneReveal<T extends HTMLElement = HTMLDivElement>(
  index: number,
  active: boolean = true,
  lowPerf: boolean = false
) {
  const ref = useRef<T | null>(null);
  const prefersReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const [isShown, setIsShown] = useState<boolean>(
    () => prefersReduced || (active && index < 2)
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const stepMs = lowPerf ? 42 : 65;
    const delayMs = Math.min(index, 8) * stepMs;
    el.style.setProperty('--stagger-delay', `${delayMs}ms`);

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setIsShown(true);
      return;
    }

    if (!active) {
      setIsShown(false);
      return;
    }

    if (index < 2) {
      const raf = window.requestAnimationFrame(() => {
        setIsShown(true);
      });
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsShown(true);
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px 40px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [active, index, lowPerf, prefersReduced]);

  return { ref, isShown };
}
