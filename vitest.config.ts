import { defineConfig } from 'vitest/config'

// One project per workspace, so `pnpm test:unit` runs without a database.
// The repository project talks to Postgres and resets its own test database,
// so its files run one at a time.
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'schema', root: './packages/schema', include: ['test/**/*.test.ts'] } },
      { test: { name: 'logger', root: './packages/logger', include: ['test/**/*.test.ts'] } },
      { test: { name: 'seed', root: './packages/seed', include: ['test/**/*.test.ts'] } },
      { test: { name: 'web', root: './apps/web', include: ['test/**/*.test.ts'] } },
      { test: { name: 'mocks', root: './services/mocks', include: ['test/**/*.test.ts'] } },
      {
        test: {
          name: 'repository',
          root: './packages/repository',
          include: ['test/**/*.test.ts'],
          fileParallelism: false,
          testTimeout: 60_000,
          hookTimeout: 180_000,
        },
      },
    ],
  },
})
