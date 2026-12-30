import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      // Plain logic needs no browser, and starting a pretended one is most of the time a test file takes.
      { test: { name: 'unit', environment: 'node', include: ['tests/unit/**/*.test.ts'] } },
      {
        plugins: [react()],
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['tests/unit/**/*.test.tsx'],
          setupFiles: ['tests/unit/setup.ts'],
          testTimeout: 15_000,
        },
      },
      { test: { name: 'db', environment: 'node', include: ['tests/db/**/*.test.ts'], testTimeout: 20_000, hookTimeout: 30_000 } },
    ],
  },
})
