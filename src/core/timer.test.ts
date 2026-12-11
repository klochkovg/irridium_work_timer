import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './settings'
import {
  INITIAL_STATE,
  complete,
  isExpired,
  pause,
  remainingMs,
  reset,
  resume,
  skip,
  start,
  status,
  type TimerState,
} from './timer'

const MIN = 60_000
const T0 = 1_000_000_000_000 // arbitrary fixed "now"
const settings = { ...DEFAULT_SETTINGS }
const auto = { ...DEFAULT_SETTINGS, autoStartNext: true }

describe('start', () => {
  it('is idle with the full duration before starting', () => {
    expect(status(INITIAL_STATE)).toBe('idle')
    expect(remainingMs(INITIAL_STATE, settings, T0)).toBe(25 * MIN)
  })

  it('sets endsAt from the phase duration', () => {
    const s = start(INITIAL_STATE, settings, T0)
    expect(status(s)).toBe('running')
    expect(s.endsAt).toBe(T0 + 25 * MIN)
    expect(remainingMs(s, settings, T0 + 10 * MIN)).toBe(15 * MIN)
  })

  it('does not restart a running phase', () => {
    const s = start(INITIAL_STATE, settings, T0)
    expect(start(s, settings, T0 + MIN)).toBe(s)
  })

  it('never reports negative remaining time', () => {
    const s = start(INITIAL_STATE, settings, T0)
    expect(remainingMs(s, settings, T0 + 30 * MIN)).toBe(0)
  })
})

describe('pause / resume', () => {
  it('freezes the remaining time while paused', () => {
    const running = start(INITIAL_STATE, settings, T0)
    const paused = pause(running, T0 + 10 * MIN)
    expect(status(paused)).toBe('paused')
    expect(paused.endsAt).toBeNull()
    // Time passing while paused changes nothing.
    expect(remainingMs(paused, settings, T0 + 60 * MIN)).toBe(15 * MIN)
  })

  it('resumes with a new endsAt based on the frozen time', () => {
    const paused = pause(start(INITIAL_STATE, settings, T0), T0 + 10 * MIN)
    const resumed = resume(paused, T0 + 60 * MIN)
    expect(status(resumed)).toBe('running')
    expect(resumed.endsAt).toBe(T0 + 75 * MIN)
    expect(resumed.pausedRemainingMs).toBeNull()
  })

  it('handles several pause/resume rounds', () => {
    let s = start(INITIAL_STATE, settings, T0)
    s = pause(s, T0 + 5 * MIN) //  20 min left
    s = resume(s, T0 + 7 * MIN) // ends at +27
    s = pause(s, T0 + 12 * MIN) // 15 min left
    s = resume(s, T0 + 20 * MIN) // ends at +35
    expect(s.endsAt).toBe(T0 + 35 * MIN)
  })

  it('ignores pause when not running and resume when not paused', () => {
    expect(pause(INITIAL_STATE, T0)).toBe(INITIAL_STATE)
    const running = start(INITIAL_STATE, settings, T0)
    expect(resume(running, T0)).toBe(running)
  })
})

