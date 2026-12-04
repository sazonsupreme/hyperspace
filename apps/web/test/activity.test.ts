import { describe, expect, it } from 'vitest'
import { count, groupLabel, modelsFrom, modelsParam, statement, withModel } from '../src/activity'

describe('model filters in the address', () => {
  it('reads what it knows, once per model, in a fixed order, and drops the rest', () => {
    expect(modelsFrom('deal-seeker:40,at-risk:60')).toEqual([
      { key: 'deal-seeker', min: 40 },
      { key: 'at-risk', min: 60 },
    ])
    expect(modelsFrom('at-risk:60,at-risk:80,nobody:60,deal-seeker:55')).toEqual([{ key: 'at-risk', min: 60 }])
    expect(modelsFrom(undefined)).toEqual([])
  })

  it('writes them back the way it reads them, and nothing when there are none', () => {
    const models = modelsFrom('prefers-mobile:60,deal-seeker:80')
    expect(modelsFrom(modelsParam(models))).toEqual(models)
    expect(modelsParam([])).toBeUndefined()
  })

  it('sets one model to a level, changes it, and takes it off', () => {
    const one = withModel([], 'at-risk', 60)
    expect(one).toEqual([{ key: 'at-risk', min: 60 }])
    expect(withModel(one, 'at-risk', 80)).toEqual([{ key: 'at-risk', min: 80 }])
    expect(withModel(withModel(one, 'deal-seeker', 40), 'at-risk', undefined)).toEqual([{ key: 'deal-seeker', min: 40 }])
  })
})

describe('the query, written out', () => {
  it('joins the members only when the question needs them', () => {
    expect(statement({ days: 30, measure: 'events', groupBy: 'type' })).not.toContain('JOIN members')
    expect(statement({ days: 30, measure: 'events', groupBy: 'region' })).toContain('JOIN members')
    expect(statement({ days: 7, measure: 'members', groupBy: 'type', models: [{ key: 'at-risk', min: 60 }] })).toContain("score(members, 'at-risk') >= 60")
  })

  it('says what is counted, how it is split, and what is kept', () => {
    const text = statement({ days: 14, measure: 'events-per-member', groupBy: 'day', segment: 'new', types: ['search', 'save'] })
    expect(text).toContain('COUNT(*) / COUNT(DISTINCT member_id) AS events_per_member')
    expect(text).toContain("INTERVAL '14 days'")
    expect(text).toContain("events.type IN ('search', 'save')")
    expect(text).toContain("members.segment = 'new'")
    expect(text).toContain('ORDER BY 1')
  })
})

describe('labels and numbers', () => {
  it('reads a group key the way a person would', () => {
    expect(groupLabel('day', '2025-12-24')).toBe('Dec 24')
    expect(groupLabel('type', 'message-open')).toBe('Messages')
    expect(groupLabel('segment', 'lapsing')).toBe('Lapsing')
    expect(groupLabel('channel', 'something-new')).toBe('something-new')
  })

  it('separates thousands, and keeps one decimal place for a ratio', () => {
    expect(count(9812)).toBe('9,812')
    expect(count(12.5)).toBe('12.5')
    expect(count(0)).toBe('0')
  })
})
