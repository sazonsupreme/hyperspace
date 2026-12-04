import { buildSeed } from '@hyperspace/seed'
import { validate } from '@hyperspace/schema'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildMocks, MODES } from '../src/index'

const KEY = 'test-key'
const control = { 'x-hs-control': KEY }
let app: ReturnType<typeof buildMocks>

beforeEach(async () => {
  app = buildMocks({ controlKey: KEY, slowMs: 30, logLevel: 'silent', now: () => new Date('2026-02-02T00:00:00.000Z') })
  await app.ready()
})
afterEach(() => app.close())

const setMode = (mode: string) => app.inject({ method: 'PUT', url: '/control/modes/catalog', headers: control, payload: { mode } })

describe('the catalog mock', () => {
  it('serves the seeded items, each valid against its contract', async () => {
    const { items } = (await app.inject('/partners/catalog/items')).json()
    expect(items).toHaveLength(buildSeed().catalogItems.length)
    for (const item of items) expect(validate('objects/catalog-item', item)).toEqual({ ok: true, issues: [] })
  })

  it('keeps an edit, bumps the version, and refuses a stale one', async () => {
    const id = buildSeed().catalogItems[0]!.id
    const first = await app.inject({ method: 'PATCH', url: `/partners/catalog/items/${id}`, payload: { expectedVersion: 1, status: 'retired' } })
    expect(first.json()).toMatchObject({ id, status: 'retired', version: 2, updatedAt: '2026-02-02T00:00:00.000Z' })
    const stale = await app.inject({ method: 'PATCH', url: `/partners/catalog/items/${id}`, payload: { expectedVersion: 1, status: 'active' } })
    expect(stale.statusCode).toBe(409)
    expect((await app.inject(`/partners/catalog/items/${id}`)).json().status).toBe('retired')
  })

  it('refuses an edit that would break the contract', async () => {
    const id = buildSeed().catalogItems[0]!.id
    const bad = await app.inject({ method: 'PATCH', url: `/partners/catalog/items/${id}`, payload: { expectedVersion: 1, name: 'No marker here' } })
    expect(bad.statusCode).toBe(400)
  })
})

describe('the audience mock', () => {
  const setAudience = (mode: string) => app.inject({ method: 'PUT', url: '/control/modes/audience', headers: control, payload: { mode } })

  it('lists the seeded members, each matching its contract, and serves one by ID', async () => {
    const { members } = (await app.inject('/partners/audience/members')).json()
    expect(members).toHaveLength(buildSeed().members.length)
    for (const member of members) expect(validate('objects/member', member)).toEqual({ ok: true, issues: [] })
    const id = buildSeed().members[0]!.id
    expect((await app.inject(`/partners/audience/members/${id}`)).json().id).toBe(id)
    expect((await app.inject('/partners/audience/members/member-9999-SYNTHETIC')).statusCode).toBe(404)
  })

  const ask = (payload: unknown) => app.inject({ method: 'POST', url: '/partners/audience/query', payload: payload as object })

  it('answers a query with counts, never the rows, and every answer matches its contract', async () => {
    const seed = buildSeed()
    const all = (await ask({ days: 30, measure: 'events', groupBy: 'type' })).json()
    expect(validate('objects/activity-result', all)).toEqual({ ok: true, issues: [] })
    expect(all.scanned).toBe(seed.events.length)
    expect(all.matched).toBe(seed.events.length)
    expect(all.sample).toEqual([])
    expect(all.groups.reduce((sum: number, group: { value: number }) => sum + group.value, 0)).toBe(seed.events.length)
    expect(all.groups.map((group: { value: number }) => group.value)).toEqual([...all.groups.map((group: { value: number }) => group.value)].sort((a: number, b: number) => b - a))
  })

  it('lists every day of the period in order, and looks back only as far as asked', async () => {
    const week = (await ask({ days: 7, measure: 'events', groupBy: 'day' })).json()
    expect(week.groups).toHaveLength(7)
    expect(week.groups.map((group: { key: string }) => group.key)).toEqual([...week.groups.map((group: { key: string }) => group.key)].sort())
    expect(week.groups.at(-1).key).toBe('2025-12-31')
    const month = (await ask({ days: 30, measure: 'events', groupBy: 'day' })).json()
    expect(month.groups).toHaveLength(30)
    expect(week.matched).toBeLessThan(month.matched)
  })

  it('keeps only the kinds of event, the segment and the model scores asked for', async () => {
    const seed = buildSeed()
    const searches = (await ask({ days: 30, measure: 'events', groupBy: 'channel', types: ['search'] })).json()
    expect(searches.matched).toBe(seed.events.filter((event) => event.type === 'search').length)

    const atRisk = new Set(seed.members.filter((member) => member.signals.some((signal) => signal.key === 'at-risk' && signal.score >= 60)).map((member) => member.id))
    const risky = (await ask({ days: 30, measure: 'members', groupBy: 'segment', models: [{ key: 'at-risk', min: 60 }] })).json()
    expect(risky.matched).toBe(seed.events.filter((event) => atRisk.has(event.memberId)).length)
    expect(risky.members).toBeLessThanOrEqual(atRisk.size)

    const lapsing = (await ask({ days: 30, measure: 'events-per-member', groupBy: 'region', segment: 'lapsing' })).json()
    const lapsingIds = new Set(seed.members.filter((member) => member.segment === 'lapsing').map((member) => member.id))
    expect(lapsing.matched).toBe(seed.events.filter((event) => lapsingIds.has(event.memberId)).length)
  })

  it('sends back a page of matching rows when asked, newest first', async () => {
    const first = (await ask({ days: 30, measure: 'events', groupBy: 'type', sample: { size: 5, offset: 0 } })).json()
    const second = (await ask({ days: 30, measure: 'events', groupBy: 'type', sample: { size: 5, offset: 5 } })).json()
    expect(first.sample).toHaveLength(5)
    for (const event of first.sample) expect(validate('objects/activity-event', event)).toEqual({ ok: true, issues: [] })
    expect(first.sample.map((event: { occurredAt: string }) => event.occurredAt)).toEqual([...first.sample.map((event: { occurredAt: string }) => event.occurredAt)].sort().reverse())
    expect(first.sample.at(-1).occurredAt >= second.sample[0].occurredAt).toBe(true)
  })

  it('refuses a query it does not understand, and has no rows when empty', async () => {
    expect((await ask({ days: 3, measure: 'events', groupBy: 'type' })).statusCode).toBe(400)
    expect((await ask({ days: 7, measure: 'events', groupBy: 'type', extra: true })).statusCode).toBe(400)
    await setAudience('empty')
    expect((await ask({ days: 30, measure: 'events', groupBy: 'type' })).json()).toMatchObject({ scanned: 0, matched: 0, members: 0, sample: [] })
  })

  it('has its own mode, apart from the catalog', async () => {
    await setAudience('down')
    expect((await app.inject('/partners/audience/members')).statusCode).toBe(503)
    expect((await app.inject('/partners/catalog/items')).statusCode).toBe(200)
    await setAudience('empty')
    expect((await app.inject('/partners/audience/members')).json()).toEqual({ members: [] })
  })
})

