import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Lock, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { examAlarmAudio } from '../services/alarmAudio';
import {
  checkNativeFloatingOrMultiWindowRisk,
  closeNativeExamWebView,
  enterProtectedExamScreen,
  exitProtectedExamScreen,
  isNativeBridgeAvailable,
  openNativeExamWebView,
  reloadNativeExamWebView,
  setNativeExamWebViewVisible,
} from '../services/androidBridge';
import {
  ActiveExamSession,
  ExamHistoryRecord,
  ExamSessionState,
  ExamSettings,
  TerminationReason,
} from '../types/exam';
import { useExamBackGuard } from '../hooks/useExamBackGuard';
import { useExamSessionController } from '../hooks/useExamSessionController';
import { attachExamSecurityListeners } from '../utils/examSecurityBridge';
import {
  ENTRY_GRACE_PERIOD_MS,
  isSoftKeyboardViewportChange,
  isTypingOrKeyboardActive,
  shouldTriggerExamViolation,
} from '../utils/examSessionGuard';
import {
  ExamHistoryRecord as RuleHistoryRecord,
  HARD_EXIT_ALARM_DURATION_MS,
  LIGHT_EXIT_ALARM_THRESHOLD,
} from '../utils/examSessionRules';
import { persistActiveExamSession } from '../utils/examSessionStore';
import { TopStatusBar } from './TopStatusBar';

interface ExamSessionViewProps {
  session: ActiveExamSession;
  settings: ExamSettings;
  t: AppStrings;
  onFinishNormal: (record: ExamHistoryRecord) => void;
  onRecordViolation: (record: ExamHistoryRecord) => void;
  onCompleteAfterViolation: () => void;
}

const SCREEN_EXIT_EXACT_MESSAGE = 'TERDETEKSI KELUAR LAYAR, TINDAKAN AKAN DIREKAM.';

function handleScreenExitDetected(
  state: ExamSessionState,
  triggerAlarm: (seconds: 15, loop: boolean) => void
): ExamSessionState {
  if (!state.isActive) return state;
  triggerAlarm(15, true);
  return {
    ...state,
    statusBannerText: SCREEN_EXIT_EXACT_MESSAGE,
    alarmDurationSec: 15,
    alarmLoop: true,
  };
}

