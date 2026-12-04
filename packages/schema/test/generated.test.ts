import { describe, expect, it } from 'vitest'
import { staleGeneratedFiles } from '../scripts/generate'
import { loadContractVersion, schemasDir } from '../scripts/lib'
import { CONTRACT_VERSION } from '../src/index'

describe('generated code', () => {
  it('is up to date with the schemas', async () => {
    expect(await staleGeneratedFiles(), 'run `pnpm generate`').toEqual([])
  }, 60_000)

  it('carries the contract version', () => {
    expect(CONTRACT_VERSION).toBe(loadContractVersion(schemasDir))
    expect(CONTRACT_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
