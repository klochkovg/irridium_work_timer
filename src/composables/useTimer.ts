// Bridges the pure core (src/core) to Vue reactivity and storage.
//
// The state lives at module level, so every useTimer() call shares one timer
// (like a singleton service in Java). The interval below only refreshes `now`
// so the display re-renders; remaining time is always computed from `endsAt`.

import { computed, ref, watchEffect } from 'vue'
import * as timer from '../core/timer'
import type { TimerState } from '../core/timer'
import { addCompletedWork, countForToday } from '../core/session'
import { sanitizeSettings, type Settings } from '../core/settings'
import { formatClock, phaseLabel } from '../core/format'
import * as storage from '../platform/storage'

const TICK_MS = 250

const state = ref<TimerState>(storage.loadTimerState() ?? timer.reset())
const settings = ref<Settings>(storage.loadSettings())
const daily = ref(storage.loadDaily())
const now = ref(Date.now())

let started = false

/** Replace the timer state and persist it. Every change goes through here. */
function commit(next: TimerState): void {
  state.value = next
  // Refresh `now` too, or the display could briefly show e.g. 25:01 after Start.
  now.value = Date.now()
  storage.saveTimerState(next)
}

/** Finish the running phase if its end time has passed. */
function checkExpiry(): void {
  now.value = Date.now()
  if (!timer.isExpired(state.value, now.value)) return

  const t = timer.complete(state.value, settings.value, now.value)
  if (t.completedWork) {
    daily.value = addCompletedWork(daily.value, now.value)
    storage.saveDaily(daily.value)
  }
  commit(t.state)
  // Milestone 4: notifier + sound for the end of `t.finished` go here.
}

/** Runs once per app: finishes a phase that expired while closed, then ticks. */
function startClock(): void {
  if (started) return
  started = true
  checkExpiry()
  setInterval(checkExpiry, TICK_MS)
  // Background tabs throttle intervals; catch up as soon as the tab is visible.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkExpiry()
  })

  watchEffect(() => {
    document.title =
      status.value === 'idle'
        ? 'Irridium'
        : `${clock.value} · ${phaseLabel(state.value.phase)} — Irridium`
  })
}

const status = computed(() => timer.status(state.value))
const remainingMs = computed(() => timer.remainingMs(state.value, settings.value, now.value))
const clock = computed(() => formatClock(remainingMs.value))
const todayCount = computed(() => countForToday(daily.value, now.value))

export function useTimer() {
  startClock()

  return {
    state,
    settings,
    status,
    remainingMs,
    clock,
    todayCount,

    start: () => commit(timer.start(state.value, settings.value, Date.now())),
    pause: () => commit(timer.pause(state.value, Date.now())),
    resume: () => commit(timer.resume(state.value, Date.now())),
    skip: () => commit(timer.skip(state.value, settings.value, Date.now()).state),
    reset: () => commit(timer.reset()),

    /**
     * Apply new settings. A running or paused phase keeps its end time;
     * new durations apply from the next phase (or right away when idle).
     */
    updateSettings(partial: Partial<Settings>): void {
      settings.value = sanitizeSettings({ ...settings.value, ...partial })
      storage.saveSettings(settings.value)
    },
  }
}
