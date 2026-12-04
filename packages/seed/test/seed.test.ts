import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ROLES, validate } from '@hyperspace/schema'
import { buildSeed, EMAIL_DOMAIN, USERS_PER_ROLE } from '../src/index'

/**
 * The dataset's fingerprint. A change to the seed changes it, on purpose:
 * re-pin it in the same commit and say why in the message.
 */
const PINNED = 'c7cfd7ecb41030d902e889f65ccf184392756075eac9441d237ebfbc5868b541'

describe('the seed', () => {
  const seed = buildSeed()

  it('is the same on every run', () => {
    expect(buildSeed()).toEqual(seed)
    expect(createHash('sha256').update(JSON.stringify(seed)).digest('hex')).toBe(PINNED)
  })

  it('has the same number of users for every role', () => {
    for (const role of ROLES) expect(seed.users.filter((u) => u.role === role)).toHaveLength(USERS_PER_ROLE)
  })

  it('matches its contracts', () => {
    for (const user of seed.users) expect(validate('objects/user', user), user.userId).toEqual({ ok: true, issues: [] })
    for (const item of seed.catalogItems) expect(validate('objects/catalog-item', item), item.id).toEqual({ ok: true, issues: [] })
  })

  it('says it is synthetic everywhere, and uses only the reserved test domain', () => {
    for (const user of seed.users) {
      expect(user.name).toContain('SYNTHETIC')
      expect(user.email.endsWith(`@${EMAIL_DOMAIN}`)).toBe(true)
    }
    for (const item of seed.catalogItems) expect(`${item.id} ${item.name}`).toMatch(/SYNTHETIC.*SYNTHETIC/)
  })

  it('has no duplicate IDs or addresses', () => {
    const unique = (values: string[]) => new Set(values).size === values.length
    expect(unique(seed.users.map((u) => u.userId))).toBe(true)
    expect(unique(seed.users.map((u) => u.email))).toBe(true)
    expect(unique(seed.catalogItems.map((i) => i.id))).toBe(true)
  })
})
