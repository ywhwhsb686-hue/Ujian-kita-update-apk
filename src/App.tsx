import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Home,
  QrCode,
  Settings as SettingsIcon,
} from 'lucide-react';
import { ExamConsentModal } from './components/ExamConsentModal';
import { ExamSessionView } from './components/ExamSessionView';
import { HistoryView } from './components/HistoryView';
import { HomePortalView } from './components/HomePortalView';
import { LiquidRefractionDefs } from './components/LiquidRefractionDefs';
import { PageWatermark } from './components/PageWatermark';
import { QrScannerModal } from './components/QrScannerModal';
import { SettingsView } from './components/SettingsView';
import { TopStatusBar } from './components/TopStatusBar';
import { TRANSLATIONS } from './i18n/translations';
import { examAlarmAudio } from './services/alarmAudio';
import {
  getDeviceSecurityReadiness,
  openAndroidAccessibilitySettings,
} from './services/androidBridge';
import { ensureGsapPlugins, gsap, ScrollTrigger } from './services/motionSetup';
import {
  appendHistoryRecord,
  clearHistoryIfUnlocked,
  ensureHistoryCycleAnchor,
  isUrlSessionCompleted,
  loadHistory,
  loadSettings,
  markUrlSessionCompleted,
  saveSettings,
} from './services/storage';
import {
  ActiveExamSession,
  AppTab,
  ExamHistoryRecord,
  ExamSettings,
} from './types/exam';
import {
  clearCompletedExamSession,
  getActiveExamSession,
  getDraftExamUrl,
  saveDraftExamUrl,
  startActiveExamSession,
} from './utils/examSessionStore';
import { validateExamUrl } from './utils/urlValidator';

