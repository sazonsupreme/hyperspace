/**
 * What a role sees. Pure functions over the registry and the permission table,
 * so the sidebar, the routes and the tests all ask the same question the same way.
 */
import type { Role } from '@hyperspace/schema'
import { canUseApp, canUseBackOffice, levelFor, type Level, type NavGroup } from '@hyperspace/repository/permissions'
import { GROUP_LABELS, GROUP_ORDER, OUT_LINKS, SCREENS, hrefFor, type OutLink, type Screen } from './registry'

export interface NavItem {
  screen: Screen
  href: string
  /** act: the role can change something there. read: it can only look. */
  level: Exclude<Level, 'hidden'>
}

export interface NavSection {
  group: NavGroup
  label: string | null
  items: NavItem[]
}

/** The navigation for a role: only the groups it may see, in the registry's order. */
export function navigationFor(role: Role | undefined, screens: Screen[] = SCREENS): NavSection[] {
  if (!canUseApp(role)) return []
  const sections: NavSection[] = []
  for (const group of GROUP_ORDER) {
    const level = levelFor(role, group)
    if (level === 'hidden') continue
    const items = screens.filter((s) => s.group === group && s.inNav !== false).map((screen) => ({ screen, href: hrefFor(screen), level }))
    if (items.length) sections.push({ group, label: GROUP_LABELS[group], items })
  }
  return sections
}

/** The links out of the app a role is shown. Only links whose destination exists. */
export function outLinksFor(role: Role | undefined, links: OutLink[] = OUT_LINKS): OutLink[] {
  if (!canUseApp(role)) return []
  return links.filter((link) => link.built && (!link.adminsOnly || canUseBackOffice(role)))
}

export type Resolved =
  | { kind: 'screen'; screen: Screen; level: Exclude<Level, 'hidden'>; rest: string[] }
  /** The screen exists and this role may not see it. */
  | { kind: 'denied'; screen: Screen }
  | { kind: 'notFound' }

/**
 * Which screen a path under the app's base belongs to, and whether this role
 * may open it. The longest matching route wins, so `review/history` is not `review`.
 */
export function resolveScreen(segments: string[], role: Role | undefined, screens: Screen[] = SCREENS): Resolved {
  const path = segments.join('/')
  const match = screens.filter((s) => (s.path === '' ? path === '' : path === s.path || path.startsWith(`${s.path}/`))).sort((a, b) => b.path.length - a.path.length)[0]
  if (!match) return { kind: 'notFound' }
  const level = levelFor(role, match.group)
  if (level === 'hidden') return { kind: 'denied', screen: match }
  const rest = match.path ? path.slice(match.path.length).split('/').filter(Boolean) : []
  return { kind: 'screen', screen: match, level, rest }
}
