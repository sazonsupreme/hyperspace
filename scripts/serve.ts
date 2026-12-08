/**
 * Runs the stack on a host, for a copy other people reach over the internet.
 *
 *   pnpm --filter @hyperspace/web build     once per deploy, before this
 *   node --import tsx scripts/serve.ts      (or `pnpm serve`)
 *
 * It is `pnpm stack up` for a server instead of a laptop:
 *
 *   - The database is the host's, not a local Postgres. HS_DATABASE_URL says where.
 *   - The app listens on every address, on the port the host gives it in PORT.
 *   - The mocks run inside this process, on 127.0.0.1 only, so nothing outside can reach them.
 *   - Each start applies the migrations and loads the SYNTHETIC seed users. Both are safe to repeat.
 *   - It stays in the foreground and stops everything when the host says stop.
 *
 * It refuses to start on the repo's local-only settings. The app must be told
 * its public https address (HS_WEB_ORIGINS, or the host's own RENDER_EXTERNAL_URL),
 * and with a public address the repository refuses the published signing
 * secret, the published seed password and the "Switch user" shortcut
 * (packages/repository/src/config.ts). Set PAYLOAD_SECRET and
 * HS_SEED_USER_PASSWORD on the host, never in the repo.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { buildMocks } from '../services/mocks/src/app'
import { root } from './lib/settings'

const say = (text: string) => console.log(`serve: ${text}`)
const stop = (message: string): never => {
  console.error(`\nserve: ${message}`)
  process.exit(1)
}
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// ---- what the host must have set ------------------------------------------------
const databaseUrl = process.env.HS_DATABASE_URL ?? stop('HS_DATABASE_URL is not set. On a host the database is not local: set it to the connection string of the host\'s Postgres.')

const origins = (process.env.HS_WEB_ORIGINS ?? process.env.RENDER_EXTERNAL_URL ?? '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)
if (!origins.length) stop('The app does not know its public address. Set HS_WEB_ORIGINS to the https address people will use, such as https://demo.example.com.')
if (origins.some((origin) => !origin.startsWith('https://'))) stop(`A hosted copy must be served over https. HS_WEB_ORIGINS is ${origins.join(', ')}. To run on this machine only, use \`pnpm stack up\`.`)

const webDir = join(root, 'apps', 'web')
if (!existsSync(join(webDir, '.next', 'BUILD_ID'))) stop('The app has not been built. Run `pnpm --filter @hyperspace/web build` first.')

const webPort = process.env.PORT ?? process.env.HS_WEB_PORT ?? '3000'
const mocksPort = Number(process.env.HS_MOCKS_PORT ?? 4010)

/** What every part is handed: the host's settings, plus the ones worked out here. */
const env: NodeJS.ProcessEnv = {
  ...process.env,
  HS_DATABASE_URL: databaseUrl,
  HS_WEB_ORIGINS: origins.join(','),
  HS_MOCKS_URL: `http://127.0.0.1:${mocksPort}`,
  // Off unless the host turned it on, and the repository refuses to start if it did.
  HS_DEMO_SWITCH_USER: process.env.HS_DEMO_SWITCH_USER ?? 'false',
  NEXT_TELEMETRY_DISABLED: '1',
}

// ---- the database ----------------------------------------------------------------
// A database created a moment ago can take a little while to accept connections.
async function waitForDatabase(seconds: number): Promise<void> {
  const deadline = Date.now() + seconds * 1000
  let last = ''
  while (Date.now() < deadline) {
    const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 5000 })
    try {
      await client.connect()
      await client.query('SELECT 1')
      return
    } catch (error) {
      last = (error as Error).message
      await sleep(2000)
    } finally {
      await client.end().catch(() => undefined)
    }
  }
  stop(`The database did not answer within ${seconds} seconds: ${last}. Check HS_DATABASE_URL.`)
}

const tsx = pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href

function repository(command: 'migrate' | 'seed'): void {
  const result = spawnSync(process.execPath, ['--import', tsx, 'src/cli.ts', command], { cwd: join(root, 'packages', 'repository'), env, stdio: 'inherit' })
  if (result.status !== 0) stop(`The ${command} step failed. The lines above say why.`)
}

await waitForDatabase(120)
repository('migrate')
repository('seed')

// ---- the mocks, on this machine's own address only --------------------------------
const mocks = buildMocks()
await mocks.listen({ port: mocksPort, host: '127.0.0.1' })

// ---- the app ---------------------------------------------------------------------
const next = join(webDir, 'node_modules', 'next', 'dist', 'bin', 'next')
const web: ChildProcess = spawn(process.execPath, [next, 'start', '--hostname', '0.0.0.0', '--port', webPort], {
  cwd: webDir,
  env: { ...env, NODE_ENV: 'production' },
  stdio: 'inherit',
})
say(`the app is starting on port ${webPort} for ${origins.join(', ')}`)

// ---- stop together -----------------------------------------------------------------
let stopping = false
async function shutdown(code: number): Promise<void> {
  if (stopping) return
  stopping = true
  if (web.exitCode === null) web.kill('SIGTERM')
  await mocks.close().catch(() => undefined)
  // Give the app a moment to finish what it is answering.
  for (let i = 0; i < 40 && web.exitCode === null; i++) await sleep(250)
  if (web.exitCode === null) web.kill('SIGKILL')
  process.exit(code)
}
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => void shutdown(0))
// If the app stops by itself, stop too, so the host sees it and starts a fresh copy.
web.on('exit', (code) => void shutdown(code ?? 1))
