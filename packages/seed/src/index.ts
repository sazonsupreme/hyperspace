/**
 * @hyperspace/seed: the SYNTHETIC dataset.
 *
 * Pure: no clock and no random source, so the same data comes out on every
 * machine and a test can pin its hash. Every name carries SYNTHETIC, every
 * address uses the reserved `example.test` domain, and nothing here describes
 * a real person, company or product.
 */
import { ROLES, SYNTHETIC, type CatalogItem, type Role, type SeedUser } from '@hyperspace/schema'

export const EMAIL_DOMAIN = 'example.test'

/** How many users the seed makes for each role. */
export const USERS_PER_ROLE = 2

export const ROLE_NAMES: Record<Role, string> = { admin: 'Admin', editor: 'Editor', reviewer: 'Reviewer', viewer: 'Viewer' }

export const emailFor = (role: Role, n: number): string => `${role}${n}@${EMAIL_DOMAIN}`
export const userIdFor = (role: Role, n: number): string => `user-${role}-${n}`
export const nameFor = (role: Role, n: number): string => `${ROLE_NAMES[role]} ${n} ${SYNTHETIC}`

export interface SeedDataset {
  users: SeedUser[]
  /** Example records for the example mock partner. Replace with the prototype's own. */
  catalogItems: CatalogItem[]
}

/** A fixed moment, so nothing in the seed depends on when it was built. */
const EPOCH = '2026-01-01T00:00:00.000Z'

const ITEM_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot']
const ITEM_STATUSES: CatalogItem['status'][] = ['active', 'active', 'draft', 'active', 'retired', 'draft']

export function buildSeed(): SeedDataset {
  const users: SeedUser[] = []
  for (const role of ROLES) {
    for (let n = 1; n <= USERS_PER_ROLE; n++) users.push({ userId: userIdFor(role, n), name: nameFor(role, n), email: emailFor(role, n), role })
  }
  const catalogItems: CatalogItem[] = ITEM_NAMES.map((name, i) => ({
    id: `item-${name.toLowerCase()}-${SYNTHETIC}`,
    name: `${SYNTHETIC}: ${name} item`,
    status: ITEM_STATUSES[i]!,
    version: 1,
    updatedAt: EPOCH,
  }))
  return { users, catalogItems }
}
