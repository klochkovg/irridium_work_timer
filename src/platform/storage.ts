// The only module that touches localStorage. Swap this out for a backend later.
// Reads never throw: missing or corrupt data falls back to null / defaults.

import type { TimerState } from '../core/timer'
import type { DailyCount } from '../core/session'
import { sanitizeSettings, type Settings } from '../core/settings'

const KEYS = {
  timer: 'irridium.timer',
  settings: 'irridium.settings',
  daily: 'irridium.daily',
} as const

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or disabled (e.g. some private modes): keep running in memory.
  }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null

const isNumOrNull = (v: unknown) => v === null || typeof v === 'number'

export function loadTimerState(): TimerState | null {
  const v = read(KEYS.timer)
  if (
    !isObject(v) ||
    !['work', 'shortBreak', 'longBreak'].includes(v.phase as string) ||
    !isNumOrNull(v.endsAt) ||
    !isNumOrNull(v.pausedRemainingMs) ||
    typeof v.workSessionsInCycle !== 'number'
  ) {
    return null
  }
  return v as unknown as TimerState
}

export function saveTimerState(state: TimerState): void {
  write(KEYS.timer, state)
}

export function loadSettings(): Settings {
  const v = read(KEYS.settings)
  return sanitizeSettings(isObject(v) ? (v as Partial<Settings>) : {})
}

export function saveSettings(settings: Settings): void {
  write(KEYS.settings, settings)
}

export function loadDaily(): DailyCount | null {
  const v = read(KEYS.daily)
  if (!isObject(v) || typeof v.date !== 'string' || typeof v.count !== 'number') return null
  return { date: v.date, count: v.count }
}

export function saveDaily(daily: DailyCount): void {
  write(KEYS.daily, daily)
}
