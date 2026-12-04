import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { baselineDir, loadContractVersion, loadSchemas, loadSdl, schemasDir } from '../scripts/lib'
import { compareWithBaseline, findSchemaChanges, formatChanges, stableSchemasReferencingDraft, type Contract, type JsonSchema } from '../src/compat'

const base: JsonSchema = {
  title: 'Thing',
  type: 'object',
  properties: { id: { type: 'string', maxLength: 64 }, kind: { enum: ['a', 'b'] } },
  required: ['id'],
}
const change = (mutate: (s: any) => void): JsonSchema => {
  const copy = structuredClone(base)
  mutate(copy)
  return copy
}
const severities = (next: JsonSchema) => findSchemaChanges({ s: base }, { s: next }).map((c) => c.severity)

describe('the compatibility check', () => {
  it('passes a new optional property and edits to descriptions', () => {
    expect(
      severities(
        change((s) => {
          s.properties.added = { type: 'string' }
          s.description = 'docs only'
        }),
      ),
    ).toEqual([])
  })

  it('calls a removed property, a new requirement and a narrower bound breaking', () => {
    expect(severities(change((s) => delete s.properties.kind))).toContain('breaking')
    expect(severities(change((s) => s.required.push('kind')))).toContain('breaking')
    expect(severities(change((s) => (s.properties.id.maxLength = 32)))).toContain('breaking')
  })

  it('calls a new enum value and a dropped requirement dangerous', () => {
    expect(severities(change((s) => s.properties.kind.enum.push('c')))).toEqual(['dangerous'])
    expect(severities(change((s) => (s.required = [])))).toEqual(['dangerous'])
  })
})

describe('the contract in this repo', () => {
  const load = (dir: string): Contract => ({ version: loadContractVersion(dir), schemas: loadSchemas(dir), sdl: loadSdl(dir) })

  it('has an accepted baseline', () => {
    expect(existsSync(baselineDir), 'run `pnpm --filter @hyperspace/schema baseline:accept`').toBe(true)
  })

  it('has not changed a stable schema since the baseline was accepted', () => {
    const verdict = compareWithBaseline(load(baselineDir), load(schemasDir))
    expect(verdict.inStep, `\n${formatChanges(verdict.gating)}\nIf this is meant, run baseline:accept.`).toBe(true)
  })

  it('has no stable schema leaning on a draft one', () => {
    expect(stableSchemasReferencingDraft(loadSchemas(schemasDir))).toEqual([])
  })
})
