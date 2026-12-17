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
  accent: 'soft-sage-sand',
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

export type ExamUiStyle = 'liquid-glass' | 'robotik' | 'biasa';
export type ExamDayPeriod = 'siang' | 'malam';
export type LightingMode = 'siang' | 'malam';

export interface ColorToneConfig {
  lighting: LightingMode;
  style: string;
  temperature: 'neutral' | 'warm' | 'dingin' | 'custom';
  // Rentang -100 (dingin) sampai +100 (warm), 0 = netral
  toneBalance: number;
}

export function applyToneToButtonsAndAccents(config: ColorToneConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', config.lighting);
  root.setAttribute('data-mode', config.lighting);
  root.setAttribute('data-lighting', config.lighting);
  root.setAttribute('data-day-period', config.lighting);
  root.setAttribute('data-day-mode', config.lighting);
  root.setAttribute('data-night-mode', config.lighting === 'malam' ? 'on' : 'off');
  root.classList.toggle('theme-malam', config.lighting === 'malam');
  root.classList.toggle('theme-siang', config.lighting === 'siang');
  root.setAttribute('data-ui-style', config.style);
  root.setAttribute('data-temp-preset', config.temperature);

  const clamped = Math.max(-100, Math.min(100, Math.round(config.toneBalance)));
  const isCustomToneActive = config.temperature !== 'neutral' || clamped !== 0;
  root.setAttribute('data-tone-active', isCustomToneActive ? 'on' : 'off');

  if (!isCustomToneActive) {
    root.style.removeProperty('--btn-custom-bg');
    root.style.removeProperty('--btn-custom-hover');
    root.style.removeProperty('--btn-custom-text');
    root.style.removeProperty('--accent-custom-border');
    root.style.removeProperty('--accent-custom-tint');
    root.style.removeProperty('--accent-custom-color');
    root.style.removeProperty('--accent-custom-ink');
    return;
  }

  const isNight = config.lighting === 'malam';

  // Hue bergeser lembut: dingin ~ 205 (biru/teal), hangat ~ 24 (amber/terracotta)
  const hue =
    clamped >= 0
      ? Math.round(85 - (clamped / 100) * 61)
      : Math.round(85 + (Math.abs(clamped) / 100) * 120);

  const buttonBg = isNight
    ? `hsl(${hue}, 40%, 30%)`
    : `hsl(${hue}, 46%, 36%)`;
  const buttonHover = isNight
    ? `hsl(${hue}, 42%, 36%)`
    : `hsl(${hue}, 48%, 30%)`;
  const buttonText = isNight
    ? `hsl(${hue}, 65%, 94%)`
    : `hsl(${hue}, 25%, 98%)`;
  const accentBorder = isNight
    ? `hsla(${hue}, 55%, 65%, 0.45)`
    : `hsla(${hue}, 45%, 35%, 0.35)`;
  const accentTint = isNight
    ? `hsla(${hue}, 48%, 54%, 0.22)`
    : `hsla(${hue}, 48%, 42%, 0.14)`;
  const accentColor = isNight
    ? `hsl(${hue}, 58%, 68%)`
    : `hsl(${hue}, 46%, 36%)`;
  const accentInk = isNight
    ? `hsl(${hue}, 68%, 85%)`
    : `hsl(${hue}, 46%, 24%)`;

  root.style.setProperty('--btn-custom-bg', buttonBg);
  root.style.setProperty('--btn-custom-hover', buttonHover);
  root.style.setProperty('--btn-custom-text', buttonText);
  root.style.setProperty('--accent-custom-border', accentBorder);
  root.style.setProperty('--accent-custom-tint', accentTint);
  root.style.setProperty('--accent-custom-color', accentColor);
  root.style.setProperty('--accent-custom-ink', accentInk);
}

export function applyExamThemeAttributes(
  uiStyle: string,
  dayPeriod: ExamDayPeriod
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-ui-style', uiStyle);
  root.setAttribute('data-theme', dayPeriod);
  root.setAttribute('data-mode', dayPeriod);
  root.setAttribute('data-lighting', dayPeriod);
  root.setAttribute('data-day-period', dayPeriod);
  root.setAttribute('data-day-mode', dayPeriod);
  root.setAttribute('data-night-mode', dayPeriod === 'malam' ? 'on' : 'off');
  root.classList.toggle('theme-malam', dayPeriod === 'malam');
  root.classList.toggle('theme-siang', dayPeriod === 'siang');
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
  dayPeriod: ExamDayPeriod;
  palette: string;
  temperature: 'neutral' | 'warm' | 'dingin' | 'custom';
  toneBalance: number;
  lowSpec: boolean;
}): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-palette', params.palette);
  root.setAttribute('data-accent', params.palette);
  root.classList.toggle('low-spec-mode', params.lowSpec);
  applyToneToButtonsAndAccents({
    lighting: params.dayPeriod,
    style: params.uiStyle,
    temperature: params.temperature,
    toneBalance: params.toneBalance,
  });
}
