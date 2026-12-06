/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    // Core logic is plain TS, so tests run in Node (no browser DOM needed).
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
