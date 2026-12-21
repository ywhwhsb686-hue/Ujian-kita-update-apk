import React, { useEffect, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Lock,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { getNativeCutoutTopInsetPx, readBatteryStatus } from '../services/androidBridge';
import { BatteryStatusState } from '../types/exam';
import { FinishExamActionButton } from './FinishExamActionButton';

interface TopStatusBarProps {
  title: string;
  t: AppStrings;
  isExamActive: boolean;
  elapsedSeconds?: number;
  isAlarmActive?: boolean;
  onPanicLock?: () => void;
  onRequestExit?: () => void;
}

function formatClock(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatDurationCompact(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  title,
  t,
  isExamActive,
  elapsedSeconds = 0,
  isAlarmActive = false,
  onPanicLock,
  onRequestExit,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [battery, setBattery] = useState<BatteryStatusState>({
    levelPercent: 86,
    charging: false,
    source: 'simulated_fallback',
  });
  const [cutoutPx, setCutoutPx] = useState<number>(() => getNativeCutoutTopInsetPx());

  useEffect(() => {
    if (isExamActive) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [isExamActive]);

  useEffect(() => {
    if (isExamActive) {
      setIsScrolled(false);
      return;
    }

    let rafId: number | null = null;
    const syncScroll = () => {
      rafId = null;
      const scrolledNow = window.scrollY > 8;
      setIsScrolled((prev) => (prev !== scrolledNow ? scrolledNow : prev));
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isExamActive]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    setCutoutPx(getNativeCutoutTopInsetPx());
    let mounted = true;
    const updateBattery = async () => {
      const next = await readBatteryStatus();
      if (mounted) setBattery(next);
    };
    updateBattery();
    const interval = window.setInterval(updateBattery, 15000);
    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const batteryLabel =
    battery.source === 'simulated_fallback'
      ? `${battery.levelPercent}% (${t.batterySimSuffix})`
      : `${battery.levelPercent}%`;

  const cutoutCssPx =
    cutoutPx > 0
      ? Math.min(
          48,
          Math.max(
            4,
            Math.round(cutoutPx / (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)) + 2
          )
        )
      : 0;

  const topSafePadding =
    cutoutCssPx > 0
      ? `max(12px, calc(max(env(safe-area-inset-top, 0px), ${cutoutCssPx}px) + 8px))`
      : 'max(12px, calc(env(safe-area-inset-top, 0px) + 8px))';

  return (
    <header
      className={`app-top-status-bar v1110-top-bar top-bar app-topbar exam-top-bar exam-top-header v1110-top-blur-bar safe-top-bar top-status-header sticky top-0 ${
        isExamActive ? 'z-[9999] pointer-events-auto' : 'z-[60]'
      } w-full ${
        isScrolled ? 'shadow-[0_6px_20px_-10px_rgba(20,32,28,0.18)]' : ''
      }`}
      style={{
        paddingTop: topSafePadding,
        paddingLeft: isExamActive ? undefined : 'env(safe-area-inset-left, 0px)',
        paddingRight: isExamActive ? undefined : 'env(safe-area-inset-right, 0px)',
      }}
    >
      <div
        className={
          isExamActive
            ? 'exam-top-bar__inner'
            : 'max-w-6xl mx-auto px-3.5 sm:px-6 min-h-12 py-1.5 flex items-center justify-between gap-2.5 sm:gap-3'
        }
      >
        <div className="exam-top-bar__title flex items-center gap-2 min-w-0 flex-1">
          {isExamActive ? (
            <ShieldCheck
              className={`w-4 h-4 shrink-0 transition-colors ${
                isAlarmActive
                  ? 'text-[var(--danger-text)]'
                  : 'text-[var(--accent-primary)]'
              }`}
            />
          ) : (
            <div className="w-7 h-7 rounded-[22%] overflow-hidden shrink-0 border border-black/10 shadow-xs bg-[#27549D]">
              <img
                src="/assets/app-icon.png"
                alt={t.appName}
                draggable={false}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <span
            className="topbar-primary-text theme-heading text-xs sm:text-sm font-semibold tracking-tight truncate min-w-0"
          >
            {title}
          </span>
          {isExamActive && (
            <span className="topbar-secondary-text hidden md:inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0">
              <span aria-hidden="true">·</span>
              <span className="topbar-primary-text font-mono tabular-nums font-medium">
                {formatDurationCompact(elapsedSeconds)}
              </span>
            </span>
          )}
        </div>

        <div className="exam-top-bar__actions flex items-center gap-2 sm:gap-3 shrink-0">
          {!isExamActive && (
            <div className="system-clock-battery status-bar-time-battery flex items-center gap-2 sm:gap-3">
              <span className="topbar-primary-text text-xs sm:text-sm font-mono tabular-nums font-semibold whitespace-nowrap">
                {formatClock(now)}
              </span>

              <span className="topbar-secondary-text select-none opacity-60" aria-hidden="true">
                ·
              </span>

              <div className="topbar-secondary-text flex items-center gap-1 sm:gap-1.5 text-xs font-mono tabular-nums whitespace-nowrap">
                {battery.charging ? (
                  <BatteryCharging className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                ) : (
                  <Battery
                    className={`w-4 h-4 shrink-0 ${
                      battery.levelPercent <= 20
                        ? 'text-[var(--danger-text)]'
                        : 'topbar-secondary-text'
                    }`}
                  />
                )}
                <span>{batteryLabel}</span>
              </div>

              <div className="topbar-secondary-text hidden sm:flex items-center gap-1 text-xs whitespace-nowrap">
                {isOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[var(--danger-text)] shrink-0" />
                )}
                <span>{isOnline ? t.online : t.offline}</span>
              </div>
            </div>
          )}

          {isExamActive && (
            <div className="selesai-top-layer flex items-center gap-1.5 pl-2 border-l border-[var(--divider-subtle)]">
              {onPanicLock && (
                <button
                  type="button"
                  onClick={onPanicLock}
                  aria-label={t.panicLockBtn}
                  title={t.panicLockBtn}
                  className="app-btn-secondary btn-press min-w-[36px] min-h-[36px] px-2.5 sm:px-3 rounded-xl text-[var(--warning-text)] text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t.panicLockBtn}</span>
                </button>
              )}
              {onRequestExit && (
                <FinishExamActionButton
                  onFinishExam={onRequestExit}
                  label={t.exitBtn}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
