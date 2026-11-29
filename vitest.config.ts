import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts: tests need none of its router/devtools plugins.
export default defineConfig({ test: { include: ['src/**/*.test.ts'] } })
