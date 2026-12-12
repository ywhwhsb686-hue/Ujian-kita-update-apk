const ACTIVE_EXAM_KEY = 'rwnt_active_exam_session';
const DRAFT_URL_KEY = 'rwnt_draft_exam_url';

export interface ActiveExamSession {
  url: string;
  examName: string;
  startedAt: number;
}

export function saveDraftExamUrl(url: string): void {
  try {
    sessionStorage.setItem(DRAFT_URL_KEY, url);
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
}

export function getDraftExamUrl(): string {
  try {
    return sessionStorage.getItem(DRAFT_URL_KEY) || '';
  } catch {
    return '';
  }
}

export function startActiveExamSession(url: string, examName: string): ActiveExamSession {
  const cleanUrl = url.trim();
  const session: ActiveExamSession = {
    url: cleanUrl,
    examName: examName.trim() || 'Ujian Sekolah',
    startedAt: Date.now(),
  };
  try {
    sessionStorage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(session));
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
  return session;
}

export function getActiveExamSession(): ActiveExamSession | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_EXAM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveExamSession;
    return parsed?.url ? parsed : null;
  } catch {
    return null;
  }
}

export function clearCompletedExamSession(): void {
  try {
    sessionStorage.removeItem(ACTIVE_EXAM_KEY);
    sessionStorage.removeItem(DRAFT_URL_KEY);
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
}
