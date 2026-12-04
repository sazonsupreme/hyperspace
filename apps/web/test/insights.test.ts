import { buildSeed } from '@hyperspace/seed'
import { describe, expect, it } from 'vitest'
import { average, countBy, engagementBy, hiddenFrom, joinedByMonth, share, signalShares, toggled } from '../src/insights'

const members = buildSeed().members

describe('the insight helpers', () => {
  it('count every member once under each dimension, and list every value', () => {
    for (const dimension of ['segment', 'region', 'channel'] as const) {
      const rows = countBy(members, dimension)
      expect(rows.reduce((sum, row) => sum + row.value, 0), dimension).toBe(members.length)
    }
    expect(countBy([], 'segment').map((row) => row.value)).toEqual([0, 0, 0, 0])
  })

  it('average engagement per value, and say zero where there is nobody', () => {
    const rows = engagementBy(members, 'segment')
    const active = rows.find((row) => row.key === 'active')!
    const dormant = rows.find((row) => row.key === 'dormant')!
    expect(active.value).toBeGreaterThan(dormant.value)
    expect(engagementBy([], 'region').every((row) => row.value === 0)).toBe(true)
    expect(average([])).toBe(0)
    expect(share(1, 0)).toBe(0)
  })

  it('lay the months out oldest first with no gaps, and count every member', () => {
    const rows = joinedByMonth(members)
    expect(rows.reduce((sum, row) => sum + row.value, 0)).toBe(members.length)
    expect(rows.map((row) => row.key)).toEqual([...rows.map((row) => row.key)].sort())
    for (let i = 1; i < rows.length; i++) {
      const [py, pm] = rows[i - 1]!.key.split('-').map(Number) as [number, number]
      const [y, m] = rows[i]!.key.split('-').map(Number) as [number, number]
      expect(y * 12 + m).toBe(py * 12 + pm + 1)
    }
    expect(joinedByMonth([])).toEqual([])
  })

  it('rank the signals by the share who show them strongly', () => {
    const rows = signalShares(members)
    expect(rows).toHaveLength(5)
    expect(rows.map((row) => row.value)).toEqual([...rows.map((row) => row.value)].sort((a, b) => b - a))
    for (const row of rows) expect(row.value).toBeGreaterThanOrEqual(0)
    for (const row of rows) expect(row.value).toBeLessThanOrEqual(100)
  })

  it('keep what is switched off in a list, in a fixed order, and drop names it does not know', () => {
    const known = ['a', 'b', 'c'] as const
    expect(hiddenFrom('c,x,a', known)).toEqual(['c', 'a'])
    expect(hiddenFrom(undefined, known)).toEqual([])
    expect(toggled([], 'b', known)).toBe('b')
    expect(toggled(['c'], 'a', known)).toBe('a,c')
    expect(toggled(['b'], 'b', known)).toBeUndefined()
  })
})
