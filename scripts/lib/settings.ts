/**
 * The local stack's settings, read once: the defaults here, then `.env` when
 * there is one, then the environment. Every script and every service the
 * stack starts gets the same answers.
 */
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'))

const env = (name: string, fallback: string): string => process.env[name] ?? fallback

export const settings = {
  pg: {
    port: Number(env('HS_PG_PORT', '5440')),
    user: env('HS_PG_USER', 'hyperspace'),
    password: env('HS_PG_PASSWORD', 'hyperspace-dev-only'),
    database: 'hyperspace',
    testDatabase: 'hyperspace_test',
  },
  webPort: Number(env('HS_WEB_PORT', '3000')),
  mocksPort: Number(env('HS_MOCKS_PORT', '4010')),
  seedPassword: env('HS_SEED_USER_PASSWORD', 'synthetic-demo-only-0000'),
  controlKey: env('HS_MOCKS_CONTROL_KEY', 'local-control-only'),
}

export const databaseUrl = (database: string = settings.pg.database): string =>
  `postgres://${encodeURIComponent(settings.pg.user)}:${encodeURIComponent(settings.pg.password)}@127.0.0.1:${settings.pg.port}/${database}`

export const webUrl = process.env.HS_WEB_URL ?? `http://localhost:${settings.webPort}`
export const mocksUrl = process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${settings.mocksPort}`

/** What every process the stack starts is handed, on top of the caller's own environment. */
export const stackEnv = (): NodeJS.ProcessEnv => ({
  ...process.env,
  HS_DATABASE_URL: process.env.HS_DATABASE_URL ?? databaseUrl(),
  HS_TEST_DATABASE_URL: process.env.HS_TEST_DATABASE_URL ?? databaseUrl(settings.pg.testDatabase),
  HS_WEB_PORT: String(settings.webPort),
  HS_MOCKS_PORT: String(settings.mocksPort),
  HS_WEB_URL: webUrl,
  HS_MOCKS_URL: mocksUrl,
  HS_DEMO_SWITCH_USER: process.env.HS_DEMO_SWITCH_USER ?? 'true',
  NEXT_TELEMETRY_DISABLED: '1',
})
