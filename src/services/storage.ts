import {
  normalizeCoreAccentId,
} from '../config/coreColorAccents';
import {
  ColorPaletteId,
  ExamHistoryRecord,
  ExamSettings,
  HistoryDeleteLockInfo,
  ToneTemperaturePreset,
  UiStyleMode,
} from '../types/exam';
import {
  appendExamHistory,
  mapUiStyleToMaster,
  saveAppSettings,
} from '../utils/examMasterFix';

const SETTINGS_KEY = 'exambrowser_settings_v1_1_16';
const DAY_PERIOD_KEY = 'exambrowser_day_period_v1';
const UI_STYLE_KEY = 'exambrowser_ui_style_v1';
const COLOR_PALETTE_KEY = 'exambrowser_accent_v1';
const TONE_TEMP_KEY = 'exambrowser_tone_temp_v1';
const TONE_BALANCE_KEY = 'exambrowser_tone_balance_v1';
const ACCENT_SLOTS_KEY = 'exambrowser_accent_slots_v1';
const LEGACY_SETTINGS_KEYS = [
  'exambrowser_settings_v1_1_15',
  'exambrowser_settings_v1_1_14',
  'exambrowser_settings_v1_1_13',
  'exambrowser_settings_v1_1_12',
  'exambrowser_settings_v1_1_11',
  'exambrowser_settings_v1_1_10',
  'exambrowser_settings_v1_1_9',
  'exambrowser_settings_v1_1_8',
  'exambrowser_settings_v1_1_6',
  'exambrowser_settings_v1_1_5',
  'exambrowser_settings_v1_1_4',
  'exambrowser_settings_v1_1_3',
  'exambrowser_settings_v1_1_2',
];
const HISTORY_KEY = 'exambrowser_history_v1';
const HISTORY_LOCK_KEY = 'exambrowser_history_lock_ts_v1';
const COMPLETED_SESSION_HASHES_KEY = 'exambrowser_completed_hashes_v1';

export const APP_VERSION = '1.1.16';
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const DEVELOPER_PROFILE = {
  creatorName: 'RWNT.DEV',
  tiktokHandle: 'gooming_12',
  tiktokUrl: 'https://vm.tiktok.com/ZS9amkJQ8pCHv-tdVD4/',
  tiktokAccounts: [
    {
      handle: '@gooming_12',
      label: 'gooming_12',
      url: 'https://vm.tiktok.com/ZS9amkJQ8pCHv-tdVD4/',
    },
    {
      handle: '@tryys23',
      label: 'tryys23',
      url: 'https://vm.tiktok.com/ZS9amhc7got1S-8BGvC/',
    },
  ],
  feedbackEmail: 'want48251@gmail.com',
  supportTitle: 'Dukung RWNT yuk',
} as const;

export const DEFAULT_SETTINGS: ExamSettings = {
  language: 'id',
  uiStyle: 'standard',
  dayPeriod: 'siang',
  colorPalette: 'soft-sage-sand',
  toneTemperature: 'neutral',
  toneBalance: 0,
  defaultSessionTitle: 'Ujian Sekolah',
  enforceFullscreen: true,
  strictFloatingAppStop: true,
  lowSpecMode: 'auto',
};

function parsePalette(val: unknown): ColorPaletteId {
  return normalizeCoreAccentId(val);
}

function parseUiStyle(val: unknown): UiStyleMode {
  if (val === 'liquid_glass' || val === 'liquid-glass') {
    return 'liquid_glass';
  }
  if (
    val === 'standard' ||
    val === 'autumn' ||
    val === 'robot' ||
    val === 'retro'
  ) {
    return val;
  }
  if (val === 'dark' || val === 'daylight') {
    return 'standard';
  }
  return 'standard';
}

function parseDayPeriod(val: unknown, rawUiStyle: unknown): 'siang' | 'malam' {
  if (val === 'malam' || val === 'siang') {
    return val;
  }
  if (rawUiStyle === 'dark') {
    return 'malam';
  }
  return 'siang';
}

function parseToneTemperature(val: unknown): ToneTemperaturePreset {
  if (val === 'warm' || val === 'dingin' || val === 'custom') {
    return val;
  }
  return 'neutral';
}

function parseToneBalance(val: unknown): number {
  const num = typeof val === 'string' ? Number(val) : typeof val === 'number' ? val : 0;
  if (!Number.isFinite(num)) return 0;
  return Math.max(-100, Math.min(100, Math.round(num)));
}

