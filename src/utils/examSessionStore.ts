const ACTIVE_EXAM_KEY = 'rwnt_active_exam_session';
const ACTIVE_EXAM_BACKUP_KEY = 'rwnt_active_exam_session_backup';
const DRAFT_URL_KEY = 'rwnt_draft_exam_url';
const DRAFT_URL_BACKUP_KEY = 'rwnt_draft_exam_url_backup';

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
  try {
    if (url.trim()) {
      localStorage.setItem(DRAFT_URL_BACKUP_KEY, url);
    } else {
      localStorage.removeItem(DRAFT_URL_BACKUP_KEY);
    }
  } catch {
    // Abaikan bila localStorage dibatasi
  }
}

export function getDraftExamUrl(): string {
  try {
    const ss = sessionStorage.getItem(DRAFT_URL_KEY);
    if (ss) return ss;
  } catch {
    // Lanjut ke cadangan localStorage
  }
  try {
    const ls = localStorage.getItem(DRAFT_URL_BACKUP_KEY);
    if (ls) {
      try {
        sessionStorage.setItem(DRAFT_URL_KEY, ls);
      } catch {
        // Abaikan
      }
      return ls;
    }
  } catch {
    // Abaikan bila localStorage dibatasi
  }
  return '';
}

export function persistActiveExamSession(session: ActiveExamSession): void {
  const payload = JSON.stringify(session);
  try {
    sessionStorage.setItem(ACTIVE_EXAM_KEY, payload);
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
  try {
    localStorage.setItem(ACTIVE_EXAM_BACKUP_KEY, payload);
    localStorage.setItem(DRAFT_URL_BACKUP_KEY, session.url);
  } catch {
    // Abaikan bila localStorage dibatasi
  }
}

export function startActiveExamSession(url: string, examName: string): ActiveExamSession {
  const cleanUrl = url.trim();
  const existing = getActiveExamSession();
  const session: ActiveExamSession =
    existing && existing.url === cleanUrl
      ? {
          url: cleanUrl,
          examName: examName.trim() || existing.examName || 'Ujian Sekolah',
          startedAt: existing.startedAt,
        }
      : {
          url: cleanUrl,
          examName: examName.trim() || 'Ujian Sekolah',
          startedAt: Date.now(),
        };
  persistActiveExamSession(session);
  return session;
}

function parseSessionRaw(raw: string | null): ActiveExamSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ActiveExamSession;
    if (
      parsed &&
      typeof parsed.url === 'string' &&
      parsed.url.trim() &&
      typeof parsed.startedAt === 'number' &&
      Number.isFinite(parsed.startedAt)
    ) {
      return {
        url: parsed.url.trim(),
        examName:
          typeof parsed.examName === 'string' && parsed.examName.trim()
            ? parsed.examName.trim()
            : 'Ujian Sekolah',
        startedAt: parsed.startedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getActiveExamSession(): ActiveExamSession | null {
  let primary: ActiveExamSession | null = null;
  try {
    primary = parseSessionRaw(sessionStorage.getItem(ACTIVE_EXAM_KEY));
  } catch {
    primary = null;
  }
  if (primary) {
    return primary;
  }

  try {
    const backup = parseSessionRaw(localStorage.getItem(ACTIVE_EXAM_BACKUP_KEY));
    if (backup) {
      persistActiveExamSession(backup);
      return backup;
    }
  } catch {
    // Abaikan bila localStorage dibatasi
  }
  return null;
}

export function clearCompletedExamSession(): void {
  try {
    sessionStorage.removeItem(ACTIVE_EXAM_KEY);
    sessionStorage.removeItem(DRAFT_URL_KEY);
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
  try {
    localStorage.removeItem(ACTIVE_EXAM_BACKUP_KEY);
    localStorage.removeItem(DRAFT_URL_BACKUP_KEY);
  } catch {
    // Abaikan bila localStorage dibatasi
  }
}
