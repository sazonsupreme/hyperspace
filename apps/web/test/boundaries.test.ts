/**
 * Boundaries the code is meant to keep, checked by reading the source.
 *
 *   1. Only the data module talks to Payload or the repository's server code.
 *      Screens, components and modules go through it, so access control is never skipped.
 *   2. Every page under the shell starts with the gate.
 *   3. Screens import UI from the shared package, never the primitives under it.
 *   4. A module is given its data. It never fetches, so it never imports the data
 *      functions or a server action.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(import.meta.dirname, '..', 'src')

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.(ts|tsx)$/.test(entry)) out.push(full)
  }
  return out
}

const files = walk(src).map((path) => ({ path: relative(src, path).replace(/\\/g, '/'), text: readFileSync(path, 'utf8') }))
const appFiles = files.filter((f) => f.path.startsWith('app/(app)/') || f.path.startsWith('components/') || f.path.startsWith('modules/'))
const imports = (text: string) => [...text.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]!)

describe('the data module is the one door to Payload', () => {
  it('no screen or component imports Payload, its config or the repository server code', () => {
    const offenders = appFiles.flatMap((f) =>
      imports(f.text)
        .filter((i) => i === 'payload' || i.startsWith('@payloadcms/') || i === '@payload-config' || i === '@hyperspace/repository')
        .map((i) => `${f.path} imports ${i}`),
    )
    expect(offenders).toEqual([])
  })

  it('everything in the data module is server-only', () => {
    for (const f of files.filter((f) => f.path.startsWith('data/'))) expect(f.text, f.path).toContain("import 'server-only'")
  })
})

describe('every page under the shell passes the gate', () => {
  it('calls screenAccess or screenAccessForPath', () => {
    const pages = files.filter((f) => f.path.startsWith('app/(app)/app/(shell)/') && f.path.endsWith('page.tsx'))
    expect(pages.length).toBeGreaterThan(0)
    for (const page of pages) expect(page.text, page.path).toMatch(/screenAccess(ForPath)?\(/)
  })
})

describe('a module is given its data', () => {
  it('and never imports the data functions, a server action or a page', () => {
    const modules = files.filter((f) => f.path.startsWith('modules/'))
    expect(modules.length).toBeGreaterThan(0)
    const offenders = modules.flatMap((f) =>
      imports(f.text)
        .filter((i) => i === '@/data' || i.startsWith('@/data/') || i.startsWith('@/app/') || i === 'server-only')
        .map((i) => `${f.path} imports ${i}`),
    )
    expect(offenders).toEqual([])
  })
})

describe('screens use the shared UI package', () => {
  it('and never import the primitives under it', () => {
    const offenders = appFiles.flatMap((f) => imports(f.text).filter((i) => i.startsWith('@base-ui/')).map((i) => `${f.path} imports ${i}`))
    expect(offenders).toEqual([])
  })
})
