/**
 * @hyperspace/logger: structured logs for every service.
 *
 * Guardrail: customer references pass through requests and are never logged in
 * clear. This module enforces that in one place, so no service has to remember.
 * Three layers, because each one alone has a hole:
 *
 *   1. By key. A value under a sensitive key (`customerRef`, `authorization`,
 *      `token` and the like) is redacted at any depth, inside arrays too.
 *   2. By shape. A request is logged as method and path: no query string, no
 *      headers, no body. `customerRef=...` inside any string is redacted.
 *   3. By value. A service registers each customer reference it handles, and
 *      that exact text is removed from every line, wherever it turns up: an
 *      error message, a URL path, a stack trace.
 *
 * Layer 3 is the backstop, not the plan. The plan is still to leave the
 * reference out of the log call.
 */
import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { pino, type DestinationStream, type Logger, type LoggerOptions } from 'pino'

export type { Logger } from 'pino'

export const CORRELATION_HEADER = 'x-correlation-id'

const REDACTED = '[REDACTED]'

/** Keys that hold, or could hold, a customer reference or a credential. Matched without regard to case. */
const SENSITIVE_KEYS = new Set(
  ['customerRef', 'customer_ref', 'customerId', 'customer_id', 'authorization', 'proxy-authorization', 'cookie', 'set-cookie', 'password', 'secret', 'token', 'previewToken', 'x-hs-control'].map((k) =>
    k.toLowerCase(),
  ),
)

const MAX_DEPTH = 12

