/**
 * The example partner's records, as the app reads them. The catalog is a mock
 * partner system (services/mocks), reached over HTTP the way a real one would
 * be, so a screen can be shown working, slow, empty and down.
 */
import 'server-only'

import { isValid, type CatalogItem } from '@hyperspace/schema'
import { getSession } from './index'

export type CatalogResult = { ok: true; items: CatalogItem[] } | { ok: false; reason: 'signed-out' | 'unavailable' }

const mocksUrl = (): string => process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`

/** Every catalog item the partner has. Records that do not match the contract are left out, never shown as they came. */
export async function listCatalogItems(): Promise<CatalogResult> {
  if (!(await getSession())) return { ok: false, reason: 'signed-out' }
  try {
    const response = await fetch(`${mocksUrl()}/partners/catalog/items`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (!response.ok) return { ok: false, reason: 'unavailable' }
    const body = (await response.json()) as { items?: unknown[] }
    const items = (body.items ?? []).filter((item): item is CatalogItem => isValid('objects/catalog-item', item))
    return { ok: true, items }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
