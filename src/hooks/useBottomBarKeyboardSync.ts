import { useEffect, useRef, useState } from 'react';

function isEditableTarget(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type?.toLowerCase() ?? 'text';
    return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'file', 'hidden'].includes(type);
  }
  return false;
}

/**
 * Memastikan bar bawah disembunyikan saat keyboard benar-benar terbuka
 * dan PASTI muncul kembali begitu input blur atau tinggi viewport pulih.
 */
export function useBottomBarKeyboardSync(disabled: boolean = false) {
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

  useEffect(() => {
    if (disabled) {
      setHideForKeyboard(false);
      wasShrunkRef.current = false;
      return;
    }

    let restoreTimer: number | undefined;

    const clearRestoreTimer = () => {
      if (restoreTimer !== undefined) {
        window.clearTimeout(restoreTimer);
        restoreTimer = undefined;
      }
    };

    const evaluateKeyboardState = (eventType?: string) => {
      clearRestoreTimer();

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

      const active = document.activeElement;
      const isTextInputFocused = isEditableTarget(active);

      const vvShrink = vv ? window.innerHeight - vv.height > 120 : false;
      const baselineShrink = maxHeightRef.current - currentHeight > 120;
      const heightShrink = vvShrink || baselineShrink;

      // Jika sebelumnya keyboard mengecilkan layar lalu tinggi viewport kembali pulih
      // (misal tombol Back Android menutup keyboard meski input masih fokus)
      if (wasShrunkRef.current && !heightShrink && eventType === 'resize') {
        wasShrunkRef.current = false;
        restoreTimer = window.setTimeout(() => {
          setHideForKeyboard(false);
        }, 120);
        return;
      }

      if (heightShrink) {
        wasShrunkRef.current = true;
      }

      if (isTextInputFocused || heightShrink) {
        setHideForKeyboard(true);
      } else {
        // Beri jeda singkat agar transisi keyboard turun selesai lalu langsung tampilkan lagi
        restoreTimer = window.setTimeout(() => {
          setHideForKeyboard(false);
        }, 120);
      }
    };

    const forceRestoreOnBlur = () => {
      clearRestoreTimer();
      restoreTimer = window.setTimeout(() => {
        const active = document.activeElement;
        const stillFocusedOnInput = isEditableTarget(active);
        const vv = window.visualViewport;
        const currentHeight = vv?.height ?? window.innerHeight;
        const vvShrink = vv ? window.innerHeight - vv.height > 120 : false;
        const baselineShrink = maxHeightRef.current - currentHeight > 120;

        if (!stillFocusedOnInput && !vvShrink && !baselineShrink) {
          wasShrunkRef.current = false;
          setHideForKeyboard(false);
        } else if (!stillFocusedOnInput) {
          // Input sudah kehilangan fokus; pastikan dock tetap kembali jika layar mulai pulih
          restoreTimer = window.setTimeout(() => {
            const latestVv = window.visualViewport;
            const latestHeight = latestVv?.height ?? window.innerHeight;
            const stillShrunk =
              (latestVv ? window.innerHeight - latestVv.height > 120 : false) ||
              maxHeightRef.current - latestHeight > 120;
            if (!stillShrunk && !isEditableTarget(document.activeElement)) {
              wasShrunkRef.current = false;
              setHideForKeyboard(false);
            }
          }, 160);
        }
      }, 150);
    };

    const onFocusIn = () => evaluateKeyboardState('focusin');
    const onResize = () => evaluateKeyboardState('resize');

    evaluateKeyboardState();

    window.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('focusout', forceRestoreOnBlur, true);
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });

    return () => {
      clearRestoreTimer();
      window.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('focusout', forceRestoreOnBlur, true);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, [disabled]);

  return { hideForKeyboard };
}
