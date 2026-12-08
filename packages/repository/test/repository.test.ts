/**
 * The repository against a real Postgres. It uses its own throwaway database
 * (`hyperspace_test`, which `pnpm stack up` creates), with the tables made straight
 * from the config, so it never touches what the running app is using.
 */
import { buildSeed } from '@hyperspace/seed'
import type { Payload } from 'payload'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { assertSafeToServe, DEFAULT_DATABASE_URL, loadSeed, openRepository, servedOverHttps } from '../src/index'

const base = process.env.HS_DATABASE_URL ?? DEFAULT_DATABASE_URL
const TEST_URL = process.env.HS_TEST_DATABASE_URL ?? base.replace(/\/[^/]+$/, '/hyperspace_test')

let payload: Payload

beforeAll(async () => {
  // Start from nothing: drop whatever an earlier run left.
  const client = new pg.Client({ connectionString: TEST_URL })
  await client.connect()
  await client.query('DROP SCHEMA IF EXISTS core CASCADE')
  await client.query('CREATE SCHEMA core')
  await client.end()
  payload = await openRepository({ databaseUrl: TEST_URL, push: true, logLevel: 'silent' })
})

afterAll(async () => {
  await payload?.destroy()
})

describe('the seed loader', () => {
  it('creates every seeded user, and changes nothing on a second run', async () => {
    const seed = buildSeed()
    const first = await loadSeed(payload, seed)
    expect(first.byCollection.users).toEqual({ created: seed.users.length, updated: 0, unchanged: 0 })
    const second = await loadSeed(payload, seed)
    expect(second.byCollection.users).toEqual({ created: 0, updated: 0, unchanged: seed.users.length })
  })

  it('refuses a user whose name does not say SYNTHETIC', async () => {
    await expect(
      payload.create({ collection: 'users', data: { email: 'real.person@example.test', password: 'x', name: 'Real Person', role: 'viewer' } as never, overrideAccess: true }),
    ).rejects.toThrow()
  })
})

describe('access to users', () => {
  const asUser = async (userId: string) => {
    const found = await payload.find({ collection: 'users', where: { userId: { equals: userId } }, limit: 1, overrideAccess: true })
    return { ...(found.docs[0] as object), collection: 'users' } as never
  }

  it('an admin reads every user', async () => {
    const all = await payload.find({ collection: 'users', user: await asUser('user-admin-1'), overrideAccess: false, pagination: false })
    expect(all.docs).toHaveLength(buildSeed().users.length)
  })

  it('anyone else reads only themself, and cannot create a user', async () => {
    const editor = await asUser('user-editor-1')
    const seen = await payload.find({ collection: 'users', user: editor, overrideAccess: false, pagination: false })
    expect(seen.docs.map((d) => (d as { userId?: string }).userId)).toEqual(['user-editor-1'])
    await expect(
      payload.create({ collection: 'users', data: { email: 'extra@example.test', password: 'x', name: 'Extra SYNTHETIC', role: 'admin' } as never, user: editor, overrideAccess: false }),
    ).rejects.toThrow()
  })
})

describe('serving beyond this laptop', () => {
  it('is refused while the local-only defaults are still in place', () => {
    expect(() => assertSafeToServe(['http://localhost:3000'], 'hyperspace-dev-only-secret-not-for-any-real-use', {})).not.toThrow()
    expect(() => assertSafeToServe(['https://demo.example.test'], 'hyperspace-dev-only-secret-not-for-any-real-use', {})).toThrow(/local-only settings/)
    expect(() => assertSafeToServe(['https://demo.example.test'], 'a-different-secret', { HS_SEED_USER_PASSWORD: 'changed', HS_DEMO_SWITCH_USER: 'false' })).not.toThrow()
  })

  it('marks the session cookie secure only when the app has an https address', () => {
    expect(servedOverHttps({})).toBe(false)
    expect(servedOverHttps({ HS_WEB_ORIGINS: 'http://localhost:3000' })).toBe(false)
    expect(servedOverHttps({ HS_WEB_ORIGINS: 'https://demo.example.test' })).toBe(true)
    expect(servedOverHttps({ HS_WEB_ORIGINS: 'http://localhost:3000, https://demo.example.test' })).toBe(true)
  })
})
