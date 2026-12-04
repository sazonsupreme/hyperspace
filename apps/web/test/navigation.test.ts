import { ROLES } from '@hyperspace/schema'
import { GROUP_ACCESS, levelFor } from '@hyperspace/repository/permissions'
import { describe, expect, it } from 'vitest'
import { APP_BASE, GROUP_ORDER, OUT_LINKS, SCREENS, hrefFor } from '../src/navigation/registry'
import { navigationFor, outLinksFor, resolveScreen } from '../src/navigation/visible'

describe('the registry', () => {
  it('has unique IDs and paths, and Home at the base', () => {
    expect(new Set(SCREENS.map((s) => s.id)).size).toBe(SCREENS.length)
    expect(new Set(SCREENS.map((s) => s.path)).size).toBe(SCREENS.length)
    expect(hrefFor(SCREENS.find((s) => s.id === 'home')!)).toBe(APP_BASE)
  })

  it('puts every screen in a group the permission table knows', () => {
    for (const screen of SCREENS) expect(Object.keys(GROUP_ACCESS), screen.id).toContain(screen.group)
    expect([...GROUP_ORDER].sort()).toEqual(Object.keys(GROUP_ACCESS).sort())
  })

  it('never claims /admin or /api, which are the back office and its API', () => {
    for (const screen of SCREENS) expect(hrefFor(screen)).toMatch(new RegExp(`^${APP_BASE}(/|$)`))
  })
})

describe('what each role sees', () => {
  it('is exactly the groups the permission table does not hide', () => {
    for (const role of ROLES) {
      const shown = navigationFor(role).flatMap((section) => section.items.map((item) => item.screen.id))
      const expected = SCREENS.filter((s) => s.inNav !== false && levelFor(role, s.group) !== 'hidden').map((s) => s.id)
      expect(shown.sort(), role).toEqual(expected.sort())
    }
  })

  it('is nothing at all for someone with no role', () => {
    expect(navigationFor(undefined)).toEqual([])
    expect(outLinksFor(undefined)).toEqual([])
  })

  it('shows the back office link to admins only', () => {
    expect(outLinksFor('admin').map((l) => l.id)).toContain('back-office')
    for (const role of ROLES.filter((r) => r !== 'admin')) expect(outLinksFor(role).map((l) => l.id), role).not.toContain('back-office')
    expect(OUT_LINKS.find((l) => l.id === 'back-office')?.adminsOnly).toBe(true)
  })
})

describe('resolving an address', () => {
  it('finds the screen, denies a hidden one, and knows what is not there', () => {
    expect(resolveScreen([], 'viewer')).toMatchObject({ kind: 'screen', screen: { id: 'home' } })
    expect(resolveScreen(['items', 'abc'], 'viewer')).toMatchObject({ kind: 'screen', screen: { id: 'items' }, level: 'read', rest: ['abc'] })
    expect(resolveScreen(['settings'], 'viewer')).toMatchObject({ kind: 'denied', screen: { id: 'preferences' } })
    expect(resolveScreen(['nowhere'], 'admin')).toEqual({ kind: 'notFound' })
  })

  it('lands every registry route on itself, for a role that may see it', () => {
    for (const screen of SCREENS) {
      const role = ROLES.find((r) => levelFor(r, screen.group) !== 'hidden')!
      expect(resolveScreen(screen.path ? screen.path.split('/') : [], role), screen.id).toMatchObject({ kind: 'screen', screen: { id: screen.id } })
    }
  })
})
