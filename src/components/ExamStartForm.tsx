import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Link2 } from 'lucide-react';
import { AppStrings } from '../i18n/translations';
import { isUrlSessionCompleted } from '../services/storage';
import { getDraftExamUrl, saveDraftExamUrl } from '../utils/examSessionStore';
import { validateExamUrl } from '../utils/urlValidator';

interface ExamStartFormProps {
  defaultExamName?: string;
  urlInput: string;
  urlRef?: React.MutableRefObject<string>;
  onChangeUrlInput: (next: string) => void;
  t: AppStrings;
  onStartExam: (payload: { sessionTitle: string; targetUrl: string }) => void;
}

export const ExamStartForm: React.FC<ExamStartFormProps> = ({
  defaultExamName = 'Ujian Sekolah',
  urlInput,
  urlRef,
  onChangeUrlInput,
  t,
  onStartExam,
}) => {
  const [examName, setExamName] = useState(defaultExamName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const internalUrlRef = useRef<string>(urlInput || getDraftExamUrl());
  const activeUrlRef = urlRef ?? internalUrlRef;
  const urlFieldRef = useRef<HTMLInputElement | null>(null);
  const activeFieldRef = useRef<HTMLInputElement | null>(null);
  const scrollTimersRef = useRef<number[]>([]);

  useEffect(() => {
    setExamName(defaultExamName);
  }, [defaultExamName]);

  // Pulihkan draf URL dari sessionStorage bila state sempat kosong setelah re-render
  useEffect(() => {
    if (urlInput) {
      activeUrlRef.current = urlInput;
      return;
    }
    const draft = activeUrlRef.current || getDraftExamUrl();
    if (draft) {
      activeUrlRef.current = draft;
      onChangeUrlInput(draft);
    }
  }, [activeUrlRef, onChangeUrlInput, urlInput]);

  const updateDraftValue = useCallback(
    (nextValue: string) => {
      activeUrlRef.current = nextValue;
      saveDraftExamUrl(nextValue);
      onChangeUrlInput(nextValue);
      if (errorMsg) {
        setErrorMsg(null);
      }
    },
    [activeUrlRef, errorMsg, onChangeUrlInput]
  );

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
      window.setTimeout(() => scrollFieldIntoComfortView(el), 300),
    ];
  };

  const handleFieldBlur = () => {
    const domVal = urlFieldRef.current?.value;
    if (domVal && domVal !== activeUrlRef.current) {
      updateDraftValue(domVal);
    }
    activeFieldRef.current = null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const rawCandidate =
      urlFieldRef.current?.value?.trim() ||
      urlInput.trim() ||
      activeUrlRef.current.trim() ||
      getDraftExamUrl().trim();

    if (rawCandidate) {
      activeUrlRef.current = rawCandidate;
      saveDraftExamUrl(rawCandidate);
      if (rawCandidate !== urlInput) {
        onChangeUrlInput(rawCandidate);
      }
    }

    const result = validateExamUrl(rawCandidate, t);
    if (!result.isValid) {
      setErrorMsg(result.error ?? t.urlInvalidError);
      return;
    }

    if (isUrlSessionCompleted(result.normalizedUrl)) {
      setErrorMsg(t.sessionLockedCompletedError);
      return;
    }

    setErrorMsg(null);
    onStartExam({
      sessionTitle: examName.trim() || defaultExamName,
      targetUrl: result.normalizedUrl,
    });
  };

  return (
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
            ref={urlFieldRef}
            id="exam-url-input"
            type="url"
            inputMode="url"
            enterKeyHint="go"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={urlInput}
            onChange={(e) => {
              updateDraftValue(e.target.value);
            }}
            onInput={(e) => {
              const val = (e.target as HTMLInputElement).value;
              if (val !== activeUrlRef.current) {
                updateDraftValue(val);
              }
            }}
            onPaste={(e) => {
              const pasted =
                e.clipboardData?.getData('text/plain') ||
                e.clipboardData?.getData('text') ||
                '';
              if (pasted) {
                e.preventDefault();
                updateDraftValue(pasted);
              } else {
                window.requestAnimationFrame(() => {
                  const val = urlFieldRef.current?.value ?? '';
                  if (val) {
                    updateDraftValue(val);
                  }
                });
              }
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
            className="app-input allow-input-select w-full h-12 pl-10 pr-3.5 rounded-xl text-sm sm:text-base font-mono placeholder:font-sans placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>
        {errorMsg && (
          <p
            role="alert"
            className="mt-2 text-xs font-medium text-[var(--danger-text)] leading-relaxed"
          >
            {errorMsg}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="exam-name-input"
          className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
        >
          {t.sessionTitleLabel}
        </label>
        <input
          id="exam-name-input"
          type="text"
          value={examName}
          onChange={(e) => setExamName(e.target.value)}
          onFocus={handleFieldFocus}
          onBlur={handleFieldBlur}
          placeholder={t.sessionTitlePlaceholder}
          autoComplete="off"
          className="app-input allow-input-select w-full h-11 px-3.5 rounded-xl text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)] transition-colors"
        />
      </div>

      <div className="action-cluster pt-1">
        <button
          type="submit"
          className="app-btn-primary action-primary btn-press w-full min-h-[48px] px-5 text-sm sm:text-base font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span>{t.startExamBtn}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      <p className="pt-3.5 border-t border-[var(--divider-subtle)] text-xs sm:text-[13px] text-[var(--text-secondary)] leading-[1.6]">
        {t.protocolNote}
      </p>
    </form>
  );
};
