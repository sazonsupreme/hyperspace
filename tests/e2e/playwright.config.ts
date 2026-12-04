import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests against the running app: the production build, never the dev
 * server. `pnpm e2e` runs them; HS_WEB_URL points them somewhere else.
 *
 * The repo's `.env` is read first, so a copy that runs on its own ports is
 * tested on those ports with no extra settings. A value already set in the
 * shell wins over the file.
 *
 * The browser is the Chromium Playwright downloads (`pnpm --filter
 * @hyperspace/e2e exec playwright install chromium`, into your home folder,
 * no admin rights). If that download is blocked, set HS_E2E_CHANNEL=chrome or
 * msedge to drive a browser that is already installed.
 */
const envFile = join(import.meta.dirname, '..', '..', '.env')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const channel = process.env.HS_E2E_CHANNEL

export default defineConfig({
  testDir: './specs',
  outputDir: './test-results',
  forbidOnly: true,
  retries: 0,
  // One at a time. The tests share the seeded users and the running stack: two sign-ins of one
  // account at the same moment can lose one of the two sessions.
  workers: 1,
  reporter: [['list']],
  timeout: 30_000,
  expect: { timeout: 7_000 },
  use: {
    // `localhost`, not 127.0.0.1: a browser honours the session cookie's same-site rule on localhost without HTTPS.
    baseURL: process.env.HS_WEB_URL ?? `http://localhost:${process.env.HS_WEB_PORT ?? '3000'}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Screens are built for a laptop: 1280 px and wider.
    viewport: { width: 1440, height: 900 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...(channel ? { channel } : {}) } }],
})
