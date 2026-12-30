import React from 'react';
import { Battery, BatteryCharging, Lock, ShieldCheck } from 'lucide-react';
import { useDeviceClockAndBattery } from '../hooks/useDeviceClockAndBattery';
import { getNativeCutoutTopInsetPx } from '../services/androidBridge';
import { FinishExamActionButton } from './FinishExamActionButton';

interface ExamTopBarStatusProps {
  title: string;
  finishLabel?: string;
  isAlarmActive?: boolean;
  onFinish: () => void;
}

export const ExamTopBarStatus: React.FC<ExamTopBarStatusProps> = ({
  title,
  finishLabel = 'Selesai',
  isAlarmActive = false,
  onFinish,
}) => {
  const { clockText, batteryPercent, isCharging } = useDeviceClockAndBattery();
  const cutoutPx = getNativeCutoutTopInsetPx();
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
      className="app-top-status-bar v1110-top-bar top-bar app-topbar exam-top-bar exam-top-header v1110-top-blur-bar safe-top-bar top-status-header sticky top-0 z-[9999] pointer-events-auto w-full"
      style={{ paddingTop: topSafePadding }}
    >
      <div className="exam-top-bar__inner">
        <div className="exam-top-bar__title flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              isAlarmActive
                ? 'text-[var(--danger-text)]'
                : 'text-[var(--accent-primary)]'
            }`}
          />
          <span className="topbar-primary-text theme-heading text-xs sm:text-sm font-semibold tracking-tight truncate min-w-0">
            {title}
          </span>
        </div>

        <div className="exam-top-bar__actions flex items-center gap-1.5 sm:gap-2.5 shrink-0 text-[11px] sm:text-xs tabular-nums">
          <span
            className="topbar-primary-text font-mono font-semibold whitespace-nowrap"
            aria-label={`Jam perangkat ${clockText}`}
          >
            {clockText}
          </span>

          {batteryPercent !== null && (
            <span
              className="topbar-secondary-text inline-flex items-center gap-0.5 sm:gap-1 font-mono whitespace-nowrap"
              aria-label={`Baterai ${batteryPercent}%${isCharging ? ' sedang mengisi' : ''}`}
            >
              {isCharging ? (
                <BatteryCharging className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              ) : (
                <Battery
                  className={`w-3.5 h-3.5 shrink-0 ${
                    batteryPercent <= 20
                      ? 'text-[var(--danger-text)]'
                      : 'topbar-secondary-text'
                  }`}
                />
              )}
              <span>
                {batteryPercent}%{isCharging ? '+' : ''}
              </span>
            </span>
          )}

          {/* Gembok murni pajangan: tidak bisa ditekan & tidak memicu layar hitam */}
          <span
            aria-hidden="true"
            className="topbar-secondary-text inline-flex items-center justify-center opacity-70 shrink-0"
            style={{
              pointerEvents: 'none',
              userSelect: 'none',
              cursor: 'default',
            }}
          >
            <Lock className="w-3.5 h-3.5" />
          </span>

          <div className="selesai-top-layer shrink-0">
            <FinishExamActionButton
              onFinishExam={onFinish}
              label={finishLabel}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