export default function App() {
  const shouldReduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<AppTab>('ujian');
  const [settings, setSettings] = useState<ExamSettings>(() => {
    ensureHistoryCycleAnchor();
    return loadSettings();
  });
  const [historyRecords, setHistoryRecords] = useState<ExamHistoryRecord[]>(() =>
    loadHistory()
  );

  const [urlInput, setUrlInput] = useState<string>(() => getDraftExamUrl());
  const urlInputRef = useRef<string>(urlInput);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [pendingExamPayload, setPendingExamPayload] = useState<{
    sessionTitle: string;
    targetUrl: string;
  } | null>(null);
  const [accessibilityReady, setAccessibilityReady] = useState<boolean>(
    () => getDeviceSecurityReadiness().accessibilityReady
  );
  const [accessibilityWebNotice, setAccessibilityWebNotice] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(() => {
    const stored = getActiveExamSession();
    if (!stored) return null;
    return {
      id: `exam_${stored.startedAt}_restored`,
      sessionTitle: stored.examName,
      targetUrl: stored.url,
      startedAtMs: stored.startedAt,
      unauthorizedExitAttempts: 0,
      statusBarOrScreenExitAttempts: 0,
    };
  });
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  const [sessionAlert, setSessionAlert] = useState<{
    type: 'warning' | 'success';
    text: string;
  } | null>(null);

  const baselineViewportRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  });

  const liquidDockRef = useRef<HTMLDivElement | null>(null);
  const scrubStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    moved: boolean;
  }>({ active: false, pointerId: null, startX: 0, moved: false });
  const [isScrubbingNav, setIsScrubbingNav] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  const t = TRANSLATIONS[settings.language];

  const isLowSpecDevice = (() => {
    if (settings.lowSpecMode === 'on') return true;
    if (settings.lowSpecMode === 'off') return false;
    if (shouldReduceMotion) return true;
    if (typeof navigator === 'undefined') return false;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency ?? 8;
    const memoryGb = nav.deviceMemory ?? 8;
    return cores <= 4 || memoryGb <= 3;
  })();

  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'ujian', label: t.navExam, icon: Home },
    { id: 'riwayat', label: t.navHistory, icon: Clock },
    { id: 'pengaturan', label: t.navSettings, icon: SettingsIcon },
  ];

  // Lenis Smooth Scroll tersinkronisasi dengan GSAP ScrollTrigger saat di luar sesi ujian
  useEffect(() => {
    if (activeSession || shouldReduceMotion) {
      return;
    }

    ensureGsapPlugins();

    const lenis = new Lenis({
      duration: 0.58,
      easing: (x) => Math.min(1, 1.001 - Math.pow(2, -10 * x)),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
      prevent: (node) =>
        node instanceof HTMLElement &&
        (node.tagName === 'INPUT' ||
          node.tagName === 'TEXTAREA' ||
          Boolean(node.closest('.allow-input-select'))),
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTicker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTicker);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [activeSession, shouldReduceMotion]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isQrOpen || pendingExamPayload !== null) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isQrOpen, pendingExamPayload]);

  // Deteksi keyboard virtual berbasis tinggi viewport aktual sehingga navigasi bawah selalu kembali stabil
  useEffect(() => {
    if (activeSession) {
      setIsKeyboardOpen(false);
      return;
    }

    const syncKeyboardState = () => {
      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        setIsKeyboardOpen(false);
        return;
      }

      const activeEl = document.activeElement as HTMLElement | null;
      const isEditableFocused = Boolean(
        activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.isContentEditable)
      );

      const currentHeight = window.visualViewport?.height ?? window.innerHeight;
      if (Math.abs(window.innerWidth - baselineViewportRef.current.width) > 40) {
        baselineViewportRef.current = {
          width: window.innerWidth,
          height: currentHeight,
        };
      } else if (currentHeight > baselineViewportRef.current.height) {
        baselineViewportRef.current.height = currentHeight;
      }

      const viewportShrunk = currentHeight < baselineViewportRef.current.height * 0.78;
      setIsKeyboardOpen(isEditableFocused && viewportShrunk);
    };

    let focusTimers: number[] = [];
    const onFocusCheck = () => {
      focusTimers.forEach((id) => window.clearTimeout(id));
      focusTimers = [
        window.setTimeout(syncKeyboardState, 180),
        window.setTimeout(syncKeyboardState, 360),
      ];
    };

    syncKeyboardState();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncKeyboardState);
    window.addEventListener('resize', syncKeyboardState);
    document.addEventListener('focusin', onFocusCheck);
    document.addEventListener('focusout', onFocusCheck);

    return () => {
      focusTimers.forEach((id) => window.clearTimeout(id));
      vv?.removeEventListener('resize', syncKeyboardState);
      window.removeEventListener('resize', syncKeyboardState);
      document.removeEventListener('focusin', onFocusCheck);
      document.removeEventListener('focusout', onFocusCheck);
    };
  }, [activeSession, activeTab]);

  useEffect(() => {
    if (activeSession || shouldReduceMotion) return;
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [activeSession, activeTab, shouldReduceMotion]);

  const activeTabIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeTab)
  );

  const updateLiquidScrubX = useCallback((clientX: number): number => {
    const pill = liquidDockRef.current;
    if (!pill) return 0;
    const rect = pill.getBoundingClientRect();
    const innerLeft = rect.left + 6;
    const innerWidth = Math.max(1, rect.width - 12);
    const gliderWidth = innerWidth / 3;
    const rawX = clientX - innerLeft - gliderWidth / 2;
    const clampedX = Math.max(0, Math.min(innerWidth - gliderWidth, rawX));
    pill.style.setProperty('--drag-x', `${clampedX}px`);
    return Math.min(2, Math.max(0, Math.floor(((clientX - innerLeft) / innerWidth) * 3)));
  }, []);

  const handleNavPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      scrubStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        moved: false,
      };
      updateLiquidScrubX(e.clientX);
      setIsScrubbingNav(true);
    },
    [updateLiquidScrubX]
  );

  const handleNavPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const state = scrubStateRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;
      if (!state.moved && Math.abs(e.clientX - state.startX) > 4) {
        state.moved = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Abaikan jika browser membatasi pointer capture
        }
      }
      updateLiquidScrubX(e.clientX);
    },
    [updateLiquidScrubX]
  );

  const handleNavPointerEnd = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, shouldSelectOnDrag: boolean) => {
      const state = scrubStateRef.current;
      if (!state.active || state.pointerId !== e.pointerId) return;
      const targetIdx = updateLiquidScrubX(e.clientX);
      const didMove = state.moved;
      scrubStateRef.current = {
        active: false,
        pointerId: null,
        startX: 0,
        moved: false,
      };
      setIsScrubbingNav(false);
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Abaikan jika sudah terlepas
      }
      if (shouldSelectOnDrag && didMove) {
        const nextItem = navItems[targetIdx];
        if (nextItem) {
          setActiveTab(nextItem.id);
          window.getSelection()?.removeAllRanges();
          lenisRef.current?.scrollTo(0, { immediate: true });
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    },
    [navItems, updateLiquidScrubX]
  );

  // Blokir seleksi teks, menu konteks, salin, potong, dan seret di seluruh wadah aplikasi non-ujian
  // (tetap izinkan mengetik & tempel di kolom input sebelum ujian dimulai)
  useEffect(() => {
    if (activeSession) return;

    const blockSelectionAndCopy = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const isEditableField = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            Boolean(target.closest('.allow-input-select')))
      );

      if (isEditableField) {
        if (e.type === 'copy' || e.type === 'cut') {
          e.preventDefault();
        }
        return;
      }

      e.preventDefault();
    };

    document.addEventListener('contextmenu', blockSelectionAndCopy, true);
    document.addEventListener('copy', blockSelectionAndCopy, true);
    document.addEventListener('cut', blockSelectionAndCopy, true);
    document.addEventListener('selectstart', blockSelectionAndCopy, true);
    document.addEventListener('dragstart', blockSelectionAndCopy, true);

    return () => {
      document.removeEventListener('contextmenu', blockSelectionAndCopy, true);
      document.removeEventListener('copy', blockSelectionAndCopy, true);
      document.removeEventListener('cut', blockSelectionAndCopy, true);
      document.removeEventListener('selectstart', blockSelectionAndCopy, true);
      document.removeEventListener('dragstart', blockSelectionAndCopy, true);
    };
  }, [activeSession]);

  const handleSelectTab = useCallback((nextTab: AppTab) => {
    setActiveTab(nextTab);
    window.getSelection()?.removeAllRanges();
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleUpdateSettings = useCallback((next: ExamSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleChangeUrlInput = useCallback((nextValue: string) => {
    urlInputRef.current = nextValue;
    saveDraftExamUrl(nextValue);
    setUrlInput(nextValue);
  }, []);

  const handleStartExam = useCallback(
    (payload: { sessionTitle: string; targetUrl: string; startedAtMs?: number }) => {
      setSessionAlert(null);
      setIsKeyboardOpen(false);
      window.getSelection()?.removeAllRanges();
      const stored = startActiveExamSession(payload.targetUrl, payload.sessionTitle);
      setActiveSession({
        id: `exam_${stored.startedAt}_${Math.random().toString(36).slice(2, 7)}`,
        sessionTitle: stored.examName,
        targetUrl: stored.url,
        startedAtMs: payload.startedAtMs ?? stored.startedAt,
        unauthorizedExitAttempts: 0,
        statusBarOrScreenExitAttempts: 0,
      });
    },
    []
  );

  const handleRequestExamConsent = useCallback(
    (payload: { sessionTitle: string; targetUrl: string }) => {
      setSessionAlert(null);
      setIsKeyboardOpen(false);
      urlInputRef.current = payload.targetUrl;
      saveDraftExamUrl(payload.targetUrl);
      setAccessibilityWebNotice(null);
      setAccessibilityReady(getDeviceSecurityReadiness().accessibilityReady);
      setPendingExamPayload(payload);
    },
    []
  );

  const handleOpenAccessibilityFromModal = useCallback(() => {
    const opened = openAndroidAccessibilitySettings();
    if (!opened) {
      setAccessibilityWebNotice(t.accessibilityWebNotice);
      return;
    }
    setAccessibilityWebNotice(null);
    window.setTimeout(() => {
      setAccessibilityReady(getDeviceSecurityReadiness().accessibilityReady);
    }, 600);
  }, [t.accessibilityWebNotice]);

  const handleConfirmExamConsent = useCallback(() => {
    const candidateRaw =
      pendingExamPayload?.targetUrl?.trim() ||
      urlInput.trim() ||
      urlInputRef.current.trim() ||
      getDraftExamUrl().trim();
    const sessionTitle =
      pendingExamPayload?.sessionTitle?.trim() || settings.defaultSessionTitle;

    const check = validateExamUrl(candidateRaw, t);
    if (!check.isValid) {
      setPendingExamPayload(null);
      setSessionAlert({
        type: 'warning',
        text: check.error || t.urlInvalidError,
      });
      return;
    }

    if (isUrlSessionCompleted(check.normalizedUrl)) {
      setPendingExamPayload(null);
      setSessionAlert({
        type: 'warning',
        text: t.sessionLockedCompletedError,
      });
      return;
    }

    setPendingExamPayload(null);
    setAccessibilityWebNotice(null);
    examAlarmAudio.primeAudio();
    handleStartExam({
      sessionTitle,
      targetUrl: check.normalizedUrl,
    });
  }, [
    handleStartExam,
    pendingExamPayload,
    settings.defaultSessionTitle,
    t,
    urlInput,
  ]);

  const handleQrDetected = useCallback(
    (decodedText: string) => {
      setIsQrOpen(false);
      const check = validateExamUrl(decodedText, t);
      if (!check.isValid) {
        handleChangeUrlInput(decodedText);
        setSessionAlert({
          type: 'warning',
          text: check.error || t.urlInvalidError,
        });
        return;
      }

      if (isUrlSessionCompleted(check.normalizedUrl)) {
        clearCompletedExamSession();
        handleChangeUrlInput('');
        setSessionAlert({
          type: 'warning',
          text: t.sessionLockedCompletedError,
        });
        return;
      }

      handleChangeUrlInput(decodedText);
      handleRequestExamConsent({
        sessionTitle: settings.defaultSessionTitle,
        targetUrl: check.normalizedUrl,
      });
    },
    [
      handleChangeUrlInput,
      handleRequestExamConsent,
      settings.defaultSessionTitle,
      t,
    ]
  );

  // Auto-hapus link soal setelah siswa menekan Selesai, simpan ke Histori status Selesai, dan kembali ke Beranda
  const handleFinishNormal = useCallback(
    (record: ExamHistoryRecord) => {
      examAlarmAudio.stopAlarm();
      window.getSelection()?.removeAllRanges();
      if (activeSession?.targetUrl) {
        markUrlSessionCompleted(activeSession.targetUrl);
      }
      const updated = appendHistoryRecord(record);
      setHistoryRecords(updated);
      clearCompletedExamSession();
      setActiveSession(null);
      handleChangeUrlInput('');
      setActiveTab('ujian');
      lenisRef.current?.scrollTo(0, { immediate: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
      setSessionAlert({
        type: 'success',
        text: t.sessionEndedNormal,
      });
    },
    [activeSession?.targetUrl, handleChangeUrlInput, t.sessionEndedNormal]
  );

  // Catat pelanggaran selama sesi aktif tanpa menghapus draf/sesi sampai sesi benar-benar berakhir
  const handleRecordViolation = useCallback(
    (record: ExamHistoryRecord) => {
      if (activeSession?.targetUrl) {
        markUrlSessionCompleted(activeSession.targetUrl);
      }
      const updated = appendHistoryRecord(record);
      setHistoryRecords(updated);
    },
    [activeSession?.targetUrl]
  );

  const handleCompleteAfterViolation = useCallback(() => {
    examAlarmAudio.stopAlarm();
    window.getSelection()?.removeAllRanges();
    if (activeSession?.targetUrl) {
      markUrlSessionCompleted(activeSession.targetUrl);
    }
    clearCompletedExamSession();
    setActiveSession(null);
    handleChangeUrlInput('');
    setActiveTab('riwayat');
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
    setSessionAlert({
      type: 'warning',
      text: t.severeViolationLogged,
    });
  }, [activeSession?.targetUrl, handleChangeUrlInput, t.severeViolationLogged]);

  const handleClearHistory = useCallback(() => {
    const res = clearHistoryIfUnlocked();
    if (res.cleared) {
      setHistoryRecords([]);
    }
  }, []);

  return (
    <div
      data-ui-style={settings.uiStyle}
      data-palette={settings.colorPalette}
      data-accent={settings.colorPalette}
      className={`app-shell exam-no-select min-h-[100dvh] flex flex-col relative overflow-x-clip ${
        settings.uiStyle === 'liquid_glass'
          ? 'ui-style-glass'
          : settings.uiStyle === 'standard'
          ? 'ui-style-plain'
          : ''
      } ${isLowSpecDevice ? 'low-spec-mode' : ''}`}
    >
      {settings.uiStyle === 'liquid_glass' && !isLowSpecDevice && <LiquidRefractionDefs />}

      {/* Lapisan cahaya latar GPU-friendly khusus mode Liquid Glass (tanpa filter blur berat) */}
      <div
        className="liquid-orbs pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-24 -left-24 w-[440px] h-[440px] rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--orb-1) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-1/4 -right-24 w-[400px] h-[400px] rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--orb-2) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-24 left-1/4 w-[460px] h-[460px] rounded-full"
          style={{
            background: 'radial-gradient(circle, var(--orb-3) 0%, transparent 70%)',
          }}
        />
      </div>

      {activeSession ? (
        <ExamSessionView
          session={activeSession}
          settings={settings}
          t={t}
          onFinishNormal={handleFinishNormal}
          onRecordViolation={handleRecordViolation}
          onCompleteAfterViolation={handleCompleteAfterViolation}
        />
      ) : (
        <>
          <TopStatusBar title={t.appName} t={t} isExamActive={false} />

          <main
            className={`app-scroll-content flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 ${
              isKeyboardOpen ? 'pb-6' : 'pb-32'
            } md:pb-12`}
          >
            <nav
              aria-label="Navigasi Utama"
              className="hidden md:flex items-center justify-center gap-2.5 mb-7"
            >
              <div
                data-active-index={activeTabIndex}
                className={`app-surface v119-nav-pill ${
                  settings.uiStyle === 'liquid_glass'
                    ? 'liquid-glass-surface liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass !rounded-full'
                    : ''
                } gap-1 p-1.5`}
              >
                <span
                  data-glass-layer="bg"
                  aria-hidden="true"
                  className="v119-nav-glider v119-desktop-glider"
                />
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const isLiquid = settings.uiStyle === 'liquid_glass';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`relative min-h-[38px] px-5 ${
                        isLiquid ? 'rounded-full' : 'rounded-lg'
                      } text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-[var(--accent-ink-strong)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                onClick={() => setIsQrOpen(true)}
                aria-label={t.scanShortcutLabel}
                title={t.scanShortcutLabel}
                className={`app-surface btn-press min-h-[48px] px-4 ${
                  settings.uiStyle === 'liquid_glass'
                    ? 'liquid-glass-surface liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass !rounded-full'
                    : 'rounded-xl'
                } text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <QrCode className="w-4 h-4 shrink-0" />
                <span>{t.scanShortcutLabel}</span>
              </motion.button>
            </nav>

            <AnimatePresence>
              {sessionAlert && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
                  className={`max-w-5xl mx-auto mb-5 rounded-xl px-4 py-3 border flex items-center justify-between gap-3 text-xs sm:text-sm ${
                    sessionAlert.type === 'warning'
                      ? 'bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger-text)]'
                      : 'app-glass-callout-accent text-[var(--accent-ink-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {sessionAlert.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-[var(--danger-text)] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    )}
                    <span className="font-medium">{sessionAlert.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSessionAlert(null)}
                    className="text-xs font-semibold underline shrink-0 cursor-pointer"
                  >
                    {t.closeBtn}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="tab-stage">
              <section
                aria-hidden={activeTab !== 'ujian'}
                className={`tab-view ${activeTab === 'ujian' ? 'is-active' : ''}`}
              >
                <HomePortalView
                  settings={settings}
                  t={t}
                  onStartExam={handleRequestExamConsent}
                  onOpenQrScanner={() => setIsQrOpen(true)}
                  urlInput={urlInput}
                  urlRef={urlInputRef}
                  onChangeUrlInput={handleChangeUrlInput}
                />
              </section>

              <section
                aria-hidden={activeTab !== 'riwayat'}
                className={`tab-view ${activeTab === 'riwayat' ? 'is-active' : ''}`}
              >
                <HistoryView
                  records={historyRecords}
                  language={settings.language}
                  t={t}
                  isLiquid={settings.uiStyle === 'liquid_glass'}
                  onClearHistory={handleClearHistory}
                />
              </section>

              <section
                aria-hidden={activeTab !== 'pengaturan'}
                className={`tab-view ${activeTab === 'pengaturan' ? 'is-active' : ''}`}
              >
                <SettingsView
                  settings={settings}
                  t={t}
                  onUpdateSettings={handleUpdateSettings}
                />
              </section>
            </div>

            <PageWatermark />
          </main>

          {/* Bottom Nav Bar: Kapsul Mengambang di Liquid Glass vs Docked Rapi di Style Lainnya + Pintasan Scan QR */}
          {!isKeyboardOpen &&
            (settings.uiStyle === 'liquid_glass' ? (
              <nav
                aria-label="Navigasi Bawah"
                className="bottom-dock-fixed flex md:hidden"
              >
                <div
                  ref={liquidDockRef}
                  data-active-index={activeTabIndex}
                  onPointerDown={handleNavPointerDown}
                  onPointerMove={handleNavPointerMove}
                  onPointerUp={(e) => handleNavPointerEnd(e, true)}
                  onPointerCancel={(e) => handleNavPointerEnd(e, false)}
                  className={`liquid-dock liquid-nav-pill v119-nav-pill liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass ${
                    isScrubbingNav ? 'is-scrubbing' : ''
                  }`}
                >
                  <span
                    data-glass-layer="bg"
                    aria-hidden="true"
                    className="liquid-lens-glider v119-nav-glider"
                  />
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className={`liquid-tab cursor-pointer ${
                          active
                            ? 'text-[var(--accent-ink-strong)]'
                            : 'text-[var(--text-primary)]/80 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="inline-flex items-center justify-center">
                          <Icon
                            className="w-[18px] h-[18px]"
                            strokeWidth={active ? 2.25 : 1.85}
                          />
                        </span>
                        <span className="text-[10.5px] font-semibold tracking-tight whitespace-nowrap">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <motion.button
                  type="button"
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                  onClick={() => setIsQrOpen(true)}
                  aria-label={t.scanShortcutLabel}
                  title={t.scanShortcutLabel}
                  className="liquid-scan-btn liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass cursor-pointer"
                >
                  <QrCode className="w-5 h-5 relative z-10" strokeWidth={2} />
                </motion.button>
              </nav>
            ) : (
              <nav
                aria-label="Navigasi Bawah"
                className="bottom-nav--standard fixed-bottom-nav app-bottombar md:hidden"
              >
                <div className="max-w-lg mx-auto w-full flex items-center gap-2">
                  <div
                    data-active-index={activeTabIndex}
                    className="flex-1 v119-nav-pill gap-1 p-1"
                  >
                    <span
                      aria-hidden="true"
                      className="v119-nav-glider v119-standard-glider"
                    />
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectTab(item.id)}
                          className={`btn-press min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                            active
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          <Icon
                            className="w-[18px] h-[18px]"
                            strokeWidth={active ? 2.25 : 1.75}
                          />
                          <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsQrOpen(true)}
                    aria-label={t.scanShortcutLabel}
                    title={t.scanShortcutLabel}
                    className="bottom-nav__scan--standard app-btn-secondary btn-press cursor-pointer"
                  >
                    <QrCode className="w-[18px] h-[18px] text-[var(--accent-primary)] shrink-0" />
                    <span className="text-[11px] font-semibold whitespace-nowrap">QR</span>
                  </button>
                </div>
              </nav>
            ))}

          <QrScannerModal
            isOpen={isQrOpen}
            t={t}
            onDetectedUrl={handleQrDetected}
            onClose={() => setIsQrOpen(false)}
          />

          <ExamConsentModal
            open={pendingExamPayload !== null}
            t={t}
            onClose={() => setPendingExamPayload(null)}
            onConfirmStart={handleConfirmExamConsent}
            onOpenAccessibilitySettings={handleOpenAccessibilityFromModal}
            accessibilityReady={accessibilityReady}
            accessibilityWebNotice={accessibilityWebNotice}
          />
        </>
      )}
    </div>
  );
}
