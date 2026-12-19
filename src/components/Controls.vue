<script setup lang="ts">
import type { TimerStatus } from '../core/timer'

defineProps<{ status: TimerStatus }>()

// Like a Java listener interface: the parent decides what each event does.
const emit = defineEmits<{
  start: []
  pause: []
  resume: []
  skip: []
  reset: []
}>()
</script>

<template>
  <div class="controls">
    <button v-if="status === 'idle'" class="primary" @click="emit('start')">Start</button>
    <button v-else-if="status === 'running'" class="primary" @click="emit('pause')">Pause</button>
    <button v-else class="primary" @click="emit('resume')">Resume</button>
    <button @click="emit('skip')">Skip</button>
    <button @click="emit('reset')">Reset</button>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  margin: 2rem 0;
}
.primary {
  min-width: 8rem;
}
</style>
