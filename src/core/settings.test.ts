import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './settings'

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
