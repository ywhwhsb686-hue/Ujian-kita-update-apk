export const ENTRY_GRACE_PERIOD_MS = 3500;

export interface ExamGuardConfig {
  examStartedAt: number;
  gracePeriodMs?: number;
}

export function shouldTriggerExamViolation(
  config: ExamGuardConfig,
  eventSource: 'visibilitychange' | 'window_blur' | 'native_pause' | 'native_focus_lost'
): boolean {
  const grace = config.gracePeriodMs ?? ENTRY_GRACE_PERIOD_MS;
  const elapsed = Date.now() - config.examStartedAt;

  // Abaikan event transisi selama 3.5 detik awal setelah baru masuk ruang ujian
  if (elapsed < grace) {
    return false;
  }

  if (eventSource === 'visibilitychange') {
    return document.hidden;
  }

  if (eventSource === 'window_blur') {
    if (document.activeElement?.tagName === 'IFRAME') {
      return false;
    }
    return !document.hasFocus();
  }

  return true;
}
