/**
 * The local stack, with no containers and nothing that needs admin rights.
 *
 *   pnpm stack up       start Postgres, migrate, build the app, start every service, wait until healthy
 *   pnpm stack seed     load the SYNTHETIC data (safe to run twice)
 *   pnpm stack status   what is running
 *   pnpm stack logs     the last lines of each service's log
 *   pnpm stack down     stop everything (data is kept)
 *   pnpm stack reset    wipe all data, start clean and seed again
 *
 * Postgres is the real thing: binaries that arrive with `pnpm install` and run
 * from this folder as you. Its data, every process ID and every log live under
 * `.data/`, which git ignores. Deleting `.data/` (with the stack down) is a
 * full reset.
 */
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createConnection } from 'node:net'
import { userInfo } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { databaseUrl, mocksUrl, root, settings, stackEnv, webUrl } from './lib/settings'

const dataDir = join(root, '.data')
const pgDir = join(dataDir, 'postgres')
const runDir = join(dataDir, 'run')
const logDir = join(dataDir, 'logs')
const logFile = (name: string) => join(logDir, `${name}.log`)
const pidFile = (name: string) => join(runDir, `${name}.pid`)

const say = (text: string) => console.log(text)
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

class Stop extends Error {}
const stop = (message: string): never => {
  throw new Stop(message)
}

// ---- small helpers -------------------------------------------------------------

async function until(what: string, check: () => Promise<boolean>, seconds: number, logName?: string): Promise<void> {
  const deadline = Date.now() + seconds * 1000
  while (Date.now() < deadline) {
    if (await check().catch(() => false)) return
    await sleep(500)
  }
  stop(`${what} did not come up within ${seconds} seconds.${logName ? ` Its log: ${logFile(logName)}` : ''}`)
}

const portBusy = (port: number): Promise<boolean> =>
  new Promise((resolve) => {
    const socket = createConnection({ port, host: '127.0.0.1' })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })

const httpOk = async (url: string): Promise<boolean> => {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(3000) })
  return response.ok
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function readPid(name: string): number | undefined {
  if (!existsSync(pidFile(name))) return undefined
  const pid = Number(readFileSync(pidFile(name), 'utf8').trim())
  return Number.isInteger(pid) && pid > 0 && alive(pid) ? pid : undefined
}

// ---- Postgres ------------------------------------------------------------------

interface Binaries {
  pg_ctl: string
  initdb: string
  postgres: string
}

/** The Postgres binaries for this machine. They are a dependency of `embedded-postgres`, so they are found from there. */
async function binaries(): Promise<Binaries> {
  const require = createRequire(import.meta.url)
  const fromWrapper = createRequire(require.resolve('embedded-postgres'))
  const name = `@embedded-postgres/${process.platform === 'win32' ? 'windows' : process.platform}-${process.arch}`
  try {
    return (await import(pathToFileURL(fromWrapper.resolve(name)).href)) as Binaries
  } catch {
    return stop(`No Postgres binaries for this machine (${name}). Run \`pnpm install\` here, on this machine.`)
  }
}

const pgEnv = () => ({ ...process.env, LC_MESSAGES: 'C' })

async function postgresRunning(): Promise<boolean> {
  if (!existsSync(join(pgDir, 'PG_VERSION'))) return false
  const { pg_ctl } = await binaries()
  try {
    execFileSync(pg_ctl, ['-D', pgDir, 'status'], { stdio: 'ignore', env: pgEnv() })
    return true
  } catch {
    return false
  }
}

async function canConnect(database = 'postgres'): Promise<boolean> {
  const client = new pg.Client({ connectionString: databaseUrl(database), connectionTimeoutMillis: 2000 })
  try {
    await client.connect()
    await client.query('SELECT 1')
    return true
  } catch {
    return false
  } finally {
    await client.end().catch(() => undefined)
  }
}

