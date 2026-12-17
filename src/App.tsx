import { useCallback, useEffect, useRef, useState } from 'react';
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
import { FixedBottomNav, MainTabKey } from './components/FixedBottomNav';
import { HistoryView } from './components/HistoryView';
import { HomePortalView } from './components/HomePortalView';
import { LiquidRefractionDefs } from './components/LiquidRefractionDefs';
import { QrScannerModal } from './components/QrScannerModal';
import { SettingsView } from './components/SettingsView';
import { TopStatusBar } from './components/TopStatusBar';
import { useBidirectionalScrollFade } from './hooks/useBidirectionalScrollFade';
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
  persistActiveExamSession,
  saveDraftExamUrl,
  startActiveExamSession,
} from './utils/examSessionStore';
import { syncDocumentUiAttributes } from './utils/examMasterFix';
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

  // Sinkronkan atribut gaya, mode siang/malam, aksen, suhu warna Warm/Dingin, dan mode performa ke root dokumen
  useEffect(() => {
    syncDocumentUiAttributes({
      uiStyle: settings.uiStyle,
      dayPeriod: settings.dayPeriod,
      palette: settings.colorPalette,
      temperature: settings.toneTemperature ?? 'neutral',
      toneBalance: settings.toneBalance ?? 0,
      lowSpec: isLowSpecDevice,
    });
  }, [
    isLowSpecDevice,
    settings.colorPalette,
    settings.dayPeriod,
    settings.toneBalance,
    settings.toneTemperature,
    settings.uiStyle,
  ]);

  // Animasi gulir dua arah: fade-in saat scroll ke bawah, fade-out pelan saat scroll ke atas
  useBidirectionalScrollFade([activeTab, Boolean(activeSession)]);

  // Pastikan sesi ujian yang sedang berjalan selalu tersimpan cadangannya di storage
  useEffect(() => {
    if (!activeSession?.targetUrl) return;
    persistActiveExamSession({
      url: activeSession.targetUrl,
      examName: activeSession.sessionTitle,
      startedAt: activeSession.startedAtMs,
    });
  }, [activeSession]);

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

  // Deteksi instan saat input/textarea aktif atau keyboard virtual membuka sehingga bar bawah langsung sembunyi
  useEffect(() => {
    if (activeSession) {
      setIsKeyboardOpen(false);
      return;
    }

    const isEditableElement = (el: Element | null): boolean => {
      if (!el || !(el instanceof HTMLElement)) return false;
      return (
        el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.tagName === 'SELECT' ||
        el.isContentEditable
      );
    };

    let blurTimerId: number | null = null;

    const syncKeyboardState = () => {
      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        setIsKeyboardOpen(false);
        return;
      }

      const activeEditable = isEditableElement(document.activeElement);
      const currentHeight = window.visualViewport?.height ?? window.innerHeight;

      if (Math.abs(window.innerWidth - baselineViewportRef.current.width) > 40) {
        baselineViewportRef.current = {
          width: window.innerWidth,
          height: currentHeight,
        };
      } else if (!activeEditable && currentHeight > baselineViewportRef.current.height) {
        baselineViewportRef.current.height = currentHeight;
      }

      const viewportShrunk = currentHeight < baselineViewportRef.current.height * 0.84;
      setIsKeyboardOpen(activeEditable || viewportShrunk);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (blurTimerId !== null) {
        window.clearTimeout(blurTimerId);
        blurTimerId = null;
      }
      if (window.innerWidth < 768 && isEditableElement(e.target as Element | null)) {
        setIsKeyboardOpen(true);
      }
    };

    const onFocusOut = () => {
      if (blurTimerId !== null) {
        window.clearTimeout(blurTimerId);
      }
      blurTimerId = window.setTimeout(() => {
        blurTimerId = null;
        syncKeyboardState();
      }, 100);
    };

    syncKeyboardState();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncKeyboardState);
    window.addEventListener('resize', syncKeyboardState);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);

    return () => {
      if (blurTimerId !== null) {
        window.clearTimeout(blurTimerId);
      }
      vv?.removeEventListener('resize', syncKeyboardState);
      window.removeEventListener('resize', syncKeyboardState);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
    };
  }, [activeSession, activeTab]);

  useEffect(() => {
    if (activeSession || shouldReduceMotion || isLowSpecDevice) return;
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [activeSession, activeTab, isLowSpecDevice, shouldReduceMotion]);

  const activeTabIndex = Math.max(
    0,
    navItems.findIndex((item) => item.id === activeTab)
  );

  // Di Beranda, Histori, dan Pengaturan, seleksi teks, salin, screenshot, dan rekam layar diizinkan normal.
  // Pembatasan aktif penuh hanya saat sesi ujian berjalan (ExamSessionView + FLAG_SECURE Android).

  const handleSelectTab = useCallback((nextTab: AppTab) => {
    setActiveTab(nextTab);
    window.getSelection()?.removeAllRanges();
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleUpdateSettings = useCallback((next: ExamSettings) => {
    setSettings((prev) => {
      const merged: ExamSettings = {
        ...prev,
        ...next,
      };
      saveSettings(merged);
      return merged;
    });
  }, []);

  const handlePatchSettings = useCallback((patch: Partial<ExamSettings>) => {
    setSettings((prev) => {
      const merged: ExamSettings = {
        ...prev,
        ...patch,
      };
      saveSettings(merged);
      return merged;
    });
  }, []);

  const handleChangeUrlInput = useCallback((nextValue: string) => {
    urlInputRef.current = nextValue;
    saveDraftExamUrl(nextValue);
    setUrlInput(nextValue);
  }, []);

  const handleStartExam = useCallback(
    (payload: { sessionTitle: string; targetUrl: string; startedAtMs?: number }) => {
      examAlarmAudio.stopAlarm();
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
      data-theme={settings.dayPeriod}
      data-mode={settings.dayPeriod}
      data-lighting={settings.dayPeriod}
      data-day-period={settings.dayPeriod}
      data-day-mode={settings.dayPeriod}
      data-night-mode={settings.dayPeriod === 'malam' ? 'on' : 'off'}
      data-palette={settings.colorPalette}
      data-accent={settings.colorPalette}
      data-temp-preset={settings.toneTemperature ?? 'neutral'}
      data-tone-active={
        (settings.toneTemperature ?? 'neutral') !== 'neutral' || (settings.toneBalance ?? 0) !== 0
          ? 'on'
          : 'off'
      }
      className={`app-shell min-h-[100dvh] flex flex-col relative overflow-x-clip ${
        settings.dayPeriod === 'malam' ? 'theme-malam' : 'theme-siang'
      } ${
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
            className={`app-scroll-content v1110-page flex-1 w-full max-w-6xl mx-auto ${
              isKeyboardOpen ? '!pb-6' : 'app-main-with-dock'
            }`}
          >
            <nav
              aria-label="Navigasi Utama"
              className="hidden md:flex items-center justify-center gap-2.5 mb-7"
            >
              <div
                data-active-index={activeTabIndex}
                className={`app-surface v119-nav-pill exam-center-bar exam-tab-pill ${
                  settings.uiStyle === 'liquid_glass'
                    ? 'lg-ios-glass glass-clear-panel !rounded-full'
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
                    ? 'lg-ios-glass exam-qr-btn glass-clear-panel !rounded-full'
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
                  lowPerf={isLowSpecDevice}
                  isActiveTab={activeTab === 'ujian'}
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
                  lowPerf={isLowSpecDevice}
                  isActiveTab={activeTab === 'riwayat'}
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
                  lowPerf={isLowSpecDevice}
                  isActiveTab={activeTab === 'pengaturan'}
                  onUpdateSettings={handleUpdateSettings}
                  onPatchSettings={handlePatchSettings}
                />
              </section>
            </div>
          </main>

          {/* Bar Navigasi Bawah Tetap (Glider langsung ikuti tab aktif & sembunyi saat keyboard muncul) + Pintasan Scan QR Terpisah */}
          <FixedBottomNav
            activeTab={
              activeTab === 'ujian'
                ? 'beranda'
                : activeTab === 'riwayat'
                ? 'histori'
                : 'pengaturan'
            }
            onSelectTab={(nextKey: MainTabKey) => {
              const mapped: AppTab =
                nextKey === 'beranda'
                  ? 'ujian'
                  : nextKey === 'histori'
                  ? 'riwayat'
                  : 'pengaturan';
              handleSelectTab(mapped);
            }}
            onOpenQr={() => setIsQrOpen(true)}
            hiddenByKeyboard={isKeyboardOpen}
            uiStyle={settings.uiStyle}
            labels={{
              beranda: t.navExam,
              histori: t.navHistory,
              pengaturan: t.navSettings,
              scanQrAria: t.scanShortcutLabel,
            }}
          />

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
