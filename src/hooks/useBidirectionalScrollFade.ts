import { useEffect } from 'react';

/**
 * Mengatur --scroll-fade (0..1) pada elemen dengan class .scroll-fade-item
 * berdasarkan posisi di viewport saat user menggulir ke bawah (fade-in)
 * maupun ke atas (fade-out halus).
 */
export function useBidirectionalScrollFade(deps: unknown[] = []) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const itemsAll = () =>
      document.querySelectorAll<HTMLElement>('.scroll-fade-item');

    if (prefersReduced) {
      itemsAll().forEach((el) => {
        el.style.setProperty('--scroll-fade', '1');
      });
      return;
    }

    let rafId: number | null = null;

    const updateItems = () => {
      rafId = null;
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const items = itemsAll();

      items.forEach((el) => {
        // Jangan hitung elemen dalam tab/submenu yang sedang tersembunyi
        if (
          el.closest('.tab-view:not(.is-active)') ||
          el.closest('.subpage-drawer:not(.is-open)') ||
          el.closest('.main-underlay-shifted')
        ) {
          return;
        }

        const rect = el.getBoundingClientRect();
        // Semakin masuk dari bawah layar, semakin fade-in (0 -> 1);
        // saat digulir ke atas hingga melewati batas atas, mulai fade-out (1 -> 0).
        const enterProgress = (vh - rect.top + 40) / (vh * 0.32);
        const exitProgress =
          scrollY <= 12 && rect.top >= 0 ? 1 : (rect.bottom - 60) / 140;
        const raw = Math.min(1, Math.max(0, Math.min(enterProgress, exitProgress)));
        el.style.setProperty('--scroll-fade', raw.toFixed(3));
      });
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateItems);
      }
    };

    updateItems();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    const rootEl = document.getElementById('root');
    const observer =
      rootEl && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(scheduleUpdate)
        : null;
    observer?.observe(rootEl!, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