const isPlain = (value: unknown): value is Record<string, unknown> => {
  if (value === null || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/**
 * Returns a copy with every value under a sensitive key replaced, at any depth.
 * Only plain objects and arrays are walked: an Error, a request or any other
 * class instance is left for its serializer. Past the depth limit a branch is
 * dropped whole rather than written unchecked.
 */
export function redactDeep<T>(value: T, depth = 0, seen: WeakSet<object> = new WeakSet()): T {
  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH || seen.has(value)) return REDACTED as T
    seen.add(value)
    return value.map((item) => redactDeep(item, depth + 1, seen)) as T
  }
  if (!isPlain(value)) return value
  if (depth >= MAX_DEPTH || seen.has(value)) return REDACTED as T
  seen.add(value)
  const out: Record<string, unknown> = {}
  for (const [key, inner] of Object.entries(value)) {
    out[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? REDACTED : redactDeep(inner, depth + 1, seen)
  }
  return out as T
}

/** pino matches paths, not keys, so each key is listed at the depths a child logger is bound at. */
function bindingPaths(): string[] {
  const paths: string[] = []
  for (const key of ['customerRef', 'customer_ref', 'customerId', 'customer_id', 'authorization', 'cookie', 'password', 'secret', 'token', 'previewToken']) {
    paths.push(key, `*.${key}`, `*.*.${key}`, `*.*.*.${key}`)
  }
  return paths
}

// ---- layer 3: scrub by value ------------------------------------------------

const MAX_VALUES = 2000
const MIN_VALUE_LENGTH = 8
const sensitiveValues = new Set<string>()
let valuePattern: RegExp | undefined

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Tells the logger about a value that must never be written, such as the
 * customer reference on the request being handled. From then on that exact
 * text is removed from every log line this process writes.
 *
 * The most recent 2,000 values are kept. Values shorter than 8 characters are
 * not registered: removing a short string everywhere would damage the logs.
 */
export function registerSensitiveValue(value: unknown): void {
  if (typeof value !== 'string' || value.length < MIN_VALUE_LENGTH || sensitiveValues.has(value)) return
  sensitiveValues.add(value)
  if (sensitiveValues.size > MAX_VALUES) sensitiveValues.delete(sensitiveValues.values().next().value!)
  valuePattern = undefined
}

/** Forgets every registered value. For tests. */
export function clearSensitiveValues(): void {
  sensitiveValues.clear()
  valuePattern = undefined
}

function currentValuePattern(): RegExp | undefined {
  if (!sensitiveValues.size) return undefined
  if (!valuePattern) {
    // Each value as written, as it appears inside a JSON string, and as it appears in a URL.
    const forms = new Set<string>()
    for (const value of sensitiveValues) {
      forms.add(value)
      forms.add(JSON.stringify(value).slice(1, -1))
      forms.add(encodeURIComponent(value))
    }
    valuePattern = new RegExp([...forms].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|'), 'g')
  }
  return valuePattern
}

const SENSITIVE_PARAM = /\b(customerRef|customer_ref|customerId|customer_id|previewToken|token|password)=[^&\s"'\\]+/gi

/** The last step before a line is written: removes registered values, and `customerRef=...` in any string. */
export function scrubLine(line: string): string {
  const scrubbed = line.replace(SENSITIVE_PARAM, `$1=${REDACTED}`)
  const pattern = currentValuePattern()
  return pattern ? scrubbed.replace(pattern, REDACTED) : scrubbed
}

// ---- the logger -------------------------------------------------------------

export interface CreateLoggerOptions {
  /** The service's name, written on every line. */
  service: string
  /** Defaults to HS_LOG_LEVEL, then `info`. */
  level?: string
  /** Where lines go. Defaults to stdout. Tests pass a stream to capture them. */
  destination?: DestinationStream
}

export function createLogger(options: CreateLoggerOptions): Logger {
  return pino(loggerOptions(options), options.destination ?? pino.destination({ sync: false }))
}

/** The options alone, for frameworks that build their own pino instance (Fastify). */
export function loggerOptions(options: Pick<CreateLoggerOptions, 'service' | 'level'>): LoggerOptions {
  return {
    level: options.level ?? process.env.HS_LOG_LEVEL ?? 'info',
    base: { service: options.service },
    timestamp: pino.stdTimeFunctions.isoTime,
    // Every log call's fields, at any depth.
    formatters: { log: (object) => redactDeep(object) },
    // pino does not run formatters over what a child logger is bound to, so those are covered by path.
    redact: { paths: bindingPaths(), censor: REDACTED },
    hooks: { streamWrite: scrubLine },
    serializers: {
      req: serializeRequest,
      res: serializeResponse,
      err: pino.stdSerializers.err,
    },
  }
}

interface RequestLike {
  id?: unknown
  method?: string
  url?: string
  headers?: Record<string, unknown>
}

/** Logs the method and path only. No query string, no headers, no body. */
export function serializeRequest(req: RequestLike): Record<string, unknown> {
  const correlationId = req.headers?.[CORRELATION_HEADER]
  return {
    id: req.id,
    method: req.method,
    path: stripQuery(req.url),
    correlationId: typeof correlationId === 'string' && CORRELATION_ID.test(correlationId) ? correlationId : undefined,
  }
}

export function serializeResponse(res: { statusCode?: number }): Record<string, unknown> {
  return { statusCode: res.statusCode }
}

/** `/partners/catalog/items?customerRef=abc` becomes `/partners/catalog/items`. */
export function stripQuery(url: string | undefined): string | undefined {
  if (url === undefined) return undefined
  const cut = url.search(/[?#]/)
  return cut === -1 ? url : url.slice(0, cut)
}

/**
 * What to log when no route matched. A framework's default "route not found"
 * line carries the raw URL, query string included; log this instead.
 */
export function notFoundFields(request: { method?: string; url?: string }): { method?: string; path?: string } {
  return { method: request.method, path: stripQuery(request.url) }
}

let hashKey: Buffer | undefined

function currentHashKey(): Buffer {
  if (!hashKey) {
    const configured = process.env.HS_LOG_HASH_KEY
    // With no key configured, each process makes its own, so a hash means nothing outside that process.
    hashKey = configured ? Buffer.from(configured, 'utf8') : randomBytes(32)
  }
  return hashKey
}

/**
 * A short, stable, one-way stand-in for a customer reference, for the rare case
 * a log line has to tell two requests apart. It is keyed, so someone holding a
 * list of references cannot work out which one a hash belongs to without the
 * key. It is never a substitute for leaving the reference out.
 */
export function hashRef(ref: string): string {
  return `ref_${createHmac('sha256', currentHashKey()).update(ref).digest('hex').slice(0, 12)}`
}

/** Sets or clears the key `hashRef` uses. For tests. */
export function setHashKey(key: string | undefined): void {
  hashKey = key === undefined ? undefined : Buffer.from(key, 'utf8')
}

const CORRELATION_ID = /^[A-Za-z0-9._:-]{8,128}$/

/** Reuses the caller's correlation ID when it sent a sane one; otherwise mints one. */
export function correlationIdFrom(headers: Record<string, unknown> | undefined): string {
  const incoming = headers?.[CORRELATION_HEADER]
  if (typeof incoming === 'string' && CORRELATION_ID.test(incoming)) return incoming
  return randomUUID()
}
