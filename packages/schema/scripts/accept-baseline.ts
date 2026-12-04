/**
 * Accepts the current schemas as the compatibility baseline.
 *
 *   pnpm --filter @hyperspace/schema baseline:accept
 *   pnpm --filter @hyperspace/schema baseline:accept -- --allow-breaking "why this is safe"
 *
 * This is a deliberate act: it says "this is the contract clients may rely on".
 *
 *   - Additive changes need no accept at all.
 *   - A dangerous change (a requirement dropped, an enum value added) is taken
 *     as is: running this script is the acknowledgement.
 *   - A breaking change to a stable contract is refused unless the major
 *     version in schemas/contract.json went up, or a reason is given. The
 *     reason is written to baseline/accept-log.json, where a reviewer sees it.
 */
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compareWithBaseline, formatChanges, type Contract } from '../src/compat'
import { baselineDir, loadContractVersion, loadSchemas, loadSdl, schemasDir } from './lib'

const LOG = 'accept-log.json'

interface LogEntry {
  version: string
  breaking: number
  dangerous: number
  reason?: string
}

const load = (dir: string): Contract => ({ version: loadContractVersion(dir), schemas: loadSchemas(dir), sdl: loadSdl(dir) })

const flag = process.argv.indexOf('--allow-breaking')
const reason = flag === -1 ? undefined : process.argv[flag + 1]
if (flag !== -1 && !reason?.trim()) {
  console.error('--allow-breaking needs a reason in quotes.')
  process.exit(2)
}

const current = load(schemasDir)
const log: LogEntry[] = existsSync(join(baselineDir, LOG)) ? (JSON.parse(readFileSync(join(baselineDir, LOG), 'utf8')) as LogEntry[]) : []
const entry: LogEntry = { version: current.version, breaking: 0, dangerous: 0 }

if (existsSync(join(baselineDir, 'contract.json'))) {
  const verdict = compareWithBaseline(load(baselineDir), current, { allowBreakingReason: reason })
  if (verdict.gating.length) console.log(`Changes to stable contracts since the last baseline:\n${formatChanges(verdict.gating)}`)
  if (!verdict.acceptable) {
    console.error(`\nRefused. ${verdict.reason}`)
    process.exit(1)
  }
  entry.breaking = verdict.gating.filter((c) => c.severity === 'breaking').length
  entry.dangerous = verdict.gating.filter((c) => c.severity === 'dangerous').length
  if (entry.breaking && reason) entry.reason = reason
}

rmSync(baselineDir, { recursive: true, force: true })
cpSync(schemasDir, baselineDir, { recursive: true })
writeFileSync(join(baselineDir, LOG), `${JSON.stringify([...log, entry], null, 2)}\n`)
console.log(`Baseline accepted at contract version ${current.version} (${entry.breaking} breaking, ${entry.dangerous} dangerous).`)
