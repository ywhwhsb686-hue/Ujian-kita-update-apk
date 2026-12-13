export interface ExamHistoryRecord {
  id: string;
  examName: string;
  url: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  status: 'Selesai';
  exitAttempts: number;
  homeOrHardExitTriggered: boolean;
}

export interface ExitRuleState {
  lightExitAttempts: number;
  alarmPlaying: boolean;
  alarmEndsAt: number | null;
}

export const LIGHT_EXIT_ALARM_THRESHOLD = 5; // > 5 kali baru bunyi kuat
export const HARD_EXIT_ALARM_DURATION_MS = 15_000; // 15 detik

export function createInitialExitRuleState(): ExitRuleState {
  return {
    lightExitAttempts: 0,
    alarmPlaying: false,
    alarmEndsAt: null,
  };
}

export function registerLightExitAttempt(state: ExitRuleState): {
  nextState: ExitRuleState;
  triggerStrongAlarm: boolean;
} {
  const nextCount = state.lightExitAttempts + 1;
  const triggerStrongAlarm = nextCount > LIGHT_EXIT_ALARM_THRESHOLD;

  return {
    triggerStrongAlarm,
    nextState: {
      lightExitAttempts: nextCount,
      alarmPlaying: triggerStrongAlarm ? true : state.alarmPlaying,
      alarmEndsAt: triggerStrongAlarm
        ? Date.now() + HARD_EXIT_ALARM_DURATION_MS
        : state.alarmEndsAt,
    },
  };
}

export function triggerHomeOrHardExitAlarm(
  state: ExitRuleState,
  durationMs: number = HARD_EXIT_ALARM_DURATION_MS
): ExitRuleState {
  return {
    ...state,
    alarmPlaying: true,
    alarmEndsAt: Date.now() + durationMs,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;

  if (hrs > 0) {
    return `${hrs}j ${mins}m ${secs}d`;
  }
  return `${mins}m ${secs}d`;
}

export function buildFinishedExamHistory(params: {
  examName: string;
  url: string;
  startedAt: number;
  lightExitAttempts: number;
  homeOrHardExitTriggered: boolean;
  now?: number;
}): ExamHistoryRecord {
  const endedAt = params.now ?? Date.now();
  const durationSeconds = Math.max(1, Math.round((endedAt - params.startedAt) / 1000));

  return {
    id: `${endedAt}-${Math.random().toString(36).slice(2, 8)}`,
    examName: params.examName.trim() || 'Ujian Sekolah',
    url: params.url,
    startedAt: params.startedAt,
    endedAt,
    durationSeconds,
    status: 'Selesai',
    exitAttempts: params.lightExitAttempts,
    homeOrHardExitTriggered: params.homeOrHardExitTriggered,
  };
}
