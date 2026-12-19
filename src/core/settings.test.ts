import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings'

describe('DEFAULT_SETTINGS', () => {
  it('uses the classic 25/5/15 pomodoro with a long break every 4 sessions', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      workMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      autoStartNext: false,
    })
  })
})

describe('sanitizeSettings', () => {
  it('fills missing values from the defaults', () => {
    expect(sanitizeSettings({})).toEqual(DEFAULT_SETTINGS)
    expect(sanitizeSettings({ workMinutes: 50 })).toEqual({ ...DEFAULT_SETTINGS, workMinutes: 50 })
  })

  it('clamps out-of-range values and rounds to whole minutes', () => {
    const s = sanitizeSettings({
      workMinutes: 0,
      shortBreakMinutes: 999,
      longBreakMinutes: 14.6,
      sessionsBeforeLongBreak: -3,
    })
    expect(s.workMinutes).toBe(1)
    expect(s.shortBreakMinutes).toBe(60)
    expect(s.longBreakMinutes).toBe(15)
    expect(s.sessionsBeforeLongBreak).toBe(1)
  })

  it('falls back to defaults for NaN and wrong types', () => {
    const s = sanitizeSettings({
      workMinutes: NaN,
      shortBreakMinutes: '7' as unknown as number,
      autoStartNext: 'yes' as unknown as boolean,
    })
    expect(s.workMinutes).toBe(25)
    expect(s.shortBreakMinutes).toBe(5)
    expect(s.autoStartNext).toBe(false)
  })

  it('keeps a valid autoStartNext', () => {
    expect(sanitizeSettings({ autoStartNext: true }).autoStartNext).toBe(true)
  })
})
