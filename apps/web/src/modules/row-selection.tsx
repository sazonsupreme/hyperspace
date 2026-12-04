'use client'

import { Checkbox } from '@hyperspace/ui/components/checkbox'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

interface Selection {
  selected: ReadonlySet<string>
  toggle: (id: string, on: boolean) => void
  setMany: (ids: string[], on: boolean) => void
  clear: () => void
}

const SelectionContext = createContext<Selection | null>(null)

/** What is ticked. Read it in any client component under a `SelectionProvider`. */
export function useSelection(): Selection {
  const selection = useContext(SelectionContext)
  if (!selection) throw new Error('Row selection needs a <SelectionProvider> around the table and its bulk action bar.')
  return selection
}

/**
 * Module: which rows are ticked. Wrap a table and its bulk action bar in this.
 * The ticks are kept while a person searches, sorts and pages, and are gone
 * when they leave the screen: a selection is a passing thing, so it is not in
 * the address.
 */
export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const setMany = useCallback((ids: string[], on: boolean) => {
    setSelected((current) => {
      const next = new Set(current)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }, [])
  const value = useMemo<Selection>(() => ({ selected, setMany, toggle: (id, on) => setMany([id], on), clear: () => setSelected(new Set()) }), [selected, setMany])
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>
}

/** The tick box in a table's heading: ticks or clears every row on show. */
export function SelectAllCheckbox({ ids, label }: { ids: string[]; label: string }) {
  const { selected, setMany } = useSelection()
  const count = ids.filter((id) => selected.has(id)).length
  const all = ids.length > 0 && count === ids.length
  return <Checkbox aria-label={label} checked={all} indeterminate={count > 0 && !all} onCheckedChange={(on) => setMany(ids, on === true)} data-select="all" />
}

/** The tick box on one row. */
export function SelectRowCheckbox({ id, label }: { id: string; label: string }) {
  const { selected, toggle } = useSelection()
  return <Checkbox aria-label={label} checked={selected.has(id)} onCheckedChange={(on) => toggle(id, on === true)} data-select={id} />
}
