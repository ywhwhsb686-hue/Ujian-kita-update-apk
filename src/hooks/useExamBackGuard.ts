import { useCallback, useEffect, useRef, useState } from 'react';

interface UseExamBackGuardOptions {
  isExamActive: boolean;
  graceMs?: number;
  lightExitThreshold?: number; // > 5 berarti ke-6 baru bunyi alarm
  onTriggerStrongAlarm: (attemptCount: number) => void;
  onLightAttemptRecorded?: (attemptCount: number) => void;
}

export function useExamBackGuard({
  isExamActive,
  graceMs = 3000,
  lightExitThreshold = 5,
  onTriggerStrongAlarm,
  onLightAttemptRecorded,
}: UseExamBackGuardOptions) {
  const enteredAtRef = useRef<number>(Date.now());
  const attemptsRef = useRef<number>(0);
  const [attemptsCount, setAttemptsCount] = useState<number>(0);

  useEffect(() => {
    if (isExamActive) {
      enteredAtRef.current = Date.now();
      attemptsRef.current = 0;
      setAttemptsCount(0);
      // Dorong state history agar tombol Back / gesture tidak keluar ke halaman kosong / white screen
      try {
        window.history.pushState({ examLock: true, t: Date.now() }, '', window.location.href);
        window.history.pushState({ examLock: true, guard: true, t: Date.now() }, '', window.location.href);
      } catch {
        // Abaikan jika browser membatasi history API
      }
    }
  }, [isExamActive]);

  const handleBackOrSwipeAttempt = useCallback(() => {
    if (!isExamActive) return;

    // Pertahankan state history supaya tidak pernah jatuh ke layar putih kosong
    try {
      window.history.pushState({ examLock: true, t: Date.now() }, '', window.location.href);
    } catch {
      // Abaikan jika browser membatasi history API
    }

    // Masa jeda aman awal masuk: abaikan tanpa alarm & tanpa layar putih
    if (Date.now() - enteredAtRef.current < graceMs) {
      return;
    }

    const nextCount = attemptsRef.current + 1;
    attemptsRef.current = nextCount;
    setAttemptsCount(nextCount);
    onLightAttemptRecorded?.(nextCount);

    // 1 sampai 5 kali: diam saja (tanpa alarm, tanpa layar putih)
    if (nextCount > lightExitThreshold) {
      onTriggerStrongAlarm(nextCount);
    }
  }, [
    graceMs,
    isExamActive,
    lightExitThreshold,
    onLightAttemptRecorded,
    onTriggerStrongAlarm,
  ]);

  useEffect(() => {
    if (!isExamActive) return;

    const onPopState = () => {
      handleBackOrSwipeAttempt();
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [isExamActive, handleBackOrSwipeAttempt]);

  return {
    attemptsCount,
    handleBackOrSwipeAttempt,
  };
}