describe('modes', () => {
  it('are set only with the control header', async () => {
    expect((await app.inject({ method: 'PUT', url: '/control/modes/catalog', payload: { mode: 'down' } })).statusCode).toBe(403)
    expect((await app.inject({ method: 'PUT', url: '/control/modes/catalog', headers: { 'x-hs-control': 'wrong' }, payload: { mode: 'down' } })).statusCode).toBe(403)
    expect((await setMode('down')).statusCode).toBe(200)
    expect((await setMode('sideways')).statusCode).toBe(400)
    expect((await app.inject({ method: 'PUT', url: '/control/modes/nobody', headers: control, payload: { mode: 'down' } })).statusCode).toBe(404)
  })

  it('down answers 503, empty has nothing, conflict refuses every edit, slow still answers', async () => {
    const id = buildSeed().catalogItems[0]!.id
    await setMode('down')
    expect((await app.inject('/partners/catalog/items')).statusCode).toBe(503)
    await setMode('empty')
    expect((await app.inject('/partners/catalog/items')).json()).toEqual({ items: [] })
    expect((await app.inject(`/partners/catalog/items/${id}`)).statusCode).toBe(404)
    await setMode('conflict')
    expect((await app.inject({ method: 'PATCH', url: `/partners/catalog/items/${id}`, payload: { expectedVersion: 1, status: 'draft' } })).statusCode).toBe(409)
    await setMode('slow')
    const started = Date.now()
    expect((await app.inject('/partners/catalog/items')).statusCode).toBe(200)
    expect(Date.now() - started).toBeGreaterThanOrEqual(25)
  })

  it('reset puts every mode and every record back', async () => {
    const id = buildSeed().catalogItems[0]!.id
    await setMode('down')
    await app.inject({ method: 'POST', url: '/control/reset', headers: control })
    expect((await app.inject('/health')).json().modes).toEqual({ catalog: 'normal', audience: 'normal' })
    expect((await app.inject(`/partners/catalog/items/${id}`)).json().version).toBe(1)
    expect(MODES).toContain('normal')
  })

  it('health is open and says nothing sensitive', async () => {
    const health = await app.inject('/health')
    expect(health.statusCode).toBe(200)
    expect(JSON.stringify(health.json())).not.toContain(KEY)
  })
})
