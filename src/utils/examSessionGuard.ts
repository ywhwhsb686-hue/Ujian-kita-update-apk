export const ENTRY_GRACE_PERIOD_MS = 3500;

export interface ExamGuardConfig {
  examStartedAt: number;
  gracePeriodMs?: number;
  isKeyboardTransitionActive?: boolean;
}

export function isTypingOrKeyboardActive(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement as HTMLElement | null;
  if (!active) return false;
  const tag = active.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'IFRAME' ||
    active.isContentEditable
  );
}

export function isSoftKeyboardViewportChange(params: {
  initialWidth: number;
  initialHeight: number;
  currentWidth: number;
  currentHeight: number;
}): boolean {
  const { initialWidth, initialHeight, currentWidth, currentHeight } = params;
  const widthStable = currentWidth >= initialWidth * 0.9;
  const heightShrunk = currentHeight < initialHeight * 0.94;
  return widthStable && heightShrunk;
}

export function shouldTriggerExamViolation(
  config: ExamGuardConfig,
  eventSource: 'visibilitychange' | 'window_blur' | 'native_pause' | 'native_focus_lost'
): boolean {
  const grace = config.gracePeriodMs ?? ENTRY_GRACE_PERIOD_MS;
  const elapsed = Date.now() - config.examStartedAt;

  // Abaikan event transisi selama masa jeda aman awal masuk ruang ujian
  if (elapsed < grace) {
    return false;
  }

  if (eventSource === 'visibilitychange') {
    return document.hidden;
  }

  if (eventSource === 'window_blur') {
    if (config.isKeyboardTransitionActive || isTypingOrKeyboardActive()) {
      return false;
    }
    return !document.hasFocus();
  }

  if (eventSource === 'native_focus_lost') {
    if (config.isKeyboardTransitionActive && !document.hidden) {
      return false;
    }
  }

  return true;
}
