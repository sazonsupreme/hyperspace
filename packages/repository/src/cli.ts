/**
 *   pnpm migrate   create or update Payload's tables in the `core` schema
 *   pnpm seed      load the SYNTHETIC dataset (safe to run twice)
 */
import { buildSeed } from '@hyperspace/seed'
import { migrateRepository, openRepository } from './runtime'
import { loadSeed } from './seed'

const command = process.argv[2]
if (command !== 'migrate' && command !== 'seed') {
  console.error('Usage: tsx src/cli.ts migrate | seed')
  process.exit(2)
}

const payload = await openRepository({ logLevel: process.env.HS_LOG_LEVEL ?? 'warn' })
let failed = false
try {
  if (command === 'migrate') {
    await migrateRepository(payload)
    console.log('Repository migrations are in place (schema core).')
  } else {
    const report = await loadSeed(payload, buildSeed())
    console.log('Seeded the repository (SYNTHETIC data only):')
    for (const [collection, row] of Object.entries(report.byCollection)) {
      console.log(`  ${collection.padEnd(12)} ${String(row.created).padStart(3)} created  ${String(row.updated).padStart(3)} updated  ${String(row.unchanged).padStart(3)} unchanged`)
    }
  }
} catch (error) {
  failed = true
  console.error(`${command} failed: ${(error as Error).message}`)
  const data = (error as { data?: { errors?: unknown } }).data
  if (data?.errors) console.error(JSON.stringify(data.errors, null, 2))
} finally {
  await payload.destroy()
}
process.exit(failed ? 1 : 0)
