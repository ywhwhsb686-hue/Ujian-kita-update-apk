export interface ExamGuardConfig {
  examStartedAt: number;
  gracePeriodMs?: number;
}

export function shouldTriggerExamViolation(
  config: ExamGuardConfig,
  eventSource: 'visibilitychange' | 'window_blur' | 'native_pause' | 'native_focus_lost'
): boolean {
  const grace = config.gracePeriodMs ?? 2500;
  const elapsed = Date.now() - config.examStartedAt;

  // Abaikan event transisi sesaat setelah baru masuk ruang ujian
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
