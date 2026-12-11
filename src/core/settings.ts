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
