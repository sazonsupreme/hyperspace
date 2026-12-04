/**
 * The mocks service. Every mock partner lives under `/partners/<name>`, and
 * one control endpoint switches each between modes, so a demo or a test can
 * show what the app does when a partner is slow, down, in conflict or empty.
 *
 * The control endpoint asks for a header. It is a test hook, not a feature:
 * nothing in the app's own flows may call it.
 */
import { CORRELATION_HEADER, loggerOptions } from '@hyperspace/logger'
import { validate, type ActivityQuery } from '@hyperspace/schema'
import { buildSeed, EPOCH } from '@hyperspace/seed'
import Fastify, { type FastifyInstance } from 'fastify'
import { AudienceStore } from './audience'
import { CatalogStore, Conflict } from './catalog'

export const MODES = ['normal', 'slow', 'down', 'conflict', 'empty'] as const
export type Mode = (typeof MODES)[number]

export const CONTROL_HEADER = 'x-hs-control'
export const DEFAULT_CONTROL_KEY = 'local-control-only'

export interface MocksOptions {
  controlKey?: string
  /** How long `slow` waits before answering, in milliseconds. */
  slowMs?: number
  logLevel?: string
  now?: () => Date
}

const PARTNERS = ['catalog', 'audience'] as const
type Partner = (typeof PARTNERS)[number]

export function buildMocks(options: MocksOptions = {}): FastifyInstance {
  const controlKey = options.controlKey ?? process.env.HS_MOCKS_CONTROL_KEY ?? DEFAULT_CONTROL_KEY
  const slowMs = options.slowMs ?? 1500
  const app = Fastify({ logger: loggerOptions({ service: 'mocks', level: options.logLevel }), requestIdHeader: CORRELATION_HEADER })

  const modes: Record<Partner, Mode> = { catalog: 'normal', audience: 'normal' }
  const catalog = new CatalogStore(buildSeed().catalogItems, options.now)
  const seed = buildSeed()
  const audience = new AudienceStore(seed.members, seed.events, Date.parse(EPOCH))

  app.get('/health', async () => ({ ok: true, partners: PARTNERS, modes }))

  // ---- control: set a partner's mode, or put everything back ----------------
  const controlled = (key: unknown): boolean => typeof key === 'string' && key === controlKey

  app.get('/control/modes', async (request, reply) => {
    if (!controlled(request.headers[CONTROL_HEADER])) return reply.code(403).send({ error: 'The control endpoint needs its header.' })
    return { modes }
  })

  app.put<{ Params: { partner: string }; Body: { mode?: string } }>('/control/modes/:partner', async (request, reply) => {
    if (!controlled(request.headers[CONTROL_HEADER])) return reply.code(403).send({ error: 'The control endpoint needs its header.' })
    const { partner } = request.params
    const mode = request.body?.mode
    if (!(PARTNERS as readonly string[]).includes(partner)) return reply.code(404).send({ error: `No mock partner called ${partner}.` })
    if (!(MODES as readonly string[]).includes(mode ?? '')) return reply.code(400).send({ error: `Mode must be one of: ${MODES.join(', ')}.` })
    modes[partner as Partner] = mode as Mode
    return { partner, mode }
  })

  app.post('/control/reset', async (request, reply) => {
    if (!controlled(request.headers[CONTROL_HEADER])) return reply.code(403).send({ error: 'The control endpoint needs its header.' })
    for (const partner of PARTNERS) modes[partner] = 'normal'
    catalog.reset(buildSeed().catalogItems)
    audience.reset(seed.members, seed.events)
    return { modes }
  })

  // ---- the catalog partner ---------------------------------------------------
  app.register(async (partner) => {
    partner.addHook('preHandler', async (_request, reply) => {
      const mode = modes.catalog
      if (mode === 'down') return reply.code(503).send({ error: 'The catalog is down (mock mode).' })
      if (mode === 'slow') await new Promise((resolve) => setTimeout(resolve, slowMs))
    })

    partner.get('/items', async () => ({ items: modes.catalog === 'empty' ? [] : catalog.list() }))

    partner.get<{ Params: { id: string } }>('/items/:id', async (request, reply) => {
      const item = modes.catalog === 'empty' ? undefined : catalog.get(request.params.id)
      return item ?? reply.code(404).send({ error: 'No such item.' })
    })

    partner.patch<{ Params: { id: string }; Body: { expectedVersion?: number; name?: string; status?: 'draft' | 'active' | 'retired' } }>('/items/:id', async (request, reply) => {
      const { expectedVersion, name, status } = request.body ?? {}
      if (typeof expectedVersion !== 'number') return reply.code(400).send({ error: 'Say which version you read: expectedVersion.' })
      if (modes.catalog === 'conflict') return reply.code(409).send({ error: 'Someone else changed this item (mock mode).' })
      try {
        const next = catalog.update(request.params.id, expectedVersion, { ...(name === undefined ? {} : { name }), ...(status === undefined ? {} : { status }) })
        return next ?? reply.code(404).send({ error: 'No such item.' })
      } catch (error) {
        if (error instanceof Conflict) return reply.code(409).send({ error: error.message })
        return reply.code(400).send({ error: (error as Error).message })
      }
    })
  }, { prefix: '/partners/catalog' })

  // ---- the audience partner: read-only --------------------------------------
  app.register(async (partner) => {
    partner.addHook('preHandler', async (_request, reply) => {
      const mode = modes.audience
      if (mode === 'down') return reply.code(503).send({ error: 'The audience is down (mock mode).' })
      if (mode === 'slow') await new Promise((resolve) => setTimeout(resolve, slowMs))
    })

    partner.get('/members', async () => ({ members: modes.audience === 'empty' ? [] : audience.list() }))

    partner.get<{ Params: { id: string } }>('/members/:id', async (request, reply) => {
      const member = modes.audience === 'empty' ? undefined : audience.get(request.params.id)
      return member ?? reply.code(404).send({ error: 'No such member.' })
    })

    // The activity events are never served whole. A caller asks a question and gets the counts back.
    partner.post<{ Body: unknown }>('/query', async (request, reply) => {
      const checked = validate('objects/activity-query', request.body)
      if (!checked.ok) return reply.code(400).send({ error: 'That is not a query this partner understands.', issues: checked.issues })
      return audience.query(request.body as ActivityQuery, modes.audience === 'empty')
    })
  }, { prefix: '/partners/audience' })

  return app
}