export const ExamSessionView: React.FC<ExamSessionViewProps> = ({
  session,
  t,
  onFinishNormal,
}) => {
  const shouldReduceMotion = useReducedMotion();

  const [sessionState, setSessionState] = useState<ExamSessionState>(() => ({
    isActive: true,
    subjectTitle: session.sessionTitle,
    examUrl: session.targetUrl,
    backPressCount: 0,
    statusBannerText: null,
    alarmDurationSec: 0,
    alarmLoop: false,
  }));

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [isPanicLocked, setIsPanicLocked] = useState(false);
  const [isFloatingBlocked, setIsFloatingBlocked] = useState(false);
  const [usingNativeWebView, setUsingNativeWebView] = useState(false);
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [networkIssueVisible, setNetworkIssueVisible] = useState(false);
  const [iframeReloadKey, setIframeReloadKey] = useState(0);
  const examContainerRef = useRef<HTMLElement | null>(null);
  const examEnteredAtRef = useRef<number>(Date.now());

  const metricsRef = useRef({
    unauthorizedExitAttempts: session.unauthorizedExitAttempts,
    statusBarOrScreenExitAttempts: session.statusBarOrScreenExitAttempts,
    lastViolationReason: 'normal' as TerminationReason,
  });

  const sessionStateRef = useRef(sessionState);
  sessionStateRef.current = sessionState;

  const isFloatingBlockedRef = useRef(isFloatingBlocked);
  isFloatingBlockedRef.current = isFloatingBlocked;

  const isPanicLockedRef = useRef(isPanicLocked);
  isPanicLockedRef.current = isPanicLocked;

  const usingNativeWebViewRef = useRef(usingNativeWebView);
  usingNativeWebViewRef.current = usingNativeWebView;

  const sessionFinalizedRef = useRef(false);
  const wasFullscreenEnteredRef = useRef(false);
  const bannerTimerRef = useRef<number | null>(null);
  const blurTimerRef = useRef<number | null>(null);
  const lastScreenExitAtRef = useRef<number>(0);
  const lastFloatingEventAtRef = useRef<number>(0);
  const keyboardCooldownUntilRef = useRef<number>(0);
  const topTouchStartYRef = useRef<number | null>(null);
  const statusBarPullRef = useRef<{ count: number; lastAt: number }>({
    count: 0,
    lastAt: 0,
  });
  const initialViewportRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  });

  const stopAllAlarmsCleanly = useCallback(() => {
    examAlarmAudio.stopAlarm();
    setIsAlarmActive(false);
    setSessionState((prev) => ({
      ...prev,
      statusBannerText: null,
      alarmDurationSec: 0,
      alarmLoop: false,
    }));
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
  }, []);

  const handleControllerFinishToHome = useCallback(
    async (ruleHistory: RuleHistoryRecord) => {
      if (sessionFinalizedRef.current) return;
      sessionFinalizedRef.current = true;

      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }

      const finalRecord: ExamHistoryRecord = {
        id: session.id || ruleHistory.id,
        sessionTitle: ruleHistory.examName,
        startedAt: new Date(ruleHistory.startedAt).toISOString(),
        endedAt: new Date(ruleHistory.endedAt).toISOString(),
        durationSeconds: ruleHistory.durationSeconds,
        status: ruleHistory.status,
        unauthorizedExitAttempts: ruleHistory.exitAttempts,
        statusBarOrScreenExitAttempts: metricsRef.current.statusBarOrScreenExitAttempts,
        homeOrHardExitTriggered: ruleHistory.homeOrHardExitTriggered,
        terminationReason: 'normal',
      };

      stopAllAlarmsCleanly();
      setSessionState((prev) => ({
        ...prev,
        isActive: false,
        examUrl: '',
        statusBannerText: null,
        alarmDurationSec: 0,
        alarmLoop: false,
      }));
      window.getSelection()?.removeAllRanges();
      try {
        closeNativeExamWebView();
        await exitProtectedExamScreen();
      } catch {
        // Pastikan proses selesai selalu kembali ke Beranda
      }
      onFinishNormal(finalRecord);
    },
    [onFinishNormal, session.id, stopAllAlarmsCleanly]
  );

  const {
    lightExitCount,
    showSoftWarning,
    dismissSoftWarning,
    clearAlarmState,
    recordQuietLightExit,
    triggerStrongBackAlarm,
    handleHomeOrHardExit,
    handleCompleteExam,
  } = useExamSessionController({
    examName: session.sessionTitle,
    url: session.targetUrl,
    startedAt: session.startedAtMs,
    enteredAt: examEnteredAtRef.current,
    onFinishToHome: handleControllerFinishToHome,
  });

  const isViewportFloatingRisk = useCallback((): boolean => {
    const w = window.innerWidth;
    const h = window.visualViewport?.height ?? window.innerHeight;
    const isKeyboardOpenOrTyping =
      isTypingOrKeyboardActive() ||
      Date.now() < keyboardCooldownUntilRef.current ||
      isSoftKeyboardViewportChange({
        initialWidth: initialViewportRef.current.width,
        initialHeight: initialViewportRef.current.height,
        currentWidth: w,
        currentHeight: h,
      });

    const widthDropped = w < initialViewportRef.current.width * 0.82;
    const heightDroppedNonKeyboard =
      !isKeyboardOpenOrTyping &&
      w < initialViewportRef.current.width * 0.95 &&
      h < initialViewportRef.current.height * 0.72;
    const isPipActive = Boolean(document.pictureInPictureElement);

    return (
      widthDropped ||
      heightDroppedNonKeyboard ||
      isPipActive ||
      checkNativeFloatingOrMultiWindowRisk()
    );
  }, []);

  /**
   * Aturan Percobaan Keluar Ringan / Tombol Back / Gesture Geser:
   * - Percobaan 1 s.d. 5 (<= LIGHT_EXIT_ALARM_THRESHOLD): diam tenang tanpa alarm dan tanpa white screen.
   * - Percobaan ke-6 atau lebih (> 5): bunyikan alarm kuat 15 detik + banner peringatan.
   */
  const handleLightAttemptRecorded = useCallback(
    (count: number) => {
      if (sessionFinalizedRef.current) return;
      metricsRef.current.unauthorizedExitAttempts = count;
      recordQuietLightExit(count);
      setSessionState((prev) => ({
        ...prev,
        backPressCount: count,
      }));
    },
    [recordQuietLightExit]
  );

  const handleTriggerStrongBackAlarm = useCallback(
    (count: number) => {
      if (sessionFinalizedRef.current || isPanicLockedRef.current || isFloatingBlockedRef.current) {
        return;
      }

      examAlarmAudio.primeAudio();
      metricsRef.current.unauthorizedExitAttempts = count;
      triggerStrongBackAlarm(count);

      setIsAlarmActive(true);
      setSessionState((prev) => ({
        ...prev,
        backPressCount: count,
        statusBannerText: t.screenExitExactWarning,
        alarmDurationSec: 15,
        alarmLoop: false,
      }));

      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setSessionState((prev) => ({
          ...prev,
          statusBannerText: null,
          alarmDurationSec: 0,
        }));
      }, HARD_EXIT_ALARM_DURATION_MS + 200);

      examAlarmAudio.playScreenExit15s(
        () => false,
        () => {
          if (bannerTimerRef.current !== null) {
            window.clearTimeout(bannerTimerRef.current);
            bannerTimerRef.current = null;
          }
          clearAlarmState();
          setIsAlarmActive(false);
          setSessionState((prev) => ({
            ...prev,
            statusBannerText: null,
            alarmDurationSec: 0,
          }));
        },
        HARD_EXIT_ALARM_DURATION_MS
      );
    },
    [clearAlarmState, t.screenExitExactWarning, triggerStrongBackAlarm]
  );

  const { handleBackOrSwipeAttempt } = useExamBackGuard({
    isExamActive: sessionState.isActive && !isPanicLocked && !isFloatingBlocked,
    graceMs: ENTRY_GRACE_PERIOD_MS,
    lightExitThreshold: LIGHT_EXIT_ALARM_THRESHOLD,
    onLightAttemptRecorded: handleLightAttemptRecorded,
    onTriggerStrongAlarm: handleTriggerStrongBackAlarm,
  });

  const handleBackPressAttempt = useCallback(() => {
    if (sessionFinalizedRef.current || isPanicLockedRef.current || isFloatingBlockedRef.current) return;
    handleBackOrSwipeAttempt();
  }, [handleBackOrSwipeAttempt]);

  /**
   * Aturan Tombol Home / Sengaja Keluar Aplikasi:
   * Cukup 1x percobaan (setelah jeda aman masuk ujian) langsung bunyikan alarm kuat 15 detik (15000 ms).
   */
  const handleHomeOrScreenExit = useCallback(() => {
    if (sessionFinalizedRef.current) return;

    const now = Date.now();
    if (now - lastScreenExitAtRef.current < 1200) {
      return;
    }
    lastScreenExitAtRef.current = now;

    if (!handleHomeOrHardExit()) {
      return;
    }

    examAlarmAudio.primeAudio();
    metricsRef.current.statusBarOrScreenExitAttempts += 1;
    if (metricsRef.current.lastViolationReason === 'normal') {
      metricsRef.current.lastViolationReason = 'screen_exit';
    }
    setIsAlarmActive(true);

    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }

    const triggerAlarm15s = (_seconds: 15, _loop: boolean) => {
      const isStillAway = () => {
        if (sessionFinalizedRef.current) return false;
        const hidden = document.hidden;
        const unfocused = typeof document.hasFocus === 'function' && !document.hasFocus();
        return hidden || unfocused || isFloatingBlockedRef.current;
      };

      examAlarmAudio.playScreenExit15s(
        isStillAway,
        () => {
          clearAlarmState();
          setIsAlarmActive(false);
          setSessionState((prev) => ({
            ...prev,
            statusBannerText: null,
            alarmDurationSec: 0,
            alarmLoop: false,
          }));
        },
        HARD_EXIT_ALARM_DURATION_MS
      );
    };

    setSessionState((prev) => {
      const next = handleScreenExitDetected(prev, triggerAlarm15s);
      return next.statusBannerText
        ? { ...next, statusBannerText: t.screenExitExactWarning }
        : next;
    });
  }, [clearAlarmState, handleHomeOrHardExit, t.screenExitExactWarning]);

  /**
   * Aturan Control Center / Geser Bilah Atas:
   * - 1 kali geser/buka tidak langsung menyalakan alarm (menghindari salah sentuh).
   * - Baru bunyikan alarm kuat 15 detik jika terdeteksi 2 kali berturut-turut
   *   dalam rentang waktu singkat (10 detik) setelah jeda aman masuk ujian.
   */
  const handleControlCenterPull = useCallback(() => {
    if (sessionFinalizedRef.current) return;
    window.AndroidExamBridge?.collapseStatusBar?.();
    const now = Date.now();
    if (now - examEnteredAtRef.current < ENTRY_GRACE_PERIOD_MS) return;

    const prev = statusBarPullRef.current;
    // Abaikan duplikasi event dari gesture yang sama (touchmove + bridge native bersamaan)
    if (prev.lastAt > 0 && now - prev.lastAt < 450) {
      return;
    }

    const CONSECUTIVE_WINDOW_MS = 10000;
    const nextCount =
      prev.lastAt > 0 && now - prev.lastAt <= CONSECUTIVE_WINDOW_MS
        ? prev.count + 1
        : 1;

    statusBarPullRef.current = { count: nextCount, lastAt: now };
    metricsRef.current.statusBarOrScreenExitAttempts += 1;

    if (nextCount >= 2) {
      statusBarPullRef.current = { count: 0, lastAt: 0 };
      handleHomeOrScreenExit();
    }
  }, [handleHomeOrScreenExit]);

  /**
   * Deteksi Floating App / Split Screen / PiP Otomatis:
   * Mengamankan soal (menutupi iframe) dan membunyikan alarm kuat 15 detik.
   */
  const handleFloatingAppDetected = useCallback(() => {
    if (sessionFinalizedRef.current) return;

    const now = Date.now();
    if (now - lastFloatingEventAtRef.current < 1500 && isFloatingBlockedRef.current) {
      return;
    }
    lastFloatingEventAtRef.current = now;

    metricsRef.current.unauthorizedExitAttempts += 1;
    metricsRef.current.lastViolationReason = 'floating_app';
    dismissSoftWarning();
    setIsFloatingBlocked(true);
    handleHomeOrScreenExit();
  }, [dismissSoftWarning, handleHomeOrScreenExit]);

  const handleContainerCaptureBlock = useCallback((e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleIframeLoad = useCallback((e: React.SyntheticEvent<HTMLIFrameElement>) => {
    setNetworkIssueVisible(false);
    try {
      const doc = e.currentTarget.contentDocument;
      if (!doc) return;
      const style = doc.createElement('style');
      style.textContent =
        '*, *::before, *::after { -webkit-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }';
      doc.head?.appendChild(style);
      const blockInner = (ev: Event) => ev.preventDefault();
      doc.addEventListener('contextmenu', blockInner, true);
      doc.addEventListener('copy', blockInner, true);
      doc.addEventListener('cut', blockInner, true);
      doc.addEventListener('selectstart', blockInner, true);
      doc.addEventListener('dragstart', blockInner, true);
    } catch {
      // Konten lintas-domain dikelola penuh oleh pembungkus luar & WebView native Android.
    }
  }, []);

  const handleReloadExamPage = useCallback(() => {
    if (!sessionStateRef.current.examUrl) return;
    persistActiveExamSession({
      url: sessionStateRef.current.examUrl,
      examName: sessionStateRef.current.subjectTitle,
      startedAt: session.startedAtMs,
    });
    setNetworkIssueVisible(false);
    if (usingNativeWebViewRef.current) {
      reloadNativeExamWebView();
    } else {
      setIframeReloadKey((prev) => prev + 1);
    }
  }, [session.startedAtMs]);

  // Layar penuh otomatis & sinkronisasi WebView native selama sesi ujian berlangsung
  useEffect(() => {
    examEnteredAtRef.current = Date.now();
    examAlarmAudio.stopAlarm();
    enterProtectedExamScreen(true).then(() => {
      if (document.fullscreenElement) {
        wasFullscreenEnteredRef.current = true;
      }
    });
    examAlarmAudio.primeAudio();

    const settleBaselineTimer = window.setTimeout(() => {
      initialViewportRef.current = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    }, 900);

    let nativeOpenRaf = 0;
    if (isNativeBridgeAvailable() && session.targetUrl) {
      nativeOpenRaf = window.requestAnimationFrame(() => {
        const topOffsetCssPx = Math.max(
          48,
          Math.round(examContainerRef.current?.getBoundingClientRect().top ?? 54)
        );
        const openedNative = openNativeExamWebView(session.targetUrl, topOffsetCssPx);
        setUsingNativeWebView(openedNative);
      });
    }

    const ensureFullscreenOnInteraction = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest?.(
          '[data-testid="btn-selesai-ujian"], .exam-finish-action, .v1110-finish-btn, .selesai-top-layer, header.top-status-header'
        )
      ) {
        return;
      }
      if (!sessionFinalizedRef.current && !document.fullscreenElement) {
        enterProtectedExamScreen(true);
      }
    };

    window.addEventListener('pointerdown', ensureFullscreenOnInteraction, { passive: true });

    const timer = window.setInterval(() => {
      if (!sessionFinalizedRef.current) {
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - session.startedAtMs) / 1000)));
      }
    }, 1000);

    return () => {
      window.clearTimeout(settleBaselineTimer);
      if (nativeOpenRaf) {
        window.cancelAnimationFrame(nativeOpenRaf);
      }
      window.removeEventListener('pointerdown', ensureFullscreenOnInteraction);
      window.clearInterval(timer);
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      closeNativeExamWebView();
      examAlarmAudio.stopAlarm();
      exitProtectedExamScreen();
    };
  }, [session.startedAtMs, session.targetUrl]);

  // Pantau status jaringan selama ujian tanpa pernah menghapus link soal atau sesi aktif
  useEffect(() => {
    const onOnline = () => {
      setIsNetworkOnline(true);
      setNetworkIssueVisible(false);
    };
    const onOffline = () => {
      setIsNetworkOnline(false);
      setNetworkIssueVisible(true);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Sembunyikan overlay native hanya saat dialog konfirmasi / kunci layar / blokir penuh tampil
  useEffect(() => {
    if (!usingNativeWebView) return;
    const anyModalOpen =
      showExitConfirm ||
      isPanicLocked ||
      isFloatingBlocked ||
      networkIssueVisible;
    setNativeExamWebViewVisible(!anyModalOpen);
  }, [
    isFloatingBlocked,
    isPanicLocked,
    networkIssueVisible,
    showExitConfirm,
    usingNativeWebView,
  ]);

  const securityHandlersRef = useRef({
    handleBackPressAttempt,
    handleControlCenterPull,
    handleFloatingAppDetected,
    handleHomeOrScreenExit,
    isViewportFloatingRisk,
  });
  securityHandlersRef.current = {
    handleBackPressAttempt,
    handleControlCenterPull,
    handleFloatingAppDetected,
    handleHomeOrScreenExit,
    isViewportFloatingRisk,
  };

  // Listener proteksi sesi tunggal (1 manager aktif) + blokir salin/tempel/seleksi teks selama ujian
  useEffect(() => {
    const blockAction = (e: Event) => {
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        securityHandlersRef.current.handleBackPressAttempt();
        return;
      }

      if (
        (e.ctrlKey || e.metaKey) &&
        ['c', 'x', 'v', 'a', 's', 'p', 'u'].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
      }
    };

    const onFullscreenChange = () => {
      if (document.fullscreenElement) {
        wasFullscreenEnteredRef.current = true;
        return;
      }
      if (Date.now() - examEnteredAtRef.current < ENTRY_GRACE_PERIOD_MS) {
        return;
      }
      if (wasFullscreenEnteredRef.current && !sessionFinalizedRef.current) {
        securityHandlersRef.current.handleHomeOrScreenExit();
        enterProtectedExamScreen(true);
      }
    };

    const markKeyboardTransition = () => {
      const w = window.innerWidth;
      const h = window.visualViewport?.height ?? window.innerHeight;
      if (
        isTypingOrKeyboardActive() ||
        isSoftKeyboardViewportChange({
          initialWidth: initialViewportRef.current.width,
          initialHeight: initialViewportRef.current.height,
          currentWidth: w,
          currentHeight: h,
        })
      ) {
        keyboardCooldownUntilRef.current = Date.now() + 1800;
      }
    };

    const onWindowBlur = () => {
      if (usingNativeWebViewRef.current) return;
      if (isTypingOrKeyboardActive() || Date.now() < keyboardCooldownUntilRef.current) {
        return;
      }
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = window.setTimeout(() => {
        blurTimerRef.current = null;
        if (sessionFinalizedRef.current || usingNativeWebViewRef.current) return;
        const keyboardActive =
          isTypingOrKeyboardActive() || Date.now() < keyboardCooldownUntilRef.current;
        if (
          shouldTriggerExamViolation(
            {
              examStartedAt: examEnteredAtRef.current,
              gracePeriodMs: ENTRY_GRACE_PERIOD_MS,
              isKeyboardTransitionActive: keyboardActive,
            },
            'window_blur'
          )
        ) {
          securityHandlersRef.current.handleHomeOrScreenExit();
        }
      }, 220);
    };

    const syncFloatingRisk = () => {
      if (
        sessionFinalizedRef.current ||
        Date.now() - examEnteredAtRef.current < ENTRY_GRACE_PERIOD_MS
      ) {
        return;
      }
      if (securityHandlersRef.current.isViewportFloatingRisk()) {
        securityHandlersRef.current.handleFloatingAppDetected();
      } else if (isFloatingBlockedRef.current) {
        setIsFloatingBlocked(false);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest?.(
          '[data-testid="btn-selesai-ujian"], .exam-finish-action, .v1110-finish-btn, .selesai-top-layer, header.top-status-header'
        )
      ) {
        topTouchStartYRef.current = null;
        return;
      }
      const touch = e.touches[0];
      if (touch && touch.clientY <= 28) {
        topTouchStartYRef.current = touch.clientY;
      } else {
        topTouchStartYRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (topTouchStartYRef.current === null || sessionFinalizedRef.current) return;
      const touch = e.touches[0];
      if (touch && touch.clientY - topTouchStartYRef.current > 28) {
        topTouchStartYRef.current = null;
        securityHandlersRef.current.handleControlCenterPull();
      }
    };

    window.onAndroidBackPressed = () => securityHandlersRef.current.handleBackPressAttempt();
    window.onAndroidHomeOrRecentPressed = () => {
      if (
        shouldTriggerExamViolation(
          { examStartedAt: examEnteredAtRef.current, gracePeriodMs: ENTRY_GRACE_PERIOD_MS },
          'native_pause'
        )
      ) {
        securityHandlersRef.current.handleHomeOrScreenExit();
      }
    };
    window.onAndroidFloatingAppDetected = () => {
      if (Date.now() - examEnteredAtRef.current >= ENTRY_GRACE_PERIOD_MS) {
        securityHandlersRef.current.handleFloatingAppDetected();
      }
    };
    window.onAndroidMultiWindowDetected = () => {
      if (Date.now() - examEnteredAtRef.current >= ENTRY_GRACE_PERIOD_MS) {
        securityHandlersRef.current.handleFloatingAppDetected();
      }
    };
    window.onAndroidLockTaskExited = () => {
      if (
        shouldTriggerExamViolation(
          {
            examStartedAt: examEnteredAtRef.current,
            gracePeriodMs: ENTRY_GRACE_PERIOD_MS,
            isKeyboardTransitionActive:
              isTypingOrKeyboardActive() || Date.now() < keyboardCooldownUntilRef.current,
          },
          'native_focus_lost'
        )
      ) {
        securityHandlersRef.current.handleHomeOrScreenExit();
      }
    };
    window.onAndroidStatusBarPulled = () => {
      securityHandlersRef.current.handleControlCenterPull();
    };

    // Satu-satunya listener visibilitychange & exambrowser:violation melalui bridge ini
    const detachNativeBridge = attachExamSecurityListeners(
      () => !sessionFinalizedRef.current,
      {
        onViolation: (reason) => {
          const mappedSource =
            reason === 'visibility_hidden'
              ? 'visibilitychange'
              : reason === 'app_paused' || reason === 'app_resumed_during_exam'
              ? 'native_pause'
              : 'native_focus_lost';
          if (
            shouldTriggerExamViolation(
              {
                examStartedAt: examEnteredAtRef.current,
                gracePeriodMs: ENTRY_GRACE_PERIOD_MS,
                isKeyboardTransitionActive:
                  isTypingOrKeyboardActive() || Date.now() < keyboardCooldownUntilRef.current,
              },
              mappedSource
            )
          ) {
            securityHandlersRef.current.handleHomeOrScreenExit();
          }
        },
      }
    );

    const nativeCheck = window.setInterval(syncFloatingRisk, 1500);
    const vv = window.visualViewport;
    const onResizeCheck = () => {
      markKeyboardTransition();
      syncFloatingRisk();
    };

    vv?.addEventListener('resize', markKeyboardTransition);
    window.addEventListener('focusin', markKeyboardTransition, true);
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResizeCheck);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('contextmenu', blockAction, true);
    document.addEventListener('copy', blockAction, true);
    document.addEventListener('cut', blockAction, true);
    document.addEventListener('paste', blockAction, true);
    document.addEventListener('selectstart', blockAction, true);
    document.addEventListener('dragstart', blockAction, true);

    return () => {
      detachNativeBridge();
      window.clearInterval(nativeCheck);
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
      vv?.removeEventListener('resize', markKeyboardTransition);
      window.removeEventListener('focusin', markKeyboardTransition, true);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResizeCheck);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('contextmenu', blockAction, true);
      document.removeEventListener('copy', blockAction, true);
      document.removeEventListener('cut', blockAction, true);
      document.removeEventListener('paste', blockAction, true);
      document.removeEventListener('selectstart', blockAction, true);
      document.removeEventListener('dragstart', blockAction, true);
      delete window.onAndroidBackPressed;
      delete window.onAndroidHomeOrRecentPressed;
      delete window.onAndroidFloatingAppDetected;
      delete window.onAndroidMultiWindowDetected;
      delete window.onAndroidLockTaskExited;
      delete window.onAndroidStatusBarPulled;
    };
  }, []);

  return (
    <div className="exam-no-select exam-workspace-full fixed inset-0 z-30 flex flex-col overflow-hidden">
      <TopStatusBar
        title={sessionState.subjectTitle}
        t={t}
        isExamActive={true}
        elapsedSeconds={elapsedSeconds}
        isAlarmActive={isAlarmActive}
        onPanicLock={() => setIsPanicLocked(true)}
        onRequestExit={handleCompleteExam}
      />

      {/* Kontainer Utama Ujian Full-Screen Anti-Poni (area capture/gesture dipisah dari TopStatusBar) */}
      <main
        ref={examContainerRef}
        onContextMenuCapture={handleContainerCaptureBlock}
        onCopyCapture={handleContainerCaptureBlock}
        onCutCapture={handleContainerCaptureBlock}
        onPasteCapture={handleContainerCaptureBlock}
        onSelectCapture={handleContainerCaptureBlock}
        onDragStartCapture={handleContainerCaptureBlock}
        className="flex-1 min-h-0 relative m-0 sm:m-1 pb-safe app-surface overflow-hidden"
      >
        <div
          aria-hidden="true"
          onContextMenuCapture={handleContainerCaptureBlock}
          className="absolute top-0 left-0 right-0 h-2.5 z-20 bg-transparent"
        />

        {/* Peringatan Singkat Tanpa Tombol Hentikan Alarm */}
        <AnimatePresence>
          {sessionState.statusBannerText && !isPanicLocked && !isFloatingBlocked && (
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
              className="absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-4 sm:right-4 z-25 pointer-events-none"
            >
              <div
                role="alert"
                className="app-surface-elevated max-w-2xl mx-auto rounded-xl px-4 py-2.5 flex items-center justify-center gap-2.5 text-xs sm:text-sm border border-[var(--danger-border)] text-[var(--danger-text)] text-center"
                style={{ backgroundColor: 'var(--banner-bg)' }}
              >
                <AlertTriangle className="w-4 h-4 text-[var(--danger-text)] shrink-0" />
                <span className="font-bold tracking-wide leading-snug">
                  {sessionState.statusBannerText}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Iframe soal selalu dipertahankan agar tidak reload saat overlay peringatan muncul */}
        {sessionState.examUrl && !usingNativeWebView && (
          <iframe
            key={`${session.id}_${iframeReloadKey}`}
            src={sessionState.examUrl}
            title={sessionState.subjectTitle}
            onLoad={handleIframeLoad}
            onError={() => setNetworkIssueVisible(true)}
            draggable={false}
            aria-hidden={isFloatingBlocked || isPanicLocked}
            className={`exam-no-select w-full h-full border-0 bg-white ${
              isFloatingBlocked || isPanicLocked ? 'pointer-events-none' : ''
            }`}
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            allow="fullscreen"
          />
        )}

        {/* Pemberitahuan gangguan jaringan tanpa menghapus tautan soal yang sedang berjalan */}
        <AnimatePresence>
          {(networkIssueVisible || !isNetworkOnline) && !isFloatingBlocked && !isPanicLocked && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
              className="exam-modal-backdrop"
              role="alertdialog"
              aria-modal="true"
            >
              <div className="exam-consent-dialog !max-w-sm text-center space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-[var(--warning-bg)] text-[var(--warning-text)] flex items-center justify-center mx-auto">
                  <WifiOff className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="theme-heading text-base font-bold">
                    {t.examNetworkErrorTitle}
                  </h2>
                  <p className="text-xs leading-relaxed">
                    {t.examNetworkErrorDesc}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setNetworkIssueVisible(false)}
                    className="exam-modal-secondary-btn btn-press flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {t.closeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleReloadExamPage}
                    className="app-btn-primary v1110-btn-tone tone-target-btn btn-press flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.reloadExamBtn}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {usingNativeWebView && !isFloatingBlocked && (
          <div
            aria-hidden="true"
            className="w-full h-full bg-[var(--app-surface,#181e1c)]"
          />
        )}

        {/* Pop-up Peringatan Keluar Ringan (Percobaan 1..5 tanpa alarm kuat) */}
        <AnimatePresence>
          {showSoftWarning && !isPanicLocked && !isFloatingBlocked && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
              className="exam-modal-backdrop"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 4 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="exam-consent-dialog !max-w-sm p-6 text-center"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--warning-bg)] text-[var(--warning-text)] flex items-center justify-center mx-auto mb-3">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <p className="text-base font-semibold leading-snug">
                  {lightExitCount <= 1
                    ? t.backPopupExactText
                    : t.lightExitWarningTitle}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                  {t.lightExitAttemptCounter
                    .replace('{count}', String(lightExitCount))
                    .replace('{max}', String(LIGHT_EXIT_ALARM_THRESHOLD))}
                </p>
                <button
                  type="button"
                  onClick={dismissSoftWarning}
                  className="app-btn-primary btn-press mt-5 w-full min-h-[44px] px-4 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  {t.backPopupContinueBtn}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Layar Perlindungan Otomatis Saat Floating App / Split Screen Aktif (Tanpa Tombol Hentikan Alarm) */}
        <AnimatePresence>
          {isFloatingBlocked && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-40 bg-[#2d1a1a]/92 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center text-white"
            >
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-4">
                <ShieldAlert className="w-7 h-7 text-[#f5b7b7]" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-wide max-w-md">
                {t.screenExitExactWarning}
              </h2>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Layar Panic Lock */}
        <AnimatePresence>
          {isPanicLocked && !isFloatingBlocked && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-30 bg-[#1e2422]/88 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center text-white"
            >
              <Lock className="w-9 h-9 text-[#e8cf9b] mb-3" />
              <h2 className="text-xl font-semibold">{t.panicOverlayTitle}</h2>
              <p className="text-sm text-[#d4dbd7] max-w-md mt-1.5 leading-relaxed">
                {t.panicOverlayDesc}
              </p>
              <button
                type="button"
                onClick={() => setIsPanicLocked(false)}
                className="btn-press mt-5 min-h-[44px] px-5 rounded-xl bg-white text-[#1e2422] text-sm font-semibold cursor-pointer"
              >
                {t.unlockPanicBtn}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dialog Konfirmasi Selesai Ujian (Selalu bisa diakses kapan saja) */}
        <AnimatePresence>
          {showExitConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
              className="exam-modal-backdrop"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="exam-consent-dialog !max-w-sm p-6 text-center space-y-4"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft-tint)] border border-[var(--accent-soft-border)] text-[var(--accent-primary)] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="theme-heading text-base font-bold">
                    {t.exitConfirmTitle}
                  </h2>
                  <p className="text-xs leading-relaxed">
                    {t.exitConfirmDesc}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowExitConfirm(false)}
                    className="exam-modal-secondary-btn btn-press flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {t.continueExamBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitConfirm(false);
                      handleCompleteExam();
                    }}
                    className="app-btn-primary v1110-btn-tone tone-target-btn btn-press flex-1 min-h-[42px] px-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {t.exitConfirmBtn}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
