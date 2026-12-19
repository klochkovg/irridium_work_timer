// Pure TS: no Vue or Capacitor imports in src/core/.

export interface Settings {
  workMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  /** Number of work sessions before a long break. */
  sessionsBeforeLongBreak: number
  /** Start the next phase automatically when one finishes. */
  autoStartNext: boolean
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsBeforeLongBreak: 4,
  autoStartNext: false,
}

/** Clamp a value to an integer in [min, max]; fall back when it isn't a number. */
function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

/**
 * Turn possibly partial or invalid input (form fields, old stored data) into
 * valid Settings. Missing or non-numeric values fall back to the defaults.
 */
export function sanitizeSettings(input: Partial<Settings>): Settings {
  const d = DEFAULT_SETTINGS
  return {
    workMinutes: clampInt(input.workMinutes, 1, 180, d.workMinutes),
    shortBreakMinutes: clampInt(input.shortBreakMinutes, 1, 60, d.shortBreakMinutes),
    longBreakMinutes: clampInt(input.longBreakMinutes, 1, 60, d.longBreakMinutes),
    sessionsBeforeLongBreak: clampInt(input.sessionsBeforeLongBreak, 1, 12, d.sessionsBeforeLongBreak),
    autoStartNext:
      typeof input.autoStartNext === 'boolean' ? input.autoStartNext : d.autoStartNext,
  }
}
