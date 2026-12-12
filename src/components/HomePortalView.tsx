import React from 'react';
import { QrCode } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { ExamSettings } from '../types/exam';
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
  const isLiquid = settings.uiStyle === 'liquid_glass';

  return (
    <div className="max-w-5xl mx-auto pt-1 sm:pt-3 pb-4 space-y-5">
      <header className="space-y-1.5 max-w-2xl">
        <h1 className="theme-heading text-[1.65rem] sm:text-[2.15rem] font-bold tracking-[-0.025em] leading-[1.18] text-[var(--text-primary)]">
          {t.homeHeading}
        </h1>
        <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.55] max-w-[52ch]">
          {t.homeSubtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          className={`lg:col-span-7 app-surface surface-card ${
            isLiquid ? 'liquid-glass-surface' : ''
          } p-5 sm:p-7`}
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
            className={`app-surface surface-card ${
              isLiquid ? 'liquid-glass-surface' : ''
            } p-5 sm:p-6 space-y-4`}
          >
            <div>
              <h2 className="theme-heading text-base sm:text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                {t.qrSectionTitle}
              </h2>
              <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] mt-1 leading-[1.55]">
                {t.qrSectionDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenQrScanner}
              className="app-btn-secondary btn-press w-full min-h-[46px] px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>{t.scanQrBtn}</span>
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
};