describe('phase rollover', () => {
  it('detects expiry exactly at endsAt', () => {
    const s = start(INITIAL_STATE, settings, T0)
    expect(isExpired(s, T0 + 25 * MIN - 1)).toBe(false)
    expect(isExpired(s, T0 + 25 * MIN)).toBe(true)
  })

  it('finishing work goes to an idle short break and counts the session', () => {
    const s = start(INITIAL_STATE, settings, T0)
    const t = complete(s, settings, T0 + 25 * MIN)
    expect(t.finished).toBe('work')
    expect(t.completedWork).toBe(true)
    expect(t.state).toEqual({
      phase: 'shortBreak',
      endsAt: null,
      pausedRemainingMs: null,
      workSessionsInCycle: 1,
    })
  })

  it('finishing a break does not count as completed work', () => {
    const brk: TimerState = { ...INITIAL_STATE, phase: 'shortBreak', workSessionsInCycle: 1 }
    const t = complete(start(brk, settings, T0), settings, T0 + 5 * MIN)
    expect(t.completedWork).toBe(false)
    expect(t.state.phase).toBe('work')
  })

  it('auto-starts the next phase when enabled', () => {
    const s = start(INITIAL_STATE, auto, T0)
    const t = complete(s, auto, T0 + 25 * MIN)
    expect(status(t.state)).toBe('running')
    expect(t.state.endsAt).toBe(T0 + 30 * MIN)
  })

  it('reaches a long break after 4 completed work sessions, then starts a new cycle', () => {
    let s: TimerState = { ...INITIAL_STATE }
    let now = T0
    const phases: string[] = []
    for (let i = 0; i < 8; i++) {
      s = start(s, settings, now)
      now = s.endsAt!
      s = complete(s, settings, now).state
      phases.push(s.phase)
    }
    expect(phases).toEqual([
      'shortBreak', 'work', 'shortBreak', 'work',
      'shortBreak', 'work', 'longBreak', 'work',
    ])
    expect(s.workSessionsInCycle).toBe(0)
  })
})

describe('skip', () => {
  it('moves on without counting a completed work session', () => {
    const s = start(INITIAL_STATE, settings, T0)
    const t = skip(s, settings, T0 + MIN)
    expect(t.completedWork).toBe(false)
    expect(t.state.phase).toBe('shortBreak')
    expect(status(t.state)).toBe('idle')
  })

  it('still advances the cycle, so a long break comes after 4 work slots', () => {
    const third: TimerState = { ...INITIAL_STATE, workSessionsInCycle: 3 }
    expect(skip(third, settings, T0).state.phase).toBe('longBreak')
  })

  it('works from a paused state too', () => {
    const paused = pause(start(INITIAL_STATE, settings, T0), T0 + MIN)
    const t = skip(paused, settings, T0 + 2 * MIN)
    expect(t.state.pausedRemainingMs).toBeNull()
    expect(t.state.phase).toBe('shortBreak')
  })
})

describe('reset', () => {
  it('returns to an idle work session at the start of the cycle', () => {
    expect(reset()).toEqual(INITIAL_STATE)
  })
})

describe('reload after endsAt', () => {
  // Simulates: the state was persisted, the app was closed, and it is
  // reopened later. We round-trip through JSON like localStorage would.
  const reload = (s: TimerState): TimerState => JSON.parse(JSON.stringify(s))

  it('finishes the persisted phase instead of restarting it', () => {
    const running = start(INITIAL_STATE, settings, T0)
    const restored = reload(running)
    const reopenedAt = T0 + 3 * 60 * MIN // 3 hours later

    expect(isExpired(restored, reopenedAt)).toBe(true)
    const t = complete(restored, settings, reopenedAt)
    expect(t.finished).toBe('work')
    expect(t.completedWork).toBe(true)
    expect(t.state.phase).toBe('shortBreak')
    expect(status(t.state)).toBe('idle')
  })

  it('with auto-start, finishes only one phase and starts the next one now', () => {
    const restored = reload(start(INITIAL_STATE, auto, T0))
    const reopenedAt = T0 + 3 * 60 * MIN
    const t = complete(restored, auto, reopenedAt)
    expect(t.state.phase).toBe('shortBreak')
    expect(t.state.endsAt).toBe(reopenedAt + 5 * MIN)
    expect(isExpired(t.state, reopenedAt)).toBe(false)
  })

  it('keeps a phase running if endsAt is still in the future', () => {
    const restored = reload(start(INITIAL_STATE, settings, T0))
    expect(isExpired(restored, T0 + 10 * MIN)).toBe(false)
    expect(remainingMs(restored, settings, T0 + 10 * MIN)).toBe(15 * MIN)
  })

  it('keeps a paused phase paused, regardless of how much time passed', () => {
    const restored = reload(pause(start(INITIAL_STATE, settings, T0), T0 + 10 * MIN))
    const later = T0 + 24 * 60 * MIN
    expect(isExpired(restored, later)).toBe(false)
    expect(remainingMs(restored, settings, later)).toBe(15 * MIN)
  })
})
