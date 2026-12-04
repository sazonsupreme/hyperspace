/**
 * @hyperspace/seed: the SYNTHETIC dataset.
 *
 * Pure: no clock and no random source, so the same data comes out on every
 * machine and a test can pin its hash. Every name carries SYNTHETIC, every
 * address uses the reserved `example.test` domain, and nothing here describes
 * a real person, company or product.
 */
import { ROLES, SYNTHETIC, type CatalogItem, type Member, type Role, type SeedUser } from '@hyperspace/schema'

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
  /** An example audience for the example insight screens. Replace with the prototype's own. */
  members: Member[]
}

/** A fixed moment, so nothing in the seed depends on when it was built. */
const EPOCH = '2026-01-01T00:00:00.000Z'

const ITEM_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot']
const ITEM_STATUSES: CatalogItem['status'][] = ['active', 'active', 'draft', 'active', 'retired', 'draft']

/** How many members the example audience has. */
export const MEMBER_COUNT = 48

/** Invented names. The family names are everyday objects, so no pair reads as a real person. */
const GIVEN = ['Avery', 'Blake', 'Casey', 'Devon', 'Emery', 'Finley', 'Harper', 'Jordan', 'Kendall', 'Logan', 'Morgan', 'Parker', 'Quinn', 'Reese', 'Rowan', 'Sage']
const FAMILY = ['Lantern', 'Pebble', 'Harbor', 'Meadow', 'Quill', 'Ember', 'Thistle', 'Brook', 'Maple', 'Cobalt', 'Juniper', 'Sparrow']
const REGIONS: Member['region'][] = ['north', 'south', 'east', 'west']
const CHANNELS: Member['channel'][] = ['mobile', 'web', 'mobile', 'email', 'web', 'mobile']
const INTERESTS: Member['interests'][number][] = ['travel', 'dining', 'music', 'fitness', 'home', 'technology', 'outdoors', 'reading']
/** Segments in the mix an audience tends to have: mostly active, some at each end. */
const SEGMENT_MIX: Member['segment'][] = ['active', 'active', 'new', 'active', 'lapsing', 'active', 'dormant', 'new', 'active', 'lapsing', 'active', 'dormant']

/** A small repeatable number source: the same seed always gives the same numbers. Not random, and not the clock. */
function numbers(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 86_400_000
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)))

function buildMembers(): Member[] {
  const next = numbers(20260101)
  const between = (low: number, high: number) => low + Math.floor(next() * (high - low + 1))
  const epoch = Date.parse(EPOCH)
  const members: Member[] = []
  for (let i = 0; i < MEMBER_COUNT; i++) {
    const given = GIVEN[i % GIVEN.length]!
    const family = FAMILY[(i + 7 * Math.floor(i / GIVEN.length)) % FAMILY.length]!
    const segment = SEGMENT_MIX[i % SEGMENT_MIX.length]!
    const channel = CHANNELS[between(0, CHANNELS.length - 1)]!
    // Each segment has its own range, so the charts have a shape worth reading.
    const engagement = segment === 'active' ? between(58, 96) : segment === 'new' ? between(40, 78) : segment === 'lapsing' ? between(18, 46) : between(2, 22)
    const sessions30d = segment === 'active' ? between(6, 28) : segment === 'new' ? between(2, 12) : segment === 'lapsing' ? between(0, 3) : 0
    const joinedDaysAgo = segment === 'new' ? between(3, 45) : between(60, 360)
    const idleDays = segment === 'active' ? between(0, 6) : segment === 'new' ? between(0, 10) : segment === 'lapsing' ? between(21, 55) : between(70, 160)
    const firstInterest = between(0, INTERESTS.length - 1)
    const interests = Array.from({ length: between(1, 3) }, (_, n) => INTERESTS[(firstInterest + n * 3) % INTERESTS.length]!)
    const signals: Member['signals'] = [
      { key: 'likely-to-return', score: clamp(engagement + between(-12, 12)) },
      { key: 'at-risk', score: clamp(100 - engagement + between(-10, 10)) },
      { key: 'prefers-mobile', score: clamp((channel === 'mobile' ? 72 : 24) + between(-14, 18)) },
      { key: 'responds-to-email', score: clamp((channel === 'email' ? 70 : 34) + between(-16, 20)) },
      { key: 'deal-seeker', score: between(8, 92) },
    ]
    members.push({
      id: `member-${String(i + 1).padStart(4, '0')}-${SYNTHETIC}`,
      name: `${SYNTHETIC}: ${given} ${family}`,
      email: `${given}.${family}`.toLowerCase() + `@${EMAIL_DOMAIN}`,
      segment,
      region: REGIONS[between(0, REGIONS.length - 1)]!,
      channel,
      joinedOn: new Date(epoch - joinedDaysAgo * DAY).toISOString().slice(0, 10),
      lastActiveAt: new Date(epoch - idleDays * DAY - between(0, DAY - 1)).toISOString(),
      engagement,
      sessions30d,
      interests,
      signals,
    })
  }
  return members
}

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
  return { users, catalogItems, members: buildMembers() }
}
