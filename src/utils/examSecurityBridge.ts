export type ViolationReason =
  | 'window_focus_lost'
  | 'app_paused'
  | 'app_resumed_during_exam'
  | 'visibility_hidden';

export interface ExamSecurityCallbacks {
  onViolation: (reason: ViolationReason) => void;
}

export function attachExamSecurityListeners(
  isExamActive: () => boolean,
  callbacks: ExamSecurityCallbacks
): () => void {
  const handleNativeViolation = (event: Event) => {
    if (!isExamActive()) return;
    const customEvent = event as CustomEvent<{ reason?: ViolationReason }>;
    const reason = customEvent.detail?.reason ?? 'window_focus_lost';
    callbacks.onViolation(reason);
  };

  const handleVisibilityChange = () => {
    if (!isExamActive()) return;
    if (document.hidden) {
      callbacks.onViolation('visibility_hidden');
    }
  };

  window.addEventListener('exambrowser:violation', handleNativeViolation);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    window.removeEventListener('exambrowser:violation', handleNativeViolation);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}

export function isValidExamUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