export interface StoredAccentSlotValues {
  sage: number;
  terracotta: number;
  slate: number;
}

export const DEFAULT_STORED_ACCENT_SLOTS: StoredAccentSlotValues = {
  sage: 0,
  terracotta: 0,
  slate: 0,
};

export function loadAccentSlotValues(): StoredAccentSlotValues {
  try {
    const raw = localStorage.getItem(ACCENT_SLOTS_KEY);
    if (!raw) return { ...DEFAULT_STORED_ACCENT_SLOTS };
    const parsed = JSON.parse(raw) as Partial<StoredAccentSlotValues>;
    return {
      sage: parseToneBalance(parsed.sage),
      terracotta: parseToneBalance(parsed.terracotta),
      slate: parseToneBalance(parsed.slate),
    };
  } catch {
    return { ...DEFAULT_STORED_ACCENT_SLOTS };
  }
}

export function saveAccentSlotValues(values: StoredAccentSlotValues): void {
  const clean: StoredAccentSlotValues = {
    sage: parseToneBalance(values.sage),
    terracotta: parseToneBalance(values.terracotta),
    slate: parseToneBalance(values.slate),
  };
  try {
    localStorage.setItem(ACCENT_SLOTS_KEY, JSON.stringify(clean));
  } catch {
    // Abaikan jika kuota penyimpanan peramban penuh
  }
}

export function loadSettings(): ExamSettings {
  try {
    let raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_SETTINGS_KEYS) {
        raw = localStorage.getItem(legacyKey);
        if (raw) break;
      }
    }
    const parsed = (raw ? JSON.parse(raw) : {}) as Partial<ExamSettings>;
    const storedDayPeriod = localStorage.getItem(DAY_PERIOD_KEY);
    const storedUiStyle = localStorage.getItem(UI_STYLE_KEY);
    const storedPalette = localStorage.getItem(COLOR_PALETTE_KEY);
    const storedToneTemp = localStorage.getItem(TONE_TEMP_KEY);
    const storedToneBalance = localStorage.getItem(TONE_BALANCE_KEY);

    return {
      language: parsed.language === 'en' ? 'en' : 'id',
      uiStyle: parseUiStyle(storedUiStyle ?? parsed.uiStyle),
      dayPeriod: parseDayPeriod(storedDayPeriod ?? parsed.dayPeriod, storedUiStyle ?? parsed.uiStyle),
      colorPalette: parsePalette(storedPalette ?? parsed.colorPalette),
      toneTemperature: parseToneTemperature(storedToneTemp ?? parsed.toneTemperature),
      toneBalance: parseToneBalance(storedToneBalance ?? parsed.toneBalance),
      defaultSessionTitle:
        typeof parsed.defaultSessionTitle === 'string' && parsed.defaultSessionTitle.trim()
          ? parsed.defaultSessionTitle.trim()
          : DEFAULT_SETTINGS.defaultSessionTitle,
      enforceFullscreen: true,
      strictFloatingAppStop: true,
      lowSpecMode:
        parsed.lowSpecMode === 'on' || parsed.lowSpecMode === 'off'
          ? parsed.lowSpecMode
          : 'auto',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ExamSettings): void {
  const normalized: ExamSettings = {
    ...settings,
    uiStyle: parseUiStyle(settings.uiStyle),
    dayPeriod: parseDayPeriod(settings.dayPeriod, settings.uiStyle),
    colorPalette: parsePalette(settings.colorPalette),
    toneTemperature: parseToneTemperature(settings.toneTemperature),
    toneBalance: parseToneBalance(settings.toneBalance),
    enforceFullscreen: true,
    strictFloatingAppStop: true,
  };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
    localStorage.setItem(DAY_PERIOD_KEY, normalized.dayPeriod);
    localStorage.setItem(UI_STYLE_KEY, normalized.uiStyle);
    localStorage.setItem(COLOR_PALETTE_KEY, normalized.colorPalette);
    localStorage.setItem(TONE_TEMP_KEY, normalized.toneTemperature);
    localStorage.setItem(TONE_BALANCE_KEY, String(normalized.toneBalance));
  } catch {
    // Abaikan jika kuota penyimpanan peramban penuh
  }
  saveAppSettings({
    uiStyle: mapUiStyleToMaster(normalized.uiStyle),
    accent: normalized.colorPalette,
    lowSpecMode: normalized.lowSpecMode === 'on',
    soundAlarmEnabled: true,
  });
}

