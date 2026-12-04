import { afterEach, describe, expect, it } from 'vitest'
import {
  CORRELATION_HEADER,
  clearSensitiveValues,
  correlationIdFrom,
  createLogger,
  hashRef,
  notFoundFields,
  redactDeep,
  registerSensitiveValue,
  scrubLine,
  setHashKey,
  stripQuery,
} from '../src/index'

const SECRET = 'customer-SYNTHETIC-reference-0001'

function capture() {
  const lines: string[] = []
  const logger = createLogger({ service: 'test', level: 'trace', destination: { write: (line: string) => void lines.push(line) } })
  return { logger, lines, text: () => lines.join('') }
}

afterEach(() => {
  clearSensitiveValues()
  setHashKey(undefined)
})

describe('by key: a value under a sensitive key never reaches a log line', () => {
  it('redacts customerRef at any depth, inside arrays, whatever its case', () => {
    const { logger, text } = capture()
    logger.info({ customerRef: SECRET }, 'top')
    logger.info({ a: { b: { c: { d: { e: { f: { customerRef: SECRET } } } } } } }, 'seven deep')
    logger.info({ batch: [{ request: { customerRef: SECRET } }, [{ CustomerRef: SECRET }]] }, 'in arrays')
    logger.info({ customer_id: SECRET, CUSTOMERREF: SECRET }, 'other spellings')
    expect(text()).not.toContain(SECRET)
    expect(text().match(/\[REDACTED\]/g)).toHaveLength(6)
  })

  it('redacts credentials, preview tokens and the control header', () => {
    const { logger, text } = capture()
    logger.info({ headers: { authorization: 'Bearer abc123', cookie: 'payload-token=abc123', 'x-hs-control': 'abc123' } }, 'headers')
    logger.info({ previewToken: 'abc123', password: 'abc123', token: 'abc123', secret: 'abc123' }, 'fields')
    expect(text()).not.toContain('abc123')
  })

  it('covers what a child logger is bound to', () => {
    const { logger, text } = capture()
    logger.child({ customerRef: SECRET, request: { customerRef: SECRET } }).info('bound')
    expect(text()).not.toContain(SECRET)
  })

  it('drops a branch it cannot check rather than writing it', () => {
    let deep: Record<string, unknown> = { customerRef: SECRET }
    for (let i = 0; i < 20; i++) deep = { next: deep }
    const loop: Record<string, unknown> = { name: 'loop' }
    loop.self = loop
    const { logger, text } = capture()
    logger.info({ deep, loop }, 'too deep, and circular')
    expect(text()).not.toContain(SECRET)
    expect(JSON.stringify(redactDeep({ loop }))).toContain('[REDACTED]')
  })

  it('leaves the rest of the line alone', () => {
    const { logger, lines } = capture()
    logger.info({ item: { itemId: 'hs-item-example-slot-2', count: 3, ok: true, none: null } }, 'kept')
    expect(JSON.parse(lines[0]!).item).toEqual({ itemId: 'hs-item-example-slot-2', count: 3, ok: true, none: null })
  })
})

describe('by shape: requests and URLs', () => {
  it('logs a request as method and path, without its query string or headers', () => {
    const { logger, lines } = capture()
    logger.info(
      { req: { id: 'r1', method: 'GET', url: `/partners/catalog/lookups?customerRef=${SECRET}&experimentId=x`, headers: { [CORRELATION_HEADER]: 'corr-12345678', 'user-agent': 'x' } } },
      'request',
    )
    const line = JSON.parse(lines[0]!)
    expect(line.req).toEqual({ id: 'r1', method: 'GET', path: '/partners/catalog/lookups', correlationId: 'corr-12345678' })
    expect(lines[0]).not.toContain(SECRET)
  })

  it('does not log a correlation header that could be anything', () => {
    const { logger, lines } = capture()
    logger.info({ req: { method: 'GET', url: '/x', headers: { [CORRELATION_HEADER]: `not an id ${SECRET}` } } }, 'request')
    expect(lines[0]).not.toContain(SECRET)
    expect(JSON.parse(lines[0]!).req.correlationId).toBeUndefined()
  })

  it('redacts customerRef=... inside any string: a message, a URL, an error', () => {
    const { logger, text } = capture()
    logger.info(`Route GET:/partners/catalog/items?customerRef=${SECRET}&x=1 not found`)
    logger.warn({ url: `https://synthetic.example/a?customer_ref=${SECRET}`, err: new Error(`fetch failed: /x?token=${SECRET}`) }, 'failed')
    expect(text()).not.toContain(SECRET)
    expect(text()).toContain('customerRef=[REDACTED]&x=1')
  })

  it('gives a safe line for a route that matched nothing', () => {
    expect(notFoundFields({ method: 'GET', url: `/nope?customerRef=${SECRET}` })).toEqual({ method: 'GET', path: '/nope' })
  })
})

