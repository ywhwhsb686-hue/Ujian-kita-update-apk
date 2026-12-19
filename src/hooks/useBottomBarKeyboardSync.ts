import { useEffect, useRef, useState } from 'react';

function isEditableTarget(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type?.toLowerCase() ?? 'text';
    return ![
      'button',
      'submit',
      'reset',
      'checkbox',
      'radio',
      'range',
      'file',
      'hidden',
    ].includes(type);
  }
  return false;
}

/**
 * Memastikan bar bawah disembunyikan saat keyboard benar-benar terbuka
 * dan PASTI muncul kembali begitu input link blur, modal ditutup, atau tab berpindah.
 */
export function useBottomBarKeyboardSync(
  disabled: boolean = false,
  resetKey?: string | number | boolean
) {
  const [hideForKeyboard, setHideForKeyboard] = useState(false);
  const maxHeightRef = useRef<number>(
    typeof window !== 'undefined'
      ? window.visualViewport?.height ?? window.innerHeight
      : 844
  );
  const lastWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 390
  );
  const wasShrunkRef = useRef<boolean>(false);

  // Recalibrate & pastikan bar bawah kembali saat berpindah tab / menutup modal / selesai ujian
  useEffect(() => {
    if (disabled) {
      setHideForKeyboard(false);
      wasShrunkRef.current = false;
      return;
    }

    const activeEditable = isEditableTarget(document.activeElement);
    if (!activeEditable) {
      wasShrunkRef.current = false;
      const vv = window.visualViewport;
      const h = vv?.height ?? window.innerHeight;
      if (h > 300) {
        maxHeightRef.current = Math.max(h, window.innerHeight);
      }
      setHideForKeyboard(false);
    }
  }, [disabled, resetKey]);

  useEffect(() => {
    if (disabled) {
      setHideForKeyboard(false);
      wasShrunkRef.current = false;
      return;
    }

    const timers: number[] = [];

    const clearAllTimers = () => {
      while (timers.length > 0) {
        const id = timers.pop();
        if (id !== undefined) window.clearTimeout(id);
      }
    };

    const scheduleCheck = (delayMs: number, forceRecalibrate = false) => {
      const id = window.setTimeout(() => {
        const isMobile = window.innerWidth < 768;
        if (!isMobile) {
          wasShrunkRef.current = false;
          setHideForKeyboard(false);
          return;
        }

        const activeEditable = isEditableTarget(document.activeElement);
        const vv = window.visualViewport;
        const currentHeight = vv?.height ?? window.innerHeight;
        const vvShrink = vv ? window.innerHeight - vv.height > 150 : false;

        if (!activeEditable && !vvShrink) {
          wasShrunkRef.current = false;
          if (forceRecalibrate && currentHeight > 300) {
            maxHeightRef.current = currentHeight;
          }
          setHideForKeyboard(false);
        }
      }, delayMs);
      timers.push(id);
    };

    const evaluateKeyboardState = (eventType?: string) => {
      clearAllTimers();

      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        wasShrunkRef.current = false;
        setHideForKeyboard(false);
        return;
      }

      const vv = window.visualViewport;
      const currentHeight = vv?.height ?? window.innerHeight;

      if (Math.abs(window.innerWidth - lastWidthRef.current) > 40) {
        lastWidthRef.current = window.innerWidth;
        maxHeightRef.current = currentHeight;
        wasShrunkRef.current = false;
      } else if (currentHeight > maxHeightRef.current) {
        maxHeightRef.current = currentHeight;
      }

      const isTextInputFocused = isEditableTarget(document.activeElement);
      const vvShrink = vv ? window.innerHeight - vv.height > 140 : false;
      const baselineShrink = maxHeightRef.current - currentHeight > 140;
      const heightShrink = vvShrink || baselineShrink;

      // Jika keyboard baru saja ditutup via tombol Back meski input sempat fokus
      if (wasShrunkRef.current && !vvShrink && !baselineShrink && eventType === 'resize') {
        wasShrunkRef.current = false;
        scheduleCheck(100, true);
        scheduleCheck(300, true);
        return;
      }

      if (heightShrink) {
        wasShrunkRef.current = true;
      }

      if (isTextInputFocused || vvShrink) {
        setHideForKeyboard(true);
      } else if (!baselineShrink) {
        scheduleCheck(100, true);
      } else {
        // Tidak ada input fokus tetapi baseline sedikit berbeda (mis. bilah alamat browser berubah):
        // jadwalkan pemeriksaan bertahap agar bar bawah tidak pernah nyangkut tersembunyi
        scheduleCheck(140, false);
        scheduleCheck(360, true);
        scheduleCheck(600, true);
      }
    };

    const forceRestoreOnBlur = () => {
      clearAllTimers();
      // Cek bertahap untuk menangani animasi keyboard Android yang lebih lambat
      scheduleCheck(120, false);
      scheduleCheck(320, false);
      scheduleCheck(580, true);
    };

    const onOutsidePointerUp = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!isEditableTarget(target)) {
        scheduleCheck(160, false);
        scheduleCheck(420, true);
      }
    };

    const onFocusIn = () => evaluateKeyboardState('focusin');
    const onResize = () => evaluateKeyboardState('resize');
    const onPageShowOrVisible = () => {
      if (!document.hidden) {
        scheduleCheck(120, true);
        scheduleCheck(360, true);
      }
    };

    evaluateKeyboardState();

    window.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('focusout', forceRestoreOnBlur, true);
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('scroll', onResize, { passive: true });
    document.addEventListener('pointerup', onOutsidePointerUp, { passive: true });
    document.addEventListener('visibilitychange', onPageShowOrVisible);
    window.addEventListener('pageshow', onPageShowOrVisible);

    return () => {
      clearAllTimers();
      window.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('focusout', forceRestoreOnBlur, true);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('scroll', onResize);
      document.removeEventListener('pointerup', onOutsidePointerUp);
      document.removeEventListener('visibilitychange', onPageShowOrVisible);
      window.removeEventListener('pageshow', onPageShowOrVisible);
    };
  }, [disabled]);

  return { hideForKeyboard };
}
