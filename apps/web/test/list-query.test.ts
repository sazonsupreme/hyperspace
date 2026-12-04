import { describe, expect, it } from 'vitest'
import { compareBy, first, hrefWith, matches, paginate } from '../src/list-query'

describe('reading the address', () => {
  it('takes the first value of a repeated parameter', () => {
    expect(first(['a', 'b'])).toBe('a')
    expect(first('a')).toBe('a')
    expect(first(undefined)).toBeUndefined()
  })
})

describe('searching', () => {
  it('needs every word, in any order and any case', () => {
    expect(matches('Alpha item item-alpha', 'ALPHA item')).toBe(true)
    expect(matches('Alpha item', 'item alpha')).toBe(true)
    expect(matches('Alpha item', 'alpha bravo')).toBe(false)
    expect(matches('Alpha item', '  ')).toBe(true)
  })
})

describe('sorting', () => {
  const rows = [{ n: 'b', v: 10 }, { n: 'a', v: 2 }, { n: 'c', v: 1 }]
  it('orders text and numbers, both ways', () => {
    expect([...rows].sort(compareBy((r) => r.n, 'asc')).map((r) => r.n)).toEqual(['a', 'b', 'c'])
    expect([...rows].sort(compareBy((r) => r.v, 'desc')).map((r) => r.v)).toEqual([10, 2, 1])
  })
})

describe('paging', () => {
  const rows = [1, 2, 3, 4, 5, 6]
  it('cuts a page and says where it sits', () => {
    expect(paginate(rows, 1, 5)).toEqual({ rows: [1, 2, 3, 4, 5], total: 6, page: 1, pageCount: 2, from: 1, to: 5 })
    expect(paginate(rows, 2, 5)).toEqual({ rows: [6], total: 6, page: 2, pageCount: 2, from: 6, to: 6 })
  })

  it('shows the nearest real page for a page that does not exist', () => {
    expect(paginate(rows, 99, 5).page).toBe(2)
    expect(paginate(rows, 0, 5).page).toBe(1)
    expect(paginate(rows, Number.NaN, 5).page).toBe(1)
  })

  it('has one empty page when there is nothing', () => {
    expect(paginate([], 1, 5)).toEqual({ rows: [], total: 0, page: 1, pageCount: 1, from: 0, to: 0 })
  })
})

describe('building an address', () => {
  it('keeps what is set, changes what is asked, and drops what is empty', () => {
    expect(hrefWith('/app/items', { q: 'a', status: undefined })).toBe('/app/items?q=a')
    expect(hrefWith('/app/items', { q: 'a' }, { status: 'draft' })).toBe('/app/items?q=a&status=draft')
    expect(hrefWith('/app/items', { q: 'a' }, { q: undefined })).toBe('/app/items')
  })
})
