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
  uiStyle: 'biasa',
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
  palette?: string;
  temperature: 'neutral' | 'warm' | 'dingin' | 'custom';
  // Rentang -100 (dingin) sampai +100 (warm), 0 = netral
  toneBalance: number;
}

const SLOT_BASE_HEX: Record<'sage' | 'terracotta' | 'slate', string> = {
  sage: '#4a7c59',
  terracotta: '#9c523b',
  slate: '#3b6078',
};

function resolvePaletteSlot(palette?: string): 'sage' | 'terracotta' | 'slate' {
  if (palette === 'warm-terracotta-cream' || palette === 'warm-terracotta') {
    return 'terracotta';
  }
  if (palette === 'calm-slate-mint' || palette === 'calm-slate') {
    return 'slate';
  }
  return 'sage';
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

  const safeRaw = Number(config.toneBalance);
  const clamped = Number.isFinite(safeRaw)
    ? Math.max(-100, Math.min(100, Math.round(safeRaw)))
    : 0;
  const slot = resolvePaletteSlot(config.palette);
  const isCustomToneActive = config.temperature !== 'neutral' || clamped !== 0;
  root.setAttribute('data-tone-active', isCustomToneActive ? 'on' : 'off');

  // Selalu sinkronkan variabel dasar 3 slot aksen dan posisi slider
  root.style.setProperty('--tone-shift', String(clamped));
  root.style.setProperty('--slot-sage', SLOT_BASE_HEX.sage);
  root.style.setProperty('--slot-terracotta', SLOT_BASE_HEX.terracotta);
  root.style.setProperty('--slot-slate', SLOT_BASE_HEX.slate);

  if (!isCustomToneActive) {
    root.style.setProperty('--active-slot-color', SLOT_BASE_HEX[slot]);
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
  const ratio = clamped / 100; // -1..+1
  const amount = Math.abs(ratio); // 0..1

  // Jangkar hue tetap mengikuti palet aktif agar Soft Sage & Sand tetap terasa hijau sage
  // dan bergeser halus ke arah lebih hangat/sejuk tanpa melompat drastis atau menjadi neon.
  const baseHue = slot === 'sage' ? 148 : slot === 'terracotta' ? 18 : 205;
  const maxShift = slot === 'sage' ? 28 : slot === 'terracotta' ? 16 : 26;
  const hue = Math.round(baseHue - ratio * maxShift);

  const baseSat = slot === 'sage' ? 26 : slot === 'terracotta' ? 38 : 32;
  const btnSat = Math.round(baseSat + amount * (isNight ? 10 : 8));
  const btnLight = isNight
    ? Math.round(32 + (ratio > 0 ? 2 : 0))
    : Math.round(34 + (ratio > 0 ? -1 : 1));
  const hoverLight = isNight ? btnLight + 6 : btnLight - 6;

  const accentSat = Math.round(baseSat + amount * 10);
  const accentLight = isNight ? 66 : 36;
  const inkLight = isNight ? 86 : 24;

  const buttonBg = `hsl(${hue}, ${btnSat}%, ${btnLight}%)`;
  const buttonHover = `hsl(${hue}, ${Math.min(btnSat + 2, 46)}%, ${hoverLight}%)`;
  const buttonText = isNight
    ? `hsl(${hue}, 20%, 95%)`
    : `hsl(${hue}, 16%, 98%)`;
  const accentBorder = isNight
    ? `hsla(${hue}, ${accentSat}%, 66%, 0.36)`
    : `hsla(${hue}, ${accentSat}%, 36%, 0.28)`;
  const accentTint = isNight
    ? `hsla(${hue}, ${Math.max(accentSat - 6, 10)}%, 56%, 0.14)`
    : `hsla(${hue}, ${Math.max(accentSat - 6, 10)}%, 42%, 0.11)`;
  const accentColor = `hsl(${hue}, ${accentSat}%, ${accentLight}%)`;
  const accentInk = `hsl(${hue}, ${Math.min(accentSat + 4, 46)}%, ${inkLight}%)`;

  root.style.setProperty('--active-slot-color', accentColor);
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
    palette: params.palette,
    temperature: params.temperature,
    toneBalance: params.toneBalance,
  });
}
