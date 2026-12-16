export type AppTab = 'ujian' | 'riwayat' | 'pengaturan';

export type AppLanguage = 'id' | 'en';
export type ExamDayPeriod = 'siang' | 'malam';
export type UiStyleMode =
  | 'liquid_glass'
  | 'standard'
  | 'dark'
  | 'daylight'
  | 'autumn'
  | 'robot'
  | 'retro';
export type ColorPaletteId =
  | 'sage_sand'
  | 'terracotta_cream'
  | 'slate_mint'
  | 'emerald'
  | 'indigo'
  | 'amber'
  | 'slate'
  | 'sage-olive'
  | 'forest-cream'
  | 'sapphire-slate';

export type TerminationReason =
  | 'normal'
  | 'floating_app'
  | 'screen_exit';

/**
 * Catatan riwayat ujian aman:
 * Secara ketat TIDAK menyimpan atau menyertakan URL/link soal ujian.
 */
export interface ExamHistoryRecord {
  id: string;
  sessionTitle: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  status?: 'Selesai';
  unauthorizedExitAttempts: number;
  statusBarOrScreenExitAttempts: number;
  homeOrHardExitTriggered?: boolean;
  terminationReason: TerminationReason;
}

export type LowSpecModePreference = 'auto' | 'on' | 'off';
export type ToneTemperaturePreset = 'neutral' | 'warm' | 'dingin' | 'custom';

export interface ExamSettings {
  language: AppLanguage;
  uiStyle: UiStyleMode;
  dayPeriod: ExamDayPeriod;
  colorPalette: ColorPaletteId;
  toneTemperature: ToneTemperaturePreset;
  toneBalance: number;
  defaultSessionTitle: string;
  enforceFullscreen: boolean;
  strictFloatingAppStop: boolean;
  lowSpecMode?: LowSpecModePreference;
}

export interface BatteryStatusState {
  levelPercent: number;
  charging: boolean;
  source: 'native_bridge' | 'web_battery_api' | 'simulated_fallback';
}

export type ViolationType = 'back_1' | 'back_2' | 'screen_exit';

export interface ExamSessionState {
  isActive: boolean;
  subjectTitle: string;
  examUrl: string;
  backPressCount: number;
  statusBannerText: string | null;
  alarmDurationSec: 0 | 5 | 10 | 15;
  alarmLoop: boolean;
}

export interface ActiveExamSession {
  id: string;
  sessionTitle: string;
  targetUrl: string;
  startedAtMs: number;
  unauthorizedExitAttempts: number;
  statusBarOrScreenExitAttempts: number;
}

export interface HistoryDeleteLockInfo {
  isLocked: boolean;
  lastCycleAtMs: number;
  unlockAtMs: number;
  remainingMs: number;
  remainingDays: number;
  remainingHours: number;
  remainingMinutes: number;
}
