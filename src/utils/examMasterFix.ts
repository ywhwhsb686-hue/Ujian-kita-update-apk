export interface ExamHistoryItem {
  id: string;
  examName: string;
  url: string;
  startedAt: number;
  finishedAt: number;
  durationSec: number;
  status: 'Selesai';
  lightExitCount: number;
  hardExitTriggered: boolean;
}

export interface AppSettingsState {
  uiStyle: 'liquid-glass' | 'robotik' | 'biasa';
  accent: string;
  lowSpecMode: boolean;
  soundAlarmEnabled: boolean;
}

const SETTINGS_KEY = 'rwnt_exam_settings_v119';
const HISTORY_KEY = 'rwnt_exam_history_v119';

export const DEFAULT_SETTINGS: AppSettingsState = {
  uiStyle: 'liquid-glass',
  accent: 'emerald',
  lowSpecMode: false,
  soundAlarmEnabled: true,
};

export function loadAppSettings(): AppSettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(next: AppSettingsState): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    document.documentElement.setAttribute('data-ui-style', next.uiStyle);
    document.documentElement.setAttribute('data-accent', next.accent);
    document.documentElement.classList.toggle('low-spec-mode', next.lowSpecMode);
  } catch {
    // Abaikan jika penyimpanan peramban dibatasi
  }
}

export function appendExamHistory(item: ExamHistoryItem): ExamHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const prev: ExamHistoryItem[] = raw ? JSON.parse(raw) : [];
    const updated = [item, ...prev];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [item];
  }
}

export function mapUiStyleToMaster(
  uiStyle: string
): AppSettingsState['uiStyle'] {
  if (uiStyle === 'robot' || uiStyle === 'robotik') return 'robotik';
  if (uiStyle === 'liquid_glass' || uiStyle === 'liquid-glass') return 'liquid-glass';
  return 'biasa';
}

export function syncDocumentUiAttributes(params: {
  uiStyle: string;
  palette: string;
  lowSpec: boolean;
}): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-ui-style', params.uiStyle);
  root.setAttribute('data-palette', params.palette);
  root.setAttribute('data-accent', params.palette);
  root.classList.toggle('low-spec-mode', params.lowSpec);
}
