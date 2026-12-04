/**
 * Questions asked of the activity events. The events are many, so the app
 * never fetches them: it sends a query to the partner, which does the counting
 * and sends back the answer and at most a page of matching rows.
 */
import 'server-only'

import { isValid, type ActivityQuery, type ActivityResult } from '@hyperspace/schema'
import { getSession } from './index'

export type ActivityAnswer = { ok: true; result: ActivityResult } | { ok: false; reason: 'signed-out' | 'unavailable' }

const mocksUrl = (): string => process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`

/** Runs one query. An answer that does not match the contract is treated as no answer. */
export async function runActivityQuery(query: ActivityQuery): Promise<ActivityAnswer> {
  if (!(await getSession())) return { ok: false, reason: 'signed-out' }
  try {
    const response = await fetch(`${mocksUrl()}/partners/audience/query`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(query),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) return { ok: false, reason: 'unavailable' }
    const result: unknown = await response.json()
    return isValid('objects/activity-result', result) ? { ok: true, result: result as ActivityResult } : { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
