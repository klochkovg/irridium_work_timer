import { describe, expect, it } from 'vitest'
import {
  addCompletedWork,
  countForToday,
  localDateKey,
  nextPhase,
  phaseDurationMs,
} from './session'
import { DEFAULT_SETTINGS } from './settings'

const settings = { ...DEFAULT_SETTINGS }

describe('phaseDurationMs', () => {
  it('converts the configured minutes to ms', () => {
    expect(phaseDurationMs('work', settings)).toBe(25 * 60_000)
    expect(phaseDurationMs('shortBreak', settings)).toBe(5 * 60_000)
    expect(phaseDurationMs('longBreak', settings)).toBe(15 * 60_000)
  })
})

describe('nextPhase', () => {
  it('runs work → short break three times, then a long break on the 4th', () => {
    let phase = nextPhase('work', 0, settings)
    const seen: string[] = []
    for (let i = 0; i < 8; i++) {
      seen.push(phase.phase)
      phase = nextPhase(phase.phase, phase.workSessionsInCycle, settings)
    }
    expect(seen).toEqual([
      'shortBreak', 'work',
      'shortBreak', 'work',
      'shortBreak', 'work',
      'longBreak', 'work',
    ])
  })

  it('resets the cycle counter after a long break', () => {
    expect(nextPhase('longBreak', 4, settings)).toEqual({ phase: 'work', workSessionsInCycle: 0 })
  })

  it('keeps the counter across a short break', () => {
    expect(nextPhase('shortBreak', 2, settings)).toEqual({ phase: 'work', workSessionsInCycle: 2 })
  })

  it('respects a custom cycle length', () => {
    const two = { ...settings, sessionsBeforeLongBreak: 2 }
    expect(nextPhase('work', 0, two).phase).toBe('shortBreak')
    expect(nextPhase('work', 1, two).phase).toBe('longBreak')
  })
})

describe('daily count', () => {
  const morning = new Date(2026, 11, 11, 9, 0).getTime()
  const evening = new Date(2026, 11, 11, 23, 59).getTime()
  const nextDay = new Date(2026, 11, 12, 0, 1).getTime()

  it('uses the local date', () => {
    expect(localDateKey(morning)).toBe('2026-12-11')
  })

  it('counts up within a day', () => {
    const one = addCompletedWork(null, morning)
    const two = addCompletedWork(one, evening)
    expect(two).toEqual({ date: '2026-12-11', count: 2 })
    expect(countForToday(two, evening)).toBe(2)
  })

  it('starts from zero on a new day', () => {
    const yesterday = { date: '2026-12-11', count: 5 }
    expect(countForToday(yesterday, nextDay)).toBe(0)
    expect(addCompletedWork(yesterday, nextDay)).toEqual({ date: '2026-12-12', count: 1 })
  })
})
