import { useCallback, useEffect, useRef, useState } from 'react';
import { ENTRY_GRACE_PERIOD_MS } from '../utils/examSessionGuard';
import {
  buildFinishedExamHistory,
  ExamHistoryRecord,
  HARD_EXIT_ALARM_DURATION_MS,
  LIGHT_EXIT_ALARM_THRESHOLD,
} from '../utils/examSessionRules';

export function useExamSessionController(params: {
  examName: string;
  url: string;
  startedAt: number;
  enteredAt?: number;
  onFinishToHome: (record: ExamHistoryRecord) => void;
}) {
  const { examName, url, startedAt, enteredAt, onFinishToHome } = params;
  const entryTimestamp = enteredAt ?? startedAt;

  const lightAttemptsRef = useRef(0);
  const hardExitRef = useRef(false);
  const finishedRef = useRef(false);
  const alarmEndsAtRef = useRef<number | null>(null);

  const [lightExitCount, setLightExitCount] = useState(0);
  const [showSoftWarning, setShowSoftWarning] = useState(false);
  const [strongAlarmActive, setStrongAlarmActive] = useState(false);
  const [alarmSecondsLeft, setAlarmSecondsLeft] = useState(0);

  const triggerAlarmForDuration = useCallback((durationMs: number) => {
    setStrongAlarmActive(true);
    const secs = Math.max(1, Math.ceil(durationMs / 1000));
    setAlarmSecondsLeft(secs);
    alarmEndsAtRef.current = Date.now() + durationMs;
  }, []);

  const clearAlarmState = useCallback(() => {
    alarmEndsAtRef.current = null;
    setStrongAlarmActive(false);
    setAlarmSecondsLeft(0);
  }, []);

  useEffect(() => {
    if (!strongAlarmActive) return;
    const interval = window.setInterval(() => {
      if (!alarmEndsAtRef.current || finishedRef.current) {
        setAlarmSecondsLeft(0);
        return;
      }
      const remainingMs = alarmEndsAtRef.current - Date.now();
      if (remainingMs <= 0) {
        setAlarmSecondsLeft(0);
      } else {
        setAlarmSecondsLeft(Math.ceil(remainingMs / 1000));
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [strongAlarmActive]);

  // Dipanggil saat percobaan keluar ringan / tombol back di dalam sesi
  const handleLightExitAttempt = useCallback(() => {
    if (finishedRef.current) return { triggeredStrongAlarm: false, count: lightAttemptsRef.current };
    // Jeda aman 3.5 detik awal masuk agar tidak memicu alarm palsu saat buka halaman/keyboard turun
    if (Date.now() - entryTimestamp < ENTRY_GRACE_PERIOD_MS) {
      return { triggeredStrongAlarm: false, count: lightAttemptsRef.current };
    }

    lightAttemptsRef.current += 1;
    const nextCount = lightAttemptsRef.current;
    setLightExitCount(nextCount);

    if (nextCount > LIGHT_EXIT_ALARM_THRESHOLD) {
      setShowSoftWarning(false);
      triggerAlarmForDuration(HARD_EXIT_ALARM_DURATION_MS);
      return { triggeredStrongAlarm: true, count: nextCount };
    }

    setShowSoftWarning(true);
    return { triggeredStrongAlarm: false, count: nextCount };
  }, [entryTimestamp, triggerAlarmForDuration]);

  // Catat percobaan keluar ringan 1..5 tanpa memunculkan pop-up/alarm agar tidak terjadi white screen
  const recordQuietLightExit = useCallback((count: number) => {
    if (finishedRef.current) return;
    lightAttemptsRef.current = count;
    setLightExitCount(count);
    setShowSoftWarning(false);
  }, []);

  // Dipanggil saat percobaan keluar ringan melewati batas (> 5 kali, yaitu ke-6 dst.)
  const triggerStrongBackAlarm = useCallback(
    (count: number) => {
      if (finishedRef.current) return;
      lightAttemptsRef.current = count;
      setLightExitCount(count);
      setShowSoftWarning(false);
      triggerAlarmForDuration(HARD_EXIT_ALARM_DURATION_MS);
    },
    [triggerAlarmForDuration]
  );

  // Dipanggil saat tombol Home atau keluar aplikasi penuh
  const handleHomeOrHardExit = useCallback(() => {
    if (finishedRef.current) return false;
    if (Date.now() - entryTimestamp < ENTRY_GRACE_PERIOD_MS) return false;

    hardExitRef.current = true;
    setShowSoftWarning(false);
    triggerAlarmForDuration(HARD_EXIT_ALARM_DURATION_MS);
    return true;
  }, [entryTimestamp, triggerAlarmForDuration]);

  // Tombol Selesai: bisa ditekan kapan saja, langsung hentikan alarm/timer, catat histori & kembali ke Beranda
  const handleCompleteExam = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    const record = buildFinishedExamHistory({
      examName,
      url,
      startedAt,
      lightExitAttempts: lightAttemptsRef.current,
      homeOrHardExitTriggered: hardExitRef.current,
    });

    clearAlarmState();
    setShowSoftWarning(false);
    onFinishToHome(record);
  }, [clearAlarmState, examName, url, startedAt, onFinishToHome]);

  return {
    lightExitCount,
    showSoftWarning,
    dismissSoftWarning: () => setShowSoftWarning(false),
    strongAlarmActive,
    alarmSecondsLeft,
    clearAlarmState,
    handleLightExitAttempt,
    recordQuietLightExit,
    triggerStrongBackAlarm,
    handleHomeOrHardExit,
    handleCompleteExam,
  };
}
