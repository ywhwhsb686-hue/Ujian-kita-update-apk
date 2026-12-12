import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Link2, QrCode } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { ensureGsapPlugins, gsap, prefersReducedMotion } from '../services/motionSetup';
import { isUrlSessionCompleted } from '../services/storage';
import { ExamSettings } from '../types/exam';
import { isValidExamUrl } from '../utils/examSecurityBridge';
import { validateExamUrl } from '../utils/urlValidator';

interface HomePortalViewProps {
  settings: ExamSettings;
  t: AppStrings;
  onStartExam: (payload: {
    sessionTitle: string;
    targetUrl: string;
  }) => void;
  onOpenQrScanner: () => void;
  urlInput: string;
  onChangeUrlInput: (next: string) => void;
}

export const HomePortalView: React.FC<HomePortalViewProps> = ({
  settings,
  t,
  onStartExam,
  onOpenQrScanner,
  urlInput,
  onChangeUrlInput,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [customTitle, setCustomTitle] = useState(settings.defaultSessionTitle);
  const [urlError, setUrlError] = useState<string | null>(null);

  const activeFieldRef = useRef<HTMLInputElement | null>(null);
  const scrollTimersRef = useRef<number[]>([]);
  const scopeRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;

    ensureGsapPlugins();
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.home-gsap-stagger',
        { opacity: 0.94, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.2,
          stagger: 0.04,
          ease: 'power2.out',
          force3D: true,
          clearProps: 'transform,opacity',
        }
      );
    }, scopeRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    setCustomTitle(settings.defaultSessionTitle);
  }, [settings.defaultSessionTitle]);

  const scrollFieldIntoComfortView = useCallback((el: HTMLInputElement | null) => {
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest',
    });
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onViewportResize = () => {
      if (activeFieldRef.current && document.activeElement === activeFieldRef.current) {
        scrollFieldIntoComfortView(activeFieldRef.current);
      }
    };
    vv.addEventListener('resize', onViewportResize);
    return () => {
      vv.removeEventListener('resize', onViewportResize);
    };
  }, [scrollFieldIntoComfortView]);

  useEffect(() => {
    return () => {
      scrollTimersRef.current.forEach((id) => window.clearTimeout(id));
      scrollTimersRef.current = [];
    };
  }, []);

  const handleFieldFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    activeFieldRef.current = el;
    scrollTimersRef.current.forEach((id) => window.clearTimeout(id));
    scrollTimersRef.current = [
      window.setTimeout(() => scrollFieldIntoComfortView(el), 120),
      window.setTimeout(() => scrollFieldIntoComfortView(el), 320),
    ];
  };

  const handleFieldBlur = () => {
    activeFieldRef.current = null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawTrimmed = urlInput.trim();

    if (!rawTrimmed) {
      setUrlError(t.urlEmptyError);
      return;
    }

    if (!isValidExamUrl(rawTrimmed)) {
      const detailed = validateExamUrl(rawTrimmed, t);
      if (!detailed.isValid) {
        setUrlError(detailed.error || t.urlInvalidError);
      } else {
        setUrlError(t.urlProtocolError);
      }
      return;
    }

    const result = validateExamUrl(rawTrimmed, t);
    if (!result.isValid) {
      setUrlError(result.error || t.urlInvalidError);
      return;
    }

    if (isUrlSessionCompleted(result.normalizedUrl)) {
      setUrlError(t.sessionLockedCompletedError);
      return;
    }

    setUrlError(null);
    onStartExam({
      sessionTitle: customTitle.trim() || settings.defaultSessionTitle,
      targetUrl: result.normalizedUrl,
    });
  };

  const isLiquid = settings.uiStyle === 'liquid_glass';

  return (
    <div ref={scopeRef} className="max-w-5xl mx-auto pt-1 sm:pt-3 pb-4 space-y-5">
      <header className="space-y-1.5 max-w-2xl">
        <h1 className="home-gsap-stagger theme-heading text-[1.65rem] sm:text-[2.15rem] font-bold tracking-[-0.025em] leading-[1.18] text-[var(--text-primary)]">
          {t.homeHeading}
        </h1>
        <p className="home-gsap-stagger text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.55] max-w-[52ch]">
          {t.homeSubtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section
          className={`home-gsap-stagger lg:col-span-7 app-surface ${
            isLiquid ? 'liquid-glass-surface' : ''
          } p-5 sm:p-7`}
        >
          <form noValidate onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label
                htmlFor="exam-url-input"
                className="theme-heading block text-base sm:text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]"
              >
                {t.examUrlLabel}
              </label>
              <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] mt-1 mb-3 leading-[1.55]">
                {t.examUrlHelper}
              </p>
              <div className="relative">
                <Link2 className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="exam-url-input"
                  type="text"
                  inputMode="url"
                  enterKeyHint="go"
                  value={urlInput}
                  onChange={(e) => {
                    onChangeUrlInput(e.target.value);
                    if (urlError) setUrlError(null);
                  }}
                  onPaste={() => {
                    if (urlError) setUrlError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  onFocus={handleFieldFocus}
                  onBlur={handleFieldBlur}
                  placeholder={t.examUrlPlaceholder}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="app-input allow-input-select w-full h-12 pl-10 pr-3.5 rounded-xl text-sm sm:text-base font-mono placeholder:font-sans placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)] transition-colors"
                />
              </div>

              {urlError && (
                <p
                  role="alert"
                  className="mt-2 text-xs font-medium text-[var(--danger-text)] leading-relaxed"
                >
                  {urlError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="session-title-input"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                {t.sessionTitleLabel}
              </label>
              <input
                id="session-title-input"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                onFocus={handleFieldFocus}
                onBlur={handleFieldBlur}
                placeholder={t.sessionTitlePlaceholder}
                autoComplete="off"
                className="app-input allow-input-select w-full h-11 px-3.5 rounded-xl text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)] transition-colors"
              />
            </div>

            <motion.button
              type="submit"
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.12 }}
              className="app-btn-primary btn-press w-full min-h-[48px] px-5 rounded-xl text-sm sm:text-base font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>{t.startExamBtn}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </motion.button>

            <p className="pt-3 border-t border-[var(--divider-subtle)] text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.6]">
              {t.protocolNote}
            </p>
          </form>
        </section>

        <aside className="lg:col-span-5">
          <section
            className={`home-gsap-stagger app-surface ${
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

            <motion.button
              type="button"
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.12 }}
              onClick={onOpenQrScanner}
              className="app-btn-secondary btn-press w-full min-h-[46px] px-5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>{t.scanQrBtn}</span>
            </motion.button>
          </section>
        </aside>
      </div>
    </div>
  );
};
