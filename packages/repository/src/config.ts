/**
 * The one Payload config. The app, the tests and the command line all build
 * theirs here, so they cannot disagree about the content model.
 */
import { loggerOptions } from '@hyperspace/logger'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { buildConfig, type Config, type SanitizedConfig } from 'payload'
import { collections } from './collections'

export const DEFAULT_DATABASE_URL = 'postgres://hyperspace:hyperspace-dev-only@127.0.0.1:5440/hyperspace'

/** Local development only. A deployed app must set PAYLOAD_SECRET. */
const DEV_SECRET = 'hyperspace-dev-only-secret-not-for-any-real-use'

export const DEFAULT_SEED_PASSWORD = 'synthetic-demo-only-0000'

export interface RepositoryOptions {
  /** Defaults to HS_DATABASE_URL, then the local database. */
  databaseUrl?: string
  secret?: string
  /**
   * Create the tables straight from this config. For a throwaway test database
   * only. Everywhere else the tables come from the migrations in this package,
   * so Payload never changes a database on its own.
   */
  push?: boolean
  /** Where `payload migrate:create` writes. Only the command line sets it. */
  migrationDir?: string
  /** The origins a browser may call from. Defaults to HS_WEB_ORIGINS, then localhost on the web port. */
  origins?: string[]
  admin?: Config['admin']
  typescript?: Config['typescript']
  logLevel?: string
}

export function webOrigins(): string[] {
  const configured = process.env.HS_WEB_ORIGINS?.split(',')
    .map((o) => o.trim())
    .filter(Boolean)
  const port = process.env.HS_WEB_PORT ?? '3000'
  return configured?.length ? configured : [`http://localhost:${port}`, `http://127.0.0.1:${port}`]
}

const isLocal = (origin: string): boolean => {
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname)
  } catch {
    return false
  }
}

/**
 * The defaults in this repo are for one laptop: a signing secret anyone can
 * read, one shared password for every seeded user, and a "Switch user" control
 * that lets anyone become anyone. None of that may be reachable from another
 * machine, so an app told to serve any origin that is not this laptop refuses
 * to start until each of them is changed or turned off.
 */
export function assertSafeToServe(origins: string[], secret: string, env: Record<string, string | undefined> = process.env): void {
  const remote = origins.filter((origin) => !isLocal(origin))
  if (!remote.length) return
  const problems: string[] = []
  if (secret === DEV_SECRET) problems.push('PAYLOAD_SECRET is the default from the repo')
  if (!env.HS_SEED_USER_PASSWORD || env.HS_SEED_USER_PASSWORD === DEFAULT_SEED_PASSWORD) problems.push('HS_SEED_USER_PASSWORD is the default from the repo')
  if (env.HS_DEMO_SWITCH_USER === 'true') problems.push('HS_DEMO_SWITCH_USER is on')
  if (remote.some((origin) => !origin.startsWith('https://'))) problems.push('an origin that is not this laptop must be https, or the session cookie is not honoured')
  if (problems.length) {
    throw new Error(`The app is set to serve ${remote.join(', ')}, which is not this laptop, and is still on local-only settings: ${problems.join('; ')}.`)
  }
}

export function buildRepositoryConfig(options: RepositoryOptions = {}): Promise<SanitizedConfig> {
  const databaseUrl = options.databaseUrl ?? process.env.HS_DATABASE_URL ?? DEFAULT_DATABASE_URL
  const origins = options.origins ?? webOrigins()
  const secret = options.secret ?? process.env.PAYLOAD_SECRET ?? DEV_SECRET
  assertSafeToServe(origins, secret)
  return buildConfig({
    secret,
    db: postgresAdapter({
      pool: { connectionString: databaseUrl, max: 5 },
      // Payload owns the `core` schema and nothing else. Tables a prototype writes by hand go in a schema of their own.
      schemaName: 'core',
      push: options.push ?? false,
      ...(options.migrationDir ? { migrationDir: options.migrationDir } : {}),
    }),
    collections,
    cors: origins,
    csrf: origins,
    // A prototype sends no email. Without an adapter Payload writes each message to the log,
    // and a password-reset message carries its reset link: not something to leave in a log.
    email: () => ({ name: 'none', defaultFromAddress: 'app@example.test', defaultFromName: 'Hyperspace (SYNTHETIC)', sendEmail: async () => undefined }),
    // The app reads through the Local API. An API for other apps is its own service with its own contract.
    graphQL: { disable: true },
    telemetry: false,
    logger: { options: loggerOptions({ service: 'repository', level: options.logLevel }) },
    ...(options.admin ? { admin: options.admin } : {}),
    ...(options.typescript ? { typescript: options.typescript } : {}),
  })
}
