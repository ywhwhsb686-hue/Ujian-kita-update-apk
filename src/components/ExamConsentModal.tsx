import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Lock, Settings2, ShieldAlert, Volume2, X } from 'lucide-react';
import { AppStrings } from '../i18n/translations';

interface ExamConsentModalProps {
  open: boolean;
  t: AppStrings;
  onClose: () => void;
  onConfirmStart: () => void;
  onOpenAccessibilitySettings: () => void;
  accessibilityReady?: boolean;
  accessibilityWebNotice?: string | null;
}

export const ExamConsentModal: React.FC<ExamConsentModalProps> = ({
  open,
  t,
  onClose,
  onConfirmStart,
  onOpenAccessibilitySettings,
  accessibilityReady = false,
  accessibilityWebNotice = null,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [agreeLockScreen, setAgreeLockScreen] = useState(false);
  const [agreeAccessibility, setAgreeAccessibility] = useState(false);

  useEffect(() => {
    if (open) {
      setAgreeLockScreen(false);
      setAgreeAccessibility(false);
    }
  }, [open]);

  const canProceed = agreeLockScreen && agreeAccessibility;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="exam-consent-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141a18]/50 backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exam-consent-title"
        >
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="app-surface-elevated w-full max-w-md p-5 sm:p-6 space-y-4 text-[var(--text-primary)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft-tint)] border border-[var(--accent-soft-border)] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-[var(--accent-primary)]" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="exam-consent-title"
                    className="theme-heading text-base font-bold tracking-tight text-[var(--text-primary)]"
                  >
                    {t.consentModalTitle}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                    {t.consentModalSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.closeBtn}
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-tint)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Checkbox 1: Kunci Layar + Anti Floating + Penjagaan Volume */}
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  agreeLockScreen
                    ? 'bg-[var(--accent-soft-tint)] border-[var(--accent-primary)]/45'
                    : 'app-glass-callout'
                }`}
              >
                <span className="relative mt-0.5 flex items-center justify-center w-5 h-5 shrink-0">
                  <input
                    type="checkbox"
                    checked={agreeLockScreen}
                    onChange={(e) => setAgreeLockScreen(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                      agreeLockScreen
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                        : 'app-input border-[var(--divider-strong)]'
                    }`}
                  >
                    {agreeLockScreen && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </span>
                </span>
                <span className="text-xs leading-relaxed text-[var(--text-primary)] space-y-1">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span>{t.consentLockTitle}</span>
                  </span>
                  <span className="block text-[var(--text-secondary)]">
                    {t.consentLockDesc}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-ink-strong)] pt-0.5">
                    <Volume2 className="w-3 h-3 shrink-0" />
                    <span>{t.consentVolumeNote}</span>
                  </span>
                </span>
              </label>

              {/* Checkbox 2: Izin & Pengaturan Aksesibilitas */}
              <div
                className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                  agreeAccessibility
                    ? 'bg-[var(--accent-soft-tint)] border-[var(--accent-primary)]/45'
                    : 'app-glass-callout'
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer">
                  <span className="relative mt-0.5 flex items-center justify-center w-5 h-5 shrink-0">
                    <input
                      type="checkbox"
                      checked={agreeAccessibility}
                      onChange={(e) => setAgreeAccessibility(e.target.checked)}
                      className="peer sr-only"
                    />
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        agreeAccessibility
                          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                          : 'app-input border-[var(--divider-strong)]'
                      }`}
                    >
                      {agreeAccessibility && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                  </span>
                  <span className="text-xs leading-relaxed text-[var(--text-primary)] space-y-1">
                    <span className="font-semibold block">{t.consentAccessibilityTitle}</span>
                    <span className="block text-[var(--text-secondary)]">
                      {accessibilityReady
                        ? t.readinessAccessibilityActive
                        : t.consentAccessibilityDesc}
                    </span>
                  </span>
                </label>

                <button
                  type="button"
                  onClick={onOpenAccessibilitySettings}
                  className="app-btn-secondary btn-press w-full min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>{t.consentOpenAccessibilityBtn}</span>
                </button>

                {accessibilityWebNotice && (
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    {accessibilityWebNotice}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="app-btn-secondary btn-press flex-1 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={!canProceed}
                onClick={onConfirmStart}
                className={`btn-press flex-1 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  canProceed
                    ? 'app-btn-primary cursor-pointer'
                    : 'app-glass-chip text-[var(--text-muted)] cursor-not-allowed'
                }`}
              >
                {t.consentConfirmBtn}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