/**
 * Sidik jari satu-arah (FNV-1a 64-bit) dari tautan sesi yang sudah diselesaikan.
 * Tidak menyimpan tautan asli sehingga privasi/keamanan tautan ujian tetap terjaga.
 */
function hashUrlFingerprint(normalizedUrl: string): string {
  const input = normalizedUrl.trim().toLowerCase();
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}_${input.length}`;
}

function loadCompletedHashes(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_SESSION_HASHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function isUrlSessionCompleted(normalizedUrl: string): boolean {
  const fp = hashUrlFingerprint(normalizedUrl);
  return loadCompletedHashes().includes(fp);
}

export function markUrlSessionCompleted(normalizedUrl: string): void {
  const fp = hashUrlFingerprint(normalizedUrl);
  const existing = loadCompletedHashes();
  if (!existing.includes(fp)) {
    const updated = [fp, ...existing].slice(0, 100);
    localStorage.setItem(COMPLETED_SESSION_HASHES_KEY, JSON.stringify(updated));
  }
}

function sanitizeHistoryRecord(record: ExamHistoryRecord): ExamHistoryRecord {
  return {
    id: String(record.id),
    sessionTitle: String(record.sessionTitle || 'Sesi Ujian'),
    startedAt: String(record.startedAt),
    endedAt: String(record.endedAt),
    durationSeconds: Math.max(0, Math.round(Number(record.durationSeconds) || 0)),
    status: record.status === 'Selesai' || !record.status ? 'Selesai' : 'Selesai',
    unauthorizedExitAttempts: Math.max(0, Math.round(Number(record.unauthorizedExitAttempts) || 0)),
    statusBarOrScreenExitAttempts: Math.max(
      0,
      Math.round(Number(record.statusBarOrScreenExitAttempts) || 0)
    ),
    homeOrHardExitTriggered: Boolean(record.homeOrHardExitTriggered),
    terminationReason: record.terminationReason || 'normal',
  };
}

export function loadHistory(): ExamHistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => sanitizeHistoryRecord(item as ExamHistoryRecord));
  } catch {
    return [];
  }
}

export function appendHistoryRecord(record: ExamHistoryRecord): ExamHistoryRecord[] {
  const existing = loadHistory();
  const clean = sanitizeHistoryRecord(record);
  const updated = [clean, ...existing];
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  ensureHistoryCycleAnchor();
  appendExamHistory({
    id: clean.id,
    examName: clean.sessionTitle,
    url: '',
    startedAt: Date.parse(clean.startedAt) || Date.now(),
    finishedAt: Date.parse(clean.endedAt) || Date.now(),
    durationSec: clean.durationSeconds,
    status: 'Selesai',
    lightExitCount: clean.unauthorizedExitAttempts,
    hardExitTriggered: Boolean(clean.homeOrHardExitTriggered),
  });
  return updated;
}

export function ensureHistoryCycleAnchor(): number {
  const raw = localStorage.getItem(HISTORY_LOCK_KEY);
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) {
    const now = Date.now();
    localStorage.setItem(HISTORY_LOCK_KEY, String(now));
    return now;
  }
  return parsed;
}

export function getHistoryDeleteLockInfo(nowMs: number = Date.now()): HistoryDeleteLockInfo {
  const lastCycleAtMs = ensureHistoryCycleAnchor();
  const unlockAtMs = lastCycleAtMs + SEVEN_DAYS_MS;
  const remainingMs = Math.max(0, unlockAtMs - nowMs);
  const isLocked = remainingMs > 0;

  const remainingDays = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const remainingHours = Math.floor(
    (remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)
  );
  const remainingMinutes = Math.ceil((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

  return {
    isLocked,
    lastCycleAtMs,
    unlockAtMs,
    remainingMs,
    remainingDays,
    remainingHours,
    remainingMinutes,
  };
}

export function clearHistoryIfUnlocked(nowMs: number = Date.now()): {
  cleared: boolean;
  lockInfo: HistoryDeleteLockInfo;
} {
  const lockInfo = getHistoryDeleteLockInfo(nowMs);
  if (lockInfo.isLocked) {
    return { cleared: false, lockInfo };
  }

  localStorage.setItem(HISTORY_KEY, JSON.stringify([]));
  localStorage.setItem(HISTORY_LOCK_KEY, String(nowMs));
  return {
    cleared: true,
    lockInfo: getHistoryDeleteLockInfo(nowMs),
  };
}
