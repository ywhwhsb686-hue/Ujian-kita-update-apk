import React, { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { ExamSettings } from '../types/exam';
import { getTimeGreeting } from '../utils/greetingAndText';
import { ExamStartForm } from './ExamStartForm';

interface HomePortalViewProps {
  settings: ExamSettings;
  t: AppStrings;
  onStartExam: (payload: {
    sessionTitle: string;
    targetUrl: string;
  }) => void;
  onOpenQrScanner: () => void;
  urlInput: string;
  urlRef?: React.MutableRefObject<string>;
  onChangeUrlInput: (next: string) => void;
}

export const HomePortalView: React.FC<HomePortalViewProps> = ({
  settings,
  t,
  onStartExam,
  onOpenQrScanner,
  urlInput,
  urlRef,
  onChangeUrlInput,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const greetingText = getTimeGreeting(now, settings.language);
  const isLiquid = settings.uiStyle === 'liquid_glass';
  const cardGlassClass = isLiquid
    ? 'liquid-glass-surface liquid-glass-luminous liquid-glass-pro liquid-lens-card liquid-video-glass'
    : '';

  return (
    <div className="max-w-5xl mx-auto pt-1 sm:pt-2 pb-4 space-y-6">
      <header className="pb-4 border-b border-[var(--divider-subtle)] space-y-1.5 max-w-2xl">
        <p className="screen-greeting">{greetingText}</p>
        <h1 className="screen-heading text-[var(--text-primary)]">
          {t.homeHeading}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-[1.55] max-w-[54ch]">
          {t.homeSubtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className={`lg:col-span-7 app-surface surface-card ${cardGlassClass} p-5 sm:p-6`}
        >
          <ExamStartForm
            defaultExamName={settings.defaultSessionTitle}
            urlInput={urlInput}
            urlRef={urlRef}
            onChangeUrlInput={onChangeUrlInput}
            t={t}
            onStartExam={onStartExam}
          />
        </section>

        <aside className="lg:col-span-5">
          <section
            className={`app-surface surface-card ${cardGlassClass} p-5 sm:p-6 space-y-4`}
          >
            <div className="space-y-1.5">
              <p className="section-label">{t.scanShortcutLabel}</p>
              <h2 className="theme-heading text-base sm:text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                {t.qrSectionTitle}
              </h2>
              <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] leading-[1.55]">
                {t.qrSectionDesc}
              </p>
            </div>

            <div className="action-cluster pt-1">
              <button
                type="button"
                onClick={onOpenQrScanner}
                className="app-btn-secondary action-secondary btn-press w-full min-h-[48px] px-5 text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <span>{t.scanQrBtn}</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
