/**
 * Loads the SYNTHETIC seed into the repository, and the prototype-only
 * shortcuts a demo uses to change hands.
 */
import type { SeedDataset } from '@hyperspace/seed'
import type { Payload } from 'payload'
import { DEFAULT_SEED_PASSWORD } from './config'
import { APP_ROLES } from './permissions'

type Doc = Record<string, unknown>

export const seedPassword = (): string => process.env.HS_SEED_USER_PASSWORD ?? DEFAULT_SEED_PASSWORD

export interface SeedReport {
  byCollection: Record<string, { created: number; updated: number; unchanged: number }>
}

/** Loads the seed. Safe to run twice: a record that is already there and the same is left alone. */
export async function loadSeed(payload: Payload, dataset: SeedDataset, options: { password?: string } = {}): Promise<SeedReport> {
  const report: SeedReport = { byCollection: {} }
  const count = (collection: string, what: 'created' | 'updated' | 'unchanged') => {
    const row = (report.byCollection[collection] ??= { created: 0, updated: 0, unchanged: 0 })
    row[what]++
  }
  const password = options.password ?? seedPassword()
  for (const user of dataset.users) {
    const found = await payload.find({ collection: 'users', where: { userId: { equals: user.userId } }, depth: 0, limit: 1, overrideAccess: true })
    const existing = found.docs[0] as unknown as Doc | undefined
    const data = { userId: user.userId, name: user.name, email: user.email, role: user.role }
    if (!existing) {
      await payload.create({ collection: 'users', data: { ...data, password } as never, overrideAccess: true })
      count('users', 'created')
    } else if (existing.name !== data.name || existing.email !== data.email || existing.role !== data.role) {
      await payload.update({ collection: 'users', id: existing.id as number, data: data as never, overrideAccess: true })
      count('users', 'updated')
    } else count('users', 'unchanged')
  }
  return report
}

/**
 * True when this address belongs to an account that may use the app. Asked
 * before a sign-in is tried, so an account that may not is turned away
 * without a session ever being made for it.
 */
export async function isAppAccount(payload: Payload, email: string): Promise<boolean> {
  const { docs } = await payload.find({ collection: 'users', where: { email: { equals: email.toLowerCase() } }, depth: 0, limit: 1, overrideAccess: true })
  const role = (docs[0] as unknown as Doc | undefined)?.role
  return typeof role === 'string' && (APP_ROLES as readonly string[]).includes(role)
}

/**
 * The demo's "Switch user" control is a prototype-only shortcut: it signs in
 * as another seeded SYNTHETIC user with the shared seed password. It is off
 * unless HS_DEMO_SWITCH_USER is "true".
 */
export const demoSwitchEnabled = (): boolean => process.env.HS_DEMO_SWITCH_USER === 'true'

export interface DemoUser {
  userId: string
  name: string
  email: string
  role: string
}

/** The seeded SYNTHETIC users a demo may switch to. Empty when the shortcut is off. */
export async function listDemoUsers(payload: Payload): Promise<DemoUser[]> {
  if (!demoSwitchEnabled()) return []
  const { docs } = await payload.find({
    collection: 'users',
    depth: 0,
    pagination: false,
    overrideAccess: true,
    sort: 'userId',
    where: { and: [{ userId: { like: 'user-' } }, { name: { like: 'SYNTHETIC' } }] },
  })
  return (docs as unknown as Doc[]).map((d) => ({ userId: String(d.userId), name: String(d.name), email: String(d.email), role: String(d.role) }))
}
