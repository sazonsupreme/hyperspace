import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ROLES, validate } from '@hyperspace/schema'
import { buildSeed, EMAIL_DOMAIN, MEMBER_COUNT, USERS_PER_ROLE } from '../src/index'

/**
 * The dataset's fingerprint. A change to the seed changes it, on purpose:
 * re-pin it in the same commit and say why in the message.
 */
const PINNED = 'b4a5d20ef650dffb0a1fde1eadf1f1aaf7b6cb9d8fee0769f3f71f5ea66299e3'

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
    for (const member of seed.members) expect(validate('objects/member', member), member.id).toEqual({ ok: true, issues: [] })
  })

  it('says it is synthetic everywhere, and uses only the reserved test domain', () => {
    for (const user of seed.users) {
      expect(user.name).toContain('SYNTHETIC')
      expect(user.email.endsWith(`@${EMAIL_DOMAIN}`)).toBe(true)
    }
    for (const item of seed.catalogItems) expect(`${item.id} ${item.name}`).toMatch(/SYNTHETIC.*SYNTHETIC/)
    for (const member of seed.members) {
      expect(`${member.id} ${member.name}`).toMatch(/SYNTHETIC.*SYNTHETIC/)
      expect(member.email.endsWith(`@${EMAIL_DOMAIN}`)).toBe(true)
    }
  })

  it('has an audience with every segment, region and channel in it', () => {
    expect(seed.members).toHaveLength(MEMBER_COUNT)
    for (const segment of ['new', 'active', 'lapsing', 'dormant']) expect(seed.members.some((m) => m.segment === segment), segment).toBe(true)
    for (const region of ['north', 'south', 'east', 'west']) expect(seed.members.some((m) => m.region === region), region).toBe(true)
    for (const channel of ['web', 'mobile', 'email']) expect(seed.members.some((m) => m.channel === channel), channel).toBe(true)
  })

  it('has no duplicate IDs or addresses', () => {
    const unique = (values: string[]) => new Set(values).size === values.length
    expect(unique(seed.users.map((u) => u.userId))).toBe(true)
    expect(unique(seed.users.map((u) => u.email))).toBe(true)
    expect(unique(seed.catalogItems.map((i) => i.id))).toBe(true)
    expect(unique(seed.members.map((m) => m.id))).toBe(true)
    expect(unique(seed.members.map((m) => m.email))).toBe(true)
    expect(unique(seed.members.map((m) => m.name))).toBe(true)
  })
})
