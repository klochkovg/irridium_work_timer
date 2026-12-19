<script setup lang="ts">
import { computed } from 'vue'
import type { Phase } from '../core/session'
import type { TimerStatus } from '../core/timer'
import { phaseLabel } from '../core/format'

const props = defineProps<{
  clock: string
  phase: Phase
  status: TimerStatus
  workSessionsInCycle: number
  sessionsBeforeLongBreak: number
  todayCount: number
}>()

// One dot per work session in the cycle; filled = finished.
const dots = computed(() =>
  Array.from({ length: props.sessionsBeforeLongBreak }, (_, i) => i < props.workSessionsInCycle),
)
</script>

<template>
  <section class="display">
    <p class="phase">
      {{ phaseLabel(phase) }}<span v-if="status === 'paused'"> · paused</span>
    </p>
    <p class="clock" :class="{ paused: status === 'paused' }">{{ clock }}</p>
    <p class="cycle" aria-label="Work sessions in this cycle">
      <span v-for="(done, i) in dots" :key="i" class="dot" :class="{ done }" />
    </p>
    <p class="today">{{ todayCount }} {{ todayCount === 1 ? 'session' : 'sessions' }} today</p>
  </section>
</template>

<style scoped>
.display {
  text-align: center;
}
.phase {
  margin: 0;
  font-size: 1.25rem;
  color: var(--accent);
  font-weight: 600;
}
.clock {
  margin: 0.25rem 0;
  font-size: clamp(4rem, 22vw, 8rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.clock.paused {
  opacity: 0.5;
}
.cycle {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin: 1rem 0 0.5rem;
}
.dot {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  border: 2px solid var(--accent);
}
.dot.done {
  background: var(--accent);
}
.today {
  margin: 0;
  color: var(--muted);
}
</style>
