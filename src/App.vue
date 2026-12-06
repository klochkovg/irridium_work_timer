<script setup lang="ts">
import { DEFAULT_SETTINGS } from './core/settings'
</script>

<template>
  <main>
    <h1>Irridium</h1>
    <p>Scaffold is running. Work session: {{ DEFAULT_SETTINGS.workMinutes }} min.</p>
  </main>
</template>

<style scoped>
main {
  max-width: 32rem;
  margin: 4rem auto;
  padding: 0 1rem;
  text-align: center;
}
</style>
