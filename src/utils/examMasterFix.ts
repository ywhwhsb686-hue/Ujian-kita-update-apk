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
  const amount = Math.abs(clamped) / 100; // 0..1

  // Smooth neutral -> calm slate-blue (dingin, 208°) or neutral -> soft terracotta (warm, 26°)
  // Menghindari jalur hue 85° (hijau kekuningan tajam) yang bertabrakan dengan tema suasana.
  const isWarm = clamped > 0;
  const hue = isWarm ? 26 : 208;

  // Saturasi rendah-sedang agar lembut di mata dan menyatu dengan palet aktif
  const btnSat = Math.round((isNight ? 8 : 10) + amount * (isNight ? 28 : 30));
  const btnLight = isNight
    ? Math.round(28 + (isWarm ? 2 : 0))
    : Math.round(35 + (isWarm ? -1 : 0));
  const hoverLight = isNight ? btnLight + 6 : btnLight - 6;

  const accentSat = Math.round((isNight ? 10 : 12) + amount * (isNight ? 30 : 28));
  const accentLight = isNight ? 68 : 36;
  const inkLight = isNight ? 86 : 25;

  const buttonBg = `hsl(${hue}, ${btnSat}%, ${btnLight}%)`;
  const buttonHover = `hsl(${hue}, ${Math.min(btnSat + 2, 42)}%, ${hoverLight}%)`;
  const buttonText = isNight
    ? `hsl(${hue}, 24%, 94%)`
    : `hsl(${hue}, 18%, 98%)`;
  const accentBorder = isNight
    ? `hsla(${hue}, ${accentSat}%, 66%, 0.36)`
    : `hsla(${hue}, ${accentSat}%, 36%, 0.28)`;
  const accentTint = isNight
    ? `hsla(${hue}, ${Math.max(accentSat - 6, 8)}%, 56%, 0.14)`
    : `hsla(${hue}, ${Math.max(accentSat - 6, 8)}%, 42%, 0.10)`;
  const accentColor = `hsl(${hue}, ${accentSat}%, ${accentLight}%)`;
  const accentInk = `hsl(${hue}, ${Math.min(accentSat + 4, 44)}%, ${inkLight}%)`;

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
