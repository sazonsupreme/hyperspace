import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
export const schemasDir = join(packageRoot, 'schemas')
export const baselineDir = join(packageRoot, 'baseline')
export const generatedDir = join(packageRoot, 'src', 'generated')

export type JsonObject = Record<string, unknown>

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

/** Every `*.schema.json` under a root, keyed by its short name (`objects/user`). */
export function loadSchemas(root: string): Record<string, JsonObject> {
  const out: Record<string, JsonObject> = {}
  for (const file of walk(root)) {
    if (!file.endsWith('.schema.json')) continue
    const name = relative(root, file).replace(/\\/g, '/').replace(/\.schema\.json$/, '')
    out[name] = JSON.parse(readFileSync(file, 'utf8')) as JsonObject
  }
  return out
}

/** Every `*.graphql` file under a root's `graphql` folder, keyed by file name without extension. */
export function loadSdl(root: string): Record<string, string> {
  const dir = join(root, 'graphql')
  const out: Record<string, string> = {}
  // A prototype with no API contract yet has no graphql folder.
  if (!existsSync(dir)) return out
  for (const file of walk(dir)) {
    if (!file.endsWith('.graphql')) continue
    out[relative(dir, file).replace(/\.graphql$/, '')] = readFileSync(file, 'utf8')
  }
  return out
}

export function loadContractVersion(root: string): string {
  const contract = JSON.parse(readFileSync(join(root, 'contract.json'), 'utf8')) as { contractVersion: string }
  return contract.contractVersion
}
