import React, { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { ExamSettings } from '../types/exam';
import { getTimeGreeting } from '../utils/greetingAndText';
import { ExamStartForm } from './ExamStartForm';
import { ScrollReveal } from './ScrollReveal';

interface HomePortalViewProps {
  settings: ExamSettings;
  t: AppStrings;
  lowPerf?: boolean;
  isActiveTab?: boolean;
  onStartExam: (payload: {
    sessionTitle: string;
    targetUrl: string;
  }) => void;
  onOpenQrScanner: () => void;
  urlInput: string;
  urlRef?: React.MutableRefObject<string>;
  onChangeUrlInput: (next: string) => void;
}

export const HomePortalView: React.FC<HomePortalViewProps> = React.memo(({
  settings,
  t,
  lowPerf = false,
  isActiveTab = true,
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

  return (
    <div className="home-page exam-setup-page max-w-5xl mx-auto pb-8 exam-portal-stack">
      <ScrollReveal staggerIndex={0} lowPerf={lowPerf} active={isActiveTab}>
        <header className="exam-hero-block v1110-header-group border-b border-[var(--divider-subtle)]">
          <p className="exam-hero-greeting">{greetingText}</p>
          <h1 className="exam-hero-title exam-text-primary">{t.homeHeading}</h1>
          <p className="exam-hero-subtitle">{t.homeSubtitle}</p>
        </header>
      </ScrollReveal>

      <div className="exam-portal-grid">
        <ScrollReveal staggerIndex={1} lowPerf={lowPerf} active={isActiveTab}>
          <section className="exam-style-accent">
            <ExamStartForm
              defaultExamName={settings.defaultSessionTitle}
              urlInput={urlInput}
              urlRef={urlRef}
              onChangeUrlInput={onChangeUrlInput}
              isLiquid={isLiquid}
              t={t}
              onStartExam={onStartExam}
            />
          </section>
        </ScrollReveal>

        <ScrollReveal
          staggerIndex={2}
          lowPerf={lowPerf}
          active={isActiveTab}
        >
          <aside>
            <section className="exam-qr-aside-panel anti-slop-open-section exam-style-accent space-y-4">
              <div className="space-y-1.5">
                <p className="section-label">{t.scanShortcutLabel}</p>
                <h2 className="theme-heading text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  {t.qrSectionTitle}
                </h2>
                <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.6]">
                  {t.qrSectionDesc}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenQrScanner}
                className="app-btn-secondary action-secondary btn-press w-full min-h-[46px] px-5 text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <span>{t.scanQrBtn}</span>
              </button>
            </section>
          </aside>
        </ScrollReveal>
      </div>
    </div>
  );
});
