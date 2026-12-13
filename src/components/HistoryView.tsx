import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Clock, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { ensureGsapPlugins, gsap, prefersReducedMotion, ScrollTrigger } from '../services/motionSetup';
import { getHistoryDeleteLockInfo } from '../services/storage';
import { AppLanguage, ExamHistoryRecord, HistoryDeleteLockInfo } from '../types/exam';
import { formatDuration } from '../utils/examSessionRules';

interface HistoryViewProps {
  records: ExamHistoryRecord[];
  language: AppLanguage;
  t: AppStrings;
  isLiquid?: boolean;
  onClearHistory: () => void;
}

function formatTimeClock(iso: string, lang: AppLanguage): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--:--';
  return d.toLocaleTimeString(lang === 'en' ? 'en-GB' : 'id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function formatDateReadable(msOrIso: number | string, lang: AppLanguage): string {
  const d = new Date(msOrIso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTimeFull(ms: number, lang: AppLanguage): string {
  const d = new Date(ms);
  return d.toLocaleString(lang === 'en' ? 'en-GB' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatDurationClock(totalSeconds: number): string {
  return formatDuration(totalSeconds);
}

function formatRemainingDeleteText(lockInfo: HistoryDeleteLockInfo, t: AppStrings): string {
  if (lockInfo.remainingDays >= 1) {
    if (lockInfo.remainingHours > 0) {
      return `${t.historyCanDeleteInPrefix} ${lockInfo.remainingDays} ${t.daysUnit} ${lockInfo.remainingHours} ${t.hoursUnit}`;
    }
    return `${t.historyCanDeleteInPrefix} ${lockInfo.remainingDays} ${t.daysUnit}`;
  }
  if (lockInfo.remainingHours >= 1) {
    if (lockInfo.remainingMinutes > 0) {
      return `${t.historyCanDeleteInPrefix} ${lockInfo.remainingHours} ${t.hoursUnit} ${lockInfo.remainingMinutes} ${t.minutesUnit}`;
    }
    return `${t.historyCanDeleteInPrefix} ${lockInfo.remainingHours} ${t.hoursUnit}`;
  }
  return `${t.historyCanDeleteInPrefix} ${Math.max(1, lockInfo.remainingMinutes)} ${t.minutesUnit}`;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  records,
  language,
  t,
  isLiquid = false,
  onClearHistory,
}) => {
  const [lockInfo, setLockInfo] = useState<HistoryDeleteLockInfo>(() =>
    getHistoryDeleteLockInfo()
  );
  const [clearFeedback, setClearFeedback] = useState<string | null>(null);
  const listScopeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLockInfo(getHistoryDeleteLockInfo());
    const interval = window.setInterval(() => {
      setLockInfo(getHistoryDeleteLockInfo());
    }, 15000);
    return () => window.clearInterval(interval);
  }, [records]);

  useLayoutEffect(() => {
    const scope = listScopeRef.current;
    if (!scope || records.length === 0 || prefersReducedMotion()) return;

    ensureGsapPlugins();
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.history-gsap-card', scope);
      if (cards.length === 0) return;

      gsap.set(cards, { opacity: 0.94, y: 8 });
      ScrollTrigger.batch(cards, {
        start: 'top 95%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.2,
            stagger: 0.035,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform,opacity',
          });
        },
      });
    }, listScopeRef);

    return () => ctx.revert();
  }, [records.length]);

  const reasonText = (reason: ExamHistoryRecord['terminationReason']): string => {
    switch (reason) {
      case 'floating_app':
        return t.reasonFloatingApp;
      case 'screen_exit':
        return t.reasonScreenExit;
      default:
        return t.reasonNormal;
    }
  };

  const handleAttemptClear = () => {
    const latest = getHistoryDeleteLockInfo();
    setLockInfo(latest);
    if (latest.isLocked) {
      setClearFeedback(`${t.historyUnlocksAt} ${formatDateTimeFull(latest.unlockAtMs, language)}.`);
      return;
    }
    onClearHistory();
    setLockInfo(getHistoryDeleteLockInfo());
    setClearFeedback(t.historyClearedMsg);
  };

  const syncedCountdownText = lockInfo.isLocked
    ? formatRemainingDeleteText(lockInfo, t)
    : t.historyDeleteBtn;

  return (
    <div className="max-w-4xl mx-auto pt-1 sm:pt-3 pb-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--divider-subtle)]">
        <div className="space-y-1">
          <h1 className="screen-heading text-[var(--text-primary)]">
            {t.historyTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">{t.historySubtitle}</p>
          {records.length > 0 && (
            <p className="text-xs font-mono tabular-nums text-[var(--text-muted)] pt-0.5">
              {records.length} {t.historySessionCountLabel}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 flex-wrap">
            {lockInfo.isLocked ? (
              <>
                <Lock className="w-3.5 h-3.5 text-[var(--warning-text)] shrink-0" />
                <span className="font-medium text-[var(--text-primary)]">
                  {syncedCountdownText}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatDateTimeFull(lockInfo.unlockAtMs, language)}
                </span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span className="font-medium text-[var(--accent-primary)]">
                  {t.historyUnlockedReady}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleAttemptClear}
            disabled={lockInfo.isLocked || records.length === 0}
            className={`btn-press action-secondary min-h-[40px] px-4 text-xs font-medium flex items-center justify-center gap-2 whitespace-nowrap ${
              lockInfo.isLocked || records.length === 0
                ? 'app-glass-chip text-[var(--text-muted)] cursor-not-allowed'
                : 'bg-[#a33b3b] hover:bg-[#8a2f2f] text-white cursor-pointer'
            }`}
          >
            {lockInfo.isLocked ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>{syncedCountdownText}</span>
          </button>
        </div>
      </div>

      {clearFeedback && (
        <div className="app-surface surface-card px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
          {clearFeedback}
        </div>
      )}

      {records.length === 0 ? (
        <div className="app-surface surface-card p-10 text-center">
          <Clock className="w-7 h-7 text-[var(--text-muted)] mx-auto mb-3" />
          <p className="text-base font-semibold text-[var(--text-primary)]">
            {t.historyEmptyTitle}
          </p>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-md mx-auto leading-relaxed">
            {t.historyEmptyDesc}
          </p>
        </div>
      ) : (
        <section
          ref={listScopeRef}
          className={`app-surface surface-card ${
            isLiquid ? 'liquid-lens-card liquid-video-glass' : ''
          } overflow-hidden divide-y divide-[var(--divider-subtle)]`}
        >
          {records.map((rec, index) => {
            const hasViolation =
              rec.unauthorizedExitAttempts > 0 ||
              rec.statusBarOrScreenExitAttempts > 0 ||
              rec.terminationReason !== 'normal';

            return (
              <article key={rec.id} className="history-gsap-card p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-3 border-b border-[var(--divider-subtle)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono tabular-nums font-semibold text-[var(--text-muted)] shrink-0">
                      {String(records.length - index).padStart(2, '0')}.
                    </span>
                    <h2 className="theme-heading text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                      {rec.sessionTitle}
                    </h2>
                  </div>

                  <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2 flex-wrap">
                    <span className="font-mono tabular-nums">
                      {formatDateReadable(rec.startedAt, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        rec.terminationReason !== 'normal'
                          ? 'text-[var(--danger-text)] font-semibold'
                          : hasViolation
                          ? 'text-[var(--warning-text)] font-semibold'
                          : 'text-[var(--accent-primary)] font-semibold'
                      }
                    >
                      {rec.status === 'Selesai' && rec.terminationReason === 'normal'
                        ? t.reasonNormal
                        : reasonText(rec.terminationReason)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 sm:gap-6">
                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)]">
                        {t.startTimeLabel}
                      </div>
                      <div className="text-xl sm:text-2xl font-mono tabular-nums font-semibold tracking-tight text-[var(--text-primary)]">
                        {formatTimeClock(rec.startedAt, language)}
                      </div>
                    </div>

                    <ArrowRight className="w-4 h-4 text-[var(--text-muted)] mt-3 shrink-0" />

                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)]">
                        {t.endTimeLabel}
                      </div>
                      <div className="text-xl sm:text-2xl font-mono tabular-nums font-semibold tracking-tight text-[var(--text-primary)]">
                        {formatTimeClock(rec.endedAt, language)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-[var(--divider-subtle)]">
                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)]">
                        {t.durationLabel}
                      </div>
                      <div className="text-sm font-mono tabular-nums font-semibold text-[var(--accent-primary)]">
                        {formatDurationClock(rec.durationSeconds)}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)]">
                        {t.unauthorizedExitLabel}
                      </div>
                      <div
                        className={`text-sm font-mono tabular-nums font-semibold ${
                          rec.unauthorizedExitAttempts > 0
                            ? 'text-[var(--danger-text)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {rec.unauthorizedExitAttempts} {t.timesUnit}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-[var(--text-muted)]">
                        {t.statusBarAttemptsLabel}
                      </div>
                      <div
                        className={`text-sm font-mono tabular-nums font-semibold ${
                          rec.statusBarOrScreenExitAttempts > 0
                            ? 'text-[var(--warning-text)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {rec.statusBarOrScreenExitAttempts} {t.timesUnit}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
