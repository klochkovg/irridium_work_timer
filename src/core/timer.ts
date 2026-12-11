// Pure TS: no Vue or Capacitor imports in src/core/.
//
// The timer runs on timestamps, never on ticks. Every function takes `now`
// (ms since epoch) as an argument instead of calling Date.now(), so tests can
// control time and the caller decides when to re-evaluate.
//
// All functions are pure: they return a new state and never mutate the input.

import { nextPhase, phaseDurationMs, type Phase } from './session'
import type { Settings } from './settings'

/**
 * The state that gets persisted. Exactly one of these is true:
 * - idle:    endsAt === null && pausedRemainingMs === null
 * - running: endsAt !== null
 * - paused:  pausedRemainingMs !== null
 */
export interface TimerState {
  phase: Phase
  /** When the running phase ends (ms since epoch). */
  endsAt: number | null
  /** Time left when paused. */
  pausedRemainingMs: number | null
  /** Work sessions finished since the last long break. */
  workSessionsInCycle: number
}

export type TimerStatus = 'idle' | 'running' | 'paused'

export const INITIAL_STATE: Readonly<TimerState> = {
  phase: 'work',
  endsAt: null,
  pausedRemainingMs: null,
  workSessionsInCycle: 0,
}

export function status(state: TimerState): TimerStatus {
  if (state.endsAt !== null) return 'running'
  if (state.pausedRemainingMs !== null) return 'paused'
  return 'idle'
}

/** Time left in the current phase. Never negative. */
export function remainingMs(state: TimerState, settings: Settings, now: number): number {
  switch (status(state)) {
    case 'running':
      return Math.max(0, state.endsAt! - now)
    case 'paused':
      return state.pausedRemainingMs!
    case 'idle':
      return phaseDurationMs(state.phase, settings)
  }
}

/** True when a running phase has reached its end and should be completed. */
export function isExpired(state: TimerState, now: number): boolean {
  return state.endsAt !== null && state.endsAt <= now
}

/** Start the current phase from its full duration. No-op unless idle. */
export function start(state: TimerState, settings: Settings, now: number): TimerState {
  if (status(state) !== 'idle') return state
  return { ...state, endsAt: now + phaseDurationMs(state.phase, settings) }
}

/** Freeze the remaining time. No-op unless running. */
export function pause(state: TimerState, now: number): TimerState {
  if (status(state) !== 'running') return state
  return {
    ...state,
    endsAt: null,
    pausedRemainingMs: Math.max(0, state.endsAt! - now),
  }
}

/** Continue from the frozen remaining time. No-op unless paused. */
export function resume(state: TimerState, now: number): TimerState {
  if (status(state) !== 'paused') return state
  return {
    ...state,
    endsAt: now + state.pausedRemainingMs!,
    pausedRemainingMs: null,
  }
}

/** Back to the very start: an idle work session, new cycle. */
export function reset(): TimerState {
  return { ...INITIAL_STATE }
}

export interface Transition {
  state: TimerState
  /** The phase that just ended. */
  finished: Phase
  /** True only when a work phase ran to zero (counts toward the daily total). */
  completedWork: boolean
}

/**
 * Finish the current phase because its time ran out.
 *
 * Call this when `isExpired(state, now)`, including on startup after a reload:
 * the persisted phase is finished (not restarted), even if `endsAt` was long ago.
 *
 * With `autoStartNext`, the next phase starts at `now`. It deliberately does not
 * start at the old `endsAt`: after hours away we finish one phase, not replay
 * a chain of phases nobody actually worked through.
 */
export function complete(state: TimerState, settings: Settings, now: number): Transition {
  return advance(state, settings, now, true)
}

/**
 * Skip to the next phase right away. A skipped work session still moves the
 * cycle forward (so a long break still comes), but doesn't count as completed.
 */
export function skip(state: TimerState, settings: Settings, now: number): Transition {
  return advance(state, settings, now, false)
}

function advance(
  state: TimerState,
  settings: Settings,
  now: number,
  ranToZero: boolean,
): Transition {
  const next = nextPhase(state.phase, state.workSessionsInCycle, settings)
  const idle: TimerState = {
    phase: next.phase,
    endsAt: null,
    pausedRemainingMs: null,
    workSessionsInCycle: next.workSessionsInCycle,
  }
  return {
    state: settings.autoStartNext ? start(idle, settings, now) : idle,
    finished: state.phase,
    completedWork: ranToZero && state.phase === 'work',
  }
}