async function startPostgres(): Promise<void> {
  if (userInfo().uid === 0) stop('Postgres refuses to run as the root user. Run this as yourself, without sudo.')
  const { pg_ctl } = await binaries()

  if (!existsSync(join(pgDir, 'PG_VERSION'))) {
    say('Creating the local Postgres (first run only)...')
    const { default: EmbeddedPostgres } = await import('embedded-postgres')
    const quiet = () => undefined
    const cluster = new EmbeddedPostgres({
      databaseDir: pgDir,
      user: settings.pg.user,
      password: settings.pg.password,
      port: settings.pg.port,
      persistent: true,
      autoRehydrateSymlinks: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
      onLog: quiet,
      onError: quiet,
    })
    await cluster.initialise()
  }

  if (await postgresRunning()) {
    if (!(await canConnect())) stop(`Postgres is running from ${pgDir} but refuses the settings in use. If the port or password changed, run \`pnpm stack reset\`.`)
    return
  }
  if (await portBusy(settings.pg.port)) stop(`Port ${settings.pg.port} is in use by something else. Stop it, or set HS_PG_PORT in .env.`)

  // Loopback only, and a socket folder of our own so nothing is written outside this repo.
  const options = `-p ${settings.pg.port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`
  try {
    execFileSync(pg_ctl, ['-D', pgDir, '-l', logFile('postgres'), '-o', options, '-w', '-t', '60', 'start'], { stdio: 'ignore', env: pgEnv() })
  } catch {
    stop(`Postgres did not start. Its log: ${logFile('postgres')}`)
  }
  await until('Postgres', () => canConnect(), 30, 'postgres')
}

async function ensureDatabases(): Promise<void> {
  const client = new pg.Client({ connectionString: databaseUrl('postgres') })
  await client.connect()
  try {
    for (const name of [settings.pg.database, settings.pg.testDatabase]) {
      const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])
      // The names are fixed in scripts/lib/settings.ts, never taken from input.
      if (!found.rowCount) await client.query(`CREATE DATABASE "${name}"`)
    }
  } finally {
    await client.end()
  }
}

async function stopPostgres(): Promise<void> {
  if (!(await postgresRunning())) return
  const { pg_ctl } = await binaries()
  execFileSync(pg_ctl, ['-D', pgDir, '-m', 'fast', '-w', 'stop'], { stdio: 'ignore', env: pgEnv() })
}

// ---- the Node services ---------------------------------------------------------

interface Service {
  name: 'mocks' | 'web'
  port: number
  cwd: string
  args: string[]
  env?: NodeJS.ProcessEnv
  health: string
  /** Seconds to wait for it. */
  patience: number
}

const tsx = createRequire(import.meta.url).resolve('tsx')

const services = (): Service[] => [
  {
    name: 'mocks',
    port: settings.mocksPort,
    cwd: join(root, 'services', 'mocks'),
    args: ['--import', pathToFileURL(tsx).href, 'src/server.ts'],
    health: `${mocksUrl}/health`,
    patience: 30,
  },
  {
    name: 'web',
    port: settings.webPort,
    cwd: join(root, 'apps', 'web'),
    // The production build, started the way a deployed app would be. Never the dev server:
    // it proves nothing about caching, and the browser tests must run on what a demo runs on.
    args: [join(root, 'apps', 'web', 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '--hostname', '127.0.0.1', '--port', String(settings.webPort)],
    env: { NODE_ENV: 'production' },
    health: `${webUrl}/app/sign-in`,
    patience: 60,
  },
]

async function startService(service: Service): Promise<void> {
  if (readPid(service.name) && (await httpOk(service.health).catch(() => false))) return
  await stopService(service.name)
  if (await portBusy(service.port)) stop(`Port ${service.port} is in use by something else, so ${service.name} cannot start. Stop it, or change the port in .env.`)
  const out = openSync(logFile(service.name), 'a')
  // Its own process group, so `down` can stop it and anything it started.
  const child = spawn(process.execPath, service.args, { cwd: service.cwd, env: { ...stackEnv(), ...service.env }, detached: true, stdio: ['ignore', out, out] })
  closeSync(out)
  if (!child.pid) stop(`${service.name} could not be started.`)
  writeFileSync(pidFile(service.name), String(child.pid))
  child.unref()
  await until(service.name, () => httpOk(service.health), service.patience, service.name)
}

async function stopService(name: string): Promise<void> {
  const pid = readPid(name)
  if (pid) {
    const signal = (sig: NodeJS.Signals) => {
      try {
        process.kill(-pid, sig)
      } catch {
        try {
          process.kill(pid, sig)
        } catch {
          // Already gone.
        }
      }
    }
    signal('SIGTERM')
    for (let i = 0; i < 20 && alive(pid); i++) await sleep(250)
    if (alive(pid)) signal('SIGKILL')
  }
  rmSync(pidFile(name), { force: true })
}

// ---- building the app only when its sources changed ---------------------------------

function fingerprint(): string {
  const hash = createHash('sha256')
  // Folders that are not the app's source, and files a type-check rewrites without changing what gets built.
  const skip = new Set(['node_modules', '.next', '.data', 'test', 'tests', 'dist', 'next-env.d.ts'])
  const visit = (dir: string) => {
    for (const entry of readdirSync(dir).sort()) {
      if (skip.has(entry) || entry.endsWith('.tsbuildinfo')) continue
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) visit(full)
      else {
        // By content, not by time: a file that was only touched does not cause a rebuild.
        hash.update(`${full}\n`)
        hash.update(readFileSync(full))
      }
    }
  }
  for (const part of ['apps/web', 'packages']) visit(join(root, part))
  hash.update(readFileSync(join(root, 'pnpm-lock.yaml')))
  return hash.digest('hex')
}

