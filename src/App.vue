<script setup lang="ts">
import { useTimer } from './composables/useTimer'
import TimerDisplay from './components/TimerDisplay.vue'
import Controls from './components/Controls.vue'
import SettingsPanel from './components/SettingsPanel.vue'

const t = useTimer()
// Destructure refs so the template unwraps them (template only auto-unwraps top-level refs).
const { state, settings, status, clock, todayCount } = t
</script>

<template>
  <main :class="state.phase === 'work' ? 'phase-work' : 'phase-break'">
    <TimerDisplay
      :clock="clock"
      :phase="state.phase"
      :status="status"
      :work-sessions-in-cycle="state.workSessionsInCycle"
      :sessions-before-long-break="settings.sessionsBeforeLongBreak"
      :today-count="todayCount"
    />
    <Controls
      :status="status"
      @start="t.start"
      @pause="t.pause"
      @resume="t.resume"
      @skip="t.skip"
      @reset="t.reset"
    />
    <SettingsPanel :settings="settings" @update="t.updateSettings" />
  </main>
</template>

<style scoped>
main {
  max-width: 28rem;
  margin: 3rem auto;
  padding: 0 1rem;
}
/* Breaks use a calmer accent; child components read var(--accent). */
.phase-break {
  --accent: var(--break);
}
</style>
