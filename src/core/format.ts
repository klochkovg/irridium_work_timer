// Pure TS: no Vue or Capacitor imports in src/core/.
// Display helpers for the countdown.

import type { Phase } from './session'

/**
 * `MM:SS`, rounding up to whole seconds: a fresh 25-minute phase shows 25:00,
 * and 00:00 appears only when the time has really run out.
 */
export function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000)
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const ss = String(totalSeconds % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export function phaseLabel(phase: Phase): string {
  switch (phase) {
    case 'work':
      return 'Work'
    case 'shortBreak':
      return 'Short break'
    case 'longBreak':
      return 'Long break'
  }
}