function run(command: string, args: string[], label: string): void {
  try {
    execFileSync(command, args, { cwd: root, stdio: 'inherit', env: stackEnv() })
  } catch {
    stop(`${label} failed. The output above says why.`)
  }
}

async function buildWeb(): Promise<void> {
  const stamp = join(runDir, 'web-build')
  const now = fingerprint()
  const built = existsSync(join(root, 'apps', 'web', '.next', 'BUILD_ID')) && existsSync(stamp) && readFileSync(stamp, 'utf8') === now
  if (built) return
  say('Building the app (about a minute; skipped next time unless the code changed)...')
  // What is running was built from the old code. Stop it so the new build is what starts.
  await stopService('web')
  run('pnpm', ['--filter', '@hyperspace/web', 'build'], 'The build')
  writeFileSync(stamp, now)
}

// ---- commands ------------------------------------------------------------------

async function up(): Promise<void> {
  for (const dir of [dataDir, runDir, logDir]) mkdirSync(dir, { recursive: true })
  if (!existsSync(join(root, 'node_modules'))) stop('Dependencies are not installed. Run `pnpm install` first.')
  await startPostgres()
  await ensureDatabases()
  run('pnpm', ['--silent', 'migrate'], 'The migration')
  await buildWeb()
  for (const service of services()) await startService(service)
  await status()
  say(`\nThe app: ${webUrl}/app   Back office: ${webUrl}/admin   Mocks: ${mocksUrl}/health`)
  say('First time? Run `pnpm stack seed`, then sign in as editor1@example.test (the password is in .env.example).')
}

async function down(): Promise<void> {
  for (const service of services().reverse()) await stopService(service.name)
  await stopPostgres()
  say('Stopped. The data is kept in .data/.')
}

async function status(): Promise<void> {
  const rows: Array<[string, string]> = [['postgres', (await postgresRunning()) && (await canConnect()) ? `healthy on 127.0.0.1:${settings.pg.port}` : 'stopped']]
  for (const service of services()) {
    const pid = readPid(service.name)
    const healthy = pid ? await httpOk(service.health).catch(() => false) : false
    rows.push([service.name, !pid ? 'stopped' : healthy ? `healthy on 127.0.0.1:${service.port}` : 'starting or unhealthy'])
  }
  say('SERVICE    STATUS')
  for (const [name, state] of rows) say(`${name.padEnd(10)} ${state}`)
}

function logs(only?: string): void {
  for (const name of ['postgres', 'mocks', 'web']) {
    if (only && only !== name) continue
    const file = logFile(name)
    say(`\n== ${name}  (${file})`)
    if (!existsSync(file)) say('(no log yet)')
    else say(readFileSync(file, 'utf8').split('\n').slice(-40).join('\n'))
  }
}

async function reset(): Promise<void> {
  await down()
  rmSync(pgDir, { recursive: true, force: true })
  for (const name of ['postgres', 'mocks', 'web']) rmSync(logFile(name), { force: true })
  say('Wiped the local data.')
  await up()
  run('pnpm', ['--silent', 'seed'], 'The seed')
}

const command = process.argv[2]
try {
  if (command === 'up') await up()
  else if (command === 'down') await down()
  else if (command === 'status') await status()
  else if (command === 'logs') logs(process.argv[3])
  else if (command === 'reset') await reset()
  else if (command === 'seed') run('pnpm', ['--silent', 'seed'], 'The seed')
  else {
    console.error('Usage: pnpm stack up | seed | status | logs [postgres|mocks|web] | down | reset')
    process.exitCode = 2
  }
} catch (error) {
  if (!(error instanceof Stop)) throw error
  console.error(`\n${error.message}`)
  process.exitCode = 1
}
