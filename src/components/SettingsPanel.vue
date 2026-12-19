<script setup lang="ts">
import { nextTick } from 'vue'
import type { Settings } from '../core/settings'

const props = defineProps<{ settings: Settings }>()
const emit = defineEmits<{ update: [partial: Partial<Settings>] }>()

type NumberKey = 'workMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'sessionsBeforeLongBreak'

const fields: { key: NumberKey; label: string }[] = [
  { key: 'workMinutes', label: 'Work (min)' },
  { key: 'shortBreakMinutes', label: 'Short break (min)' },
  { key: 'longBreakMinutes', label: 'Long break (min)' },
  { key: 'sessionsBeforeLongBreak', label: 'Sessions before long break' },
]

// `change` fires on blur or Enter, not on every keystroke.
function onNumber(key: NumberKey, e: Event) {
  const input = e.target as HTMLInputElement
  // Empty or unparsable input is ignored; otherwise the composable clamps it.
  if (!Number.isNaN(input.valueAsNumber)) emit('update', { [key]: input.valueAsNumber })
  // Show the value actually stored (e.g. 999 → 60). Wait one render so the
  // new prop has arrived; Vue won't re-render if the stored value didn't change.
  nextTick(() => (input.value = String(props.settings[key])))
}
</script>

<template>
  <details class="settings">
    <summary>Settings</summary>
    <label v-for="f in fields" :key="f.key">
      <span>{{ f.label }}</span>
      <input
        type="number"
        min="1"
        :value="settings[f.key]"
        @change="onNumber(f.key, $event)"
      />
    </label>
    <label class="check">
      <input
        type="checkbox"
        :checked="settings.autoStartNext"
        @change="emit('update', { autoStartNext: ($event.target as HTMLInputElement).checked })"
      />
      <span>Auto-start next phase</span>
    </label>
    <p class="note">Duration changes apply from the next phase.</p>
  </details>
</template>

<style scoped>
.settings {
  text-align: left;
  border-top: 1px solid var(--border);
  padding-top: 1rem;
}
summary {
  cursor: pointer;
  color: var(--muted);
}
label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin: 0.75rem 0;
}
input[type='number'] {
  width: 5rem;
  padding: 0.3rem 0.5rem;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: 6px;
}
.check {
  justify-content: flex-start;
}
.note {
  font-size: 0.85rem;
  color: var(--muted);
}
</style>