describe('by value: a registered reference is removed wherever it turns up', () => {
  it('in a message, an error, a path, a stack trace and an unexpected key', () => {
    registerSensitiveValue(SECRET)
    const { logger, text } = capture()
    logger.info(`No decision for ${SECRET}`)
    logger.error({ err: new Error(`The partner has no answer for ${SECRET}`) }, 'lookup failed')
    logger.info({ path: `/partners/catalog/eligibility/${SECRET}`, who: SECRET, list: [SECRET] }, 'unexpected places')
    expect(text()).not.toContain(SECRET)
    expect(text()).toContain('No decision for [REDACTED]')
  })

  it('in its JSON-escaped and URL-encoded forms too', () => {
    const awkward = 'customer "SYNTHETIC" a/b c&d'
    registerSensitiveValue(awkward)
    const { logger, text } = capture()
    logger.info({ note: `saw ${awkward}`, url: `/x/${encodeURIComponent(awkward)}` }, 'awkward')
    expect(text()).not.toContain('SYNTHETIC')
  })

  it('ignores values too short to remove safely, and anything that is not a string', () => {
    registerSensitiveValue('abc')
    registerSensitiveValue(42)
    registerSensitiveValue(undefined)
    expect(scrubLine('abc 42 undefined')).toBe('abc 42 undefined')
  })

  it('keeps the most recent 2,000 values', () => {
    for (let i = 0; i < 2001; i++) registerSensitiveValue(`customer-SYNTHETIC-${String(i).padStart(5, '0')}`)
    expect(scrubLine('customer-SYNTHETIC-00000 customer-SYNTHETIC-02000')).toBe('customer-SYNTHETIC-00000 [REDACTED]')
  })
})

describe('helpers', () => {
  it('writes the service name and an ISO timestamp on every line', () => {
    const { logger, lines } = capture()
    logger.info('hello')
    const line = JSON.parse(lines[0]!)
    expect(line.service).toBe('test')
    expect(line.time).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })

  it('stripQuery drops the query string and fragment', () => {
    expect(stripQuery('/a/b?x=1#y')).toBe('/a/b')
    expect(stripQuery('/a/b')).toBe('/a/b')
    expect(stripQuery(undefined)).toBeUndefined()
  })

  it('hashRef is stable, short, and keyed: the same reference hashes differently under another key', () => {
    setHashKey('SYNTHETIC key one')
    const one = hashRef(SECRET)
    expect(hashRef(SECRET)).toBe(one)
    expect(one).toMatch(/^ref_[0-9a-f]{12}$/)
    expect(one).not.toBe(hashRef(`${SECRET}x`))
    setHashKey('SYNTHETIC key two')
    expect(hashRef(SECRET)).not.toBe(one)
    setHashKey(undefined)
    expect(hashRef(SECRET)).not.toBe(one)
    expect(hashRef(SECRET)).toBe(hashRef(SECRET))
  })

  it('correlationIdFrom reuses a sane incoming ID and replaces anything else', () => {
    expect(correlationIdFrom({ [CORRELATION_HEADER]: 'corr-12345678' })).toBe('corr-12345678')
    expect(correlationIdFrom({ [CORRELATION_HEADER]: 'bad id with spaces' })).toMatch(/^[0-9a-f-]{36}$/)
    expect(correlationIdFrom(undefined)).toMatch(/^[0-9a-f-]{36}$/)
  })
})
