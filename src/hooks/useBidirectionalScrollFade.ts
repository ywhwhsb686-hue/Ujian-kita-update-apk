import { useEffect } from 'react';

/**
 * Mengatur --scroll-fade (0..1) pada elemen dengan class .scroll-fade-item
 * berdasarkan posisi di viewport saat user menggulir ke bawah (fade-in)
 * maupun ke atas (fade-out halus).
 */
export function useBidirectionalScrollFade(
  deps: unknown[] = [],
  disabled: boolean = false
) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const itemsAll = () =>
      document.querySelectorAll<HTMLElement>('.scroll-fade-item');

    if (disabled || prefersReduced) {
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
        // Animasi halus tanpa pernah membuat konten menghilang (mencegah bug halaman kosong saat scroll bolak-balik)
        const enterProgress = (vh - rect.top + 80) / (vh * 0.28);
        const exitProgress =
          scrollY <= 16 && rect.top >= -40 ? 1 : (rect.bottom + 40) / 160;
        const clamped = Math.min(1, Math.max(0, Math.min(enterProgress, exitProgress)));
        const safeOpacity = 0.88 + clamped * 0.12;
        el.style.setProperty('--scroll-fade', safeOpacity.toFixed(3));
      });
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateItems);
      }
    };

    updateItems();
    const settleId = window.setTimeout(scheduleUpdate, 120);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, disabled]);
}
