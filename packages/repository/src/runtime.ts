/**
 * Starts the repository outside the app: for the command line, the tests and
 * any worker that needs the Local API.
 */
import { getPayload, type Payload } from 'payload'
import { migrations } from '../migrations/index'
import { buildRepositoryConfig, type RepositoryOptions } from './config'

export async function openRepository(options: RepositoryOptions = {}): Promise<Payload> {
  return getPayload({ config: buildRepositoryConfig(options) })
}

/**
 * Applies the migrations in this package that have not run yet. Forward only.
 * The migrations are imported, not read from disk, so this works the same from
 * the command line, a test and a bundle.
 */
export async function migrateRepository(payload: Payload): Promise<void> {
  // Payload's migrations create tables in `core` and assume the schema is there.
  const db = payload.db as unknown as { pool: { query(sql: string): Promise<unknown> } }
  await db.pool.query('CREATE SCHEMA IF NOT EXISTS core')
  // Payload types a migration's arguments per adapter; these were generated for this one.
  await payload.db.migrate({ migrations: migrations as never })
}
