/**
 * Checks every installed dependency's licence against the licence filter:
 *
 *   allowed   Apache-2.0, MIT, BSD, ISC, MPL-2.0, PostgreSQL
 *   refused   everything else, until the project's owner rules on it
 *
 *   pnpm licences
 *
 * A licence not on the list fails the check unless it is in WAITING below: the
 * short list of licences found in the tree that have not been ruled on yet,
 * each with where it comes from. A new one is never added quietly; it fails first.
 */
import { execFileSync } from 'node:child_process'

/** The filter, as SPDX identifiers. */
const ALLOWED = new Set(['Apache-2.0', 'MIT', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'MPL-2.0', 'PostgreSQL'])

/**
 * Found in the tree, not on the list, and waiting for a ruling. None is copyleft.
 * `pnpm why --prod <name>` says where each comes from. Record the ruling in
 * docs/open-questions.md, then move the licence to ALLOWED or remove the dependency.
 */
const WAITING: Record<string, string> = {
  'Python-2.0': 'argparse, through the CMS (js-yaml) and the type generator.',
  'PSF-2.0': 'argparse 3, through the type generator (js-yaml). The same permissive family as Python-2.0. Development only.',
  'BlueOak-1.0.0': 'Small utilities, through the CMS and build tools.',
  WTFPL: 'truncate-utf8-bytes, through the CMS (file names).',
  'CC-BY-4.0': 'caniuse-lite: browser support data the web framework reads at build time. Data, not code.',
  'CC0-1.0': 'Public-domain dedications on small utilities.',
  Unlicense: 'Public-domain dedications on small utilities.',
  'OFL-1.1': 'The two typefaces the theme uses (Inter and JetBrains Mono, from Fontsource). The SIL Open Font License: free to use, bundle and ship; fonts only, not code.',
}

interface Listed {
  name: string
  versions: string[]
}

/** `(MIT OR CC0-1.0)` is the holder offering a choice: one allowed option is enough. `A AND B` needs both. */
function verdict(expression: string): 'allowed' | 'waiting' | 'refused' {
  const options = expression.replace(/[()]/g, '').split(/\s+OR\s+/i)
  const each = options.map((option) => {
    const parts = option.split(/\s+AND\s+/i).map((p) => p.trim())
    if (parts.every((p) => ALLOWED.has(p))) return 'allowed'
    if (parts.every((p) => ALLOWED.has(p) || p in WAITING)) return 'waiting'
    return 'refused'
  })
  return each.includes('allowed') ? 'allowed' : each.includes('waiting') ? 'waiting' : 'refused'
}

function list(scope: '--prod' | '--dev'): Record<string, Listed[]> {
  const out = execFileSync('pnpm', ['licenses', 'list', scope, '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  return JSON.parse(out) as Record<string, Listed[]>
}

const rows: Array<{ scope: string; licence: string; verdict: string; packages: string[] }> = []
for (const scope of ['--prod', '--dev'] as const) {
  for (const [licence, packages] of Object.entries(list(scope))) {
    rows.push({ scope: scope.slice(2), licence, verdict: verdict(licence), packages: [...new Set(packages.map((p) => p.name))].sort() })
  }
}

const count = rows.filter((r) => r.verdict === 'allowed').reduce((n, r) => n + r.packages.length, 0)
console.log(`${count} package entries carry a licence on the list.`)
console.log('Not covered here: the Postgres binaries (PostgreSQL licence), the browser the tests drive, and any container image.')
for (const row of rows.filter((r) => r.verdict === 'waiting')) {
  console.log(`WAITING  ${row.licence} (${row.scope}): ${row.packages.join(', ')}`)
}
const refused = rows.filter((r) => r.verdict === 'refused')
for (const row of refused) console.error(`REFUSED  ${row.licence} (${row.scope}): ${row.packages.join(', ')}`)

if (refused.length) {
  console.error("\nA dependency carries a licence the filter does not allow. Remove it, or get a ruling from the project's owner and record it in docs/open-questions.md.")
  process.exit(1)
}
console.log('No dependency carries a refused licence.')
