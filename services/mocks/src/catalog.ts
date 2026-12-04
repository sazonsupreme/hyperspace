/**
 * The example mock partner: a catalog of items. It holds state the way a real
 * system would (IDs, versions, a change time), so a caller can be tested
 * against edits, conflicts and missing records, not only against fixed JSON.
 *
 * Replace it with the prototype's own partners: one file like this per mock.
 */
import { assertValid, type CatalogItem } from '@hyperspace/schema'

export class Conflict extends Error {}

export class CatalogStore {
  private items = new Map<string, CatalogItem>()

  constructor(
    seed: CatalogItem[],
    private now: () => Date = () => new Date(),
  ) {
    this.reset(seed)
  }

  reset(seed: CatalogItem[]): void {
    this.items = new Map(seed.map((item) => [item.id, structuredClone(item)]))
  }

  list(): CatalogItem[] {
    return [...this.items.values()].sort((a, b) => a.id.localeCompare(b.id))
  }

  get(id: string): CatalogItem | undefined {
    return this.items.get(id)
  }

  /** Changes an item. The caller says which version it read; a stale one is a conflict, as it would be at a real partner. */
  update(id: string, expectedVersion: number, patch: Partial<Pick<CatalogItem, 'name' | 'status'>>): CatalogItem | undefined {
    const current = this.items.get(id)
    if (!current) return undefined
    if (current.version !== expectedVersion) throw new Conflict(`Item ${id} is at version ${current.version}, not ${expectedVersion}`)
    const next = assertValid<CatalogItem>('objects/catalog-item', { ...current, ...patch, version: current.version + 1, updatedAt: this.now().toISOString() })
    this.items.set(id, next)
    return next
  }
}
