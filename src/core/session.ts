// Pure TS: no Vue or Capacitor imports in src/core/.
// Phases, their durations, the work → break cycle, and the daily count.

import type { Settings } from './settings'

export type Phase = 'work' | 'shortBreak' | 'longBreak'

const MINUTE_MS = 60_000

export function phaseDurationMs(phase: Phase, settings: Settings): number {
  switch (phase) {
    case 'work':
      return settings.workMinutes * MINUTE_MS
    case 'shortBreak':
      return settings.shortBreakMinutes * MINUTE_MS
    case 'longBreak':
      return settings.longBreakMinutes * MINUTE_MS
  }
}

/**
 * Decide what comes after `phase`.
 *
 * `workSessionsInCycle` counts work sessions finished since the last long break.
 * Returns the next phase and the updated counter (reset to 0 after a long break).
 */
export function nextPhase(
  phase: Phase,
  workSessionsInCycle: number,
  settings: Settings,
): { phase: Phase; workSessionsInCycle: number } {
  if (phase !== 'work') {
    // Any break leads back to work. A long break closes the cycle.
    return {
      phase: 'work',
      workSessionsInCycle: phase === 'longBreak' ? 0 : workSessionsInCycle,
    }
  }
  const done = workSessionsInCycle + 1
  return {
    phase: done >= settings.sessionsBeforeLongBreak ? 'longBreak' : 'shortBreak',
    workSessionsInCycle: done,
  }
}

// --- Daily count of completed work sessions ---

export interface DailyCount {
  /** Local calendar day, `YYYY-MM-DD`. */
  date: string
  count: number
}

/** `YYYY-MM-DD` in the device's local time zone (not UTC). */
export function localDateKey(now: number): string {
  const d = new Date(now)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

/** Today's count; a stored count from an earlier day reads as 0. */
export function countForToday(daily: DailyCount | null, now: number): number {
  return daily && daily.date === localDateKey(now) ? daily.count : 0
}

/** Add one completed work session, starting fresh on a new day. */
export function addCompletedWork(daily: DailyCount | null, now: number): DailyCount {
  return { date: localDateKey(now), count: countForToday(daily, now) + 1 }
}
