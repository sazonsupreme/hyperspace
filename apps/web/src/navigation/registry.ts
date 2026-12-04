/**
 * The navigation registry: the shell's manifest.
 *
 * Every screen is one entry here and one folder of routes. The shell reads
 * this list and nothing else, so adding a screen changes no shell file.
 *
 * A screen that is not built yet still has its entry: its route says so, and
 * every role's permissions for it are already testable.
 */
import type { NavGroup } from '@hyperspace/repository/permissions'
import { ActivityIcon, BlocksIcon, ChartColumnIcon, DatabaseIcon, HouseIcon, LayoutListIcon, SettingsIcon, UsersIcon, WrenchIcon, type LucideIcon } from 'lucide-react'

/** The app's base path. `/admin` and `/api` stay Payload's. */
export const APP_BASE = '/app'

export interface Screen {
  id: string
  label: string
  group: NavGroup
  /** The route under the app's base path. Empty for Home. */
  path: string
  icon: LucideIcon
  /** False until the screen exists. Until then the route says it is on its way. */
  built: boolean
  /** False for a screen that has routes and a level but no place in the sidebar. */
  inNav?: boolean
}

export const GROUP_LABELS: Record<NavGroup, string | null> = {
  home: null,
  insights: 'Insights',
  workspace: 'Workspace',
  settings: 'Settings',
}

export const GROUP_ORDER: NavGroup[] = ['home', 'insights', 'workspace', 'settings']

/** The starter's example screens. Replace everything but Home with the prototype's own. */
export const SCREENS: Screen[] = [
  { id: 'home', label: 'Home', group: 'home', path: '', icon: HouseIcon, built: true },
  { id: 'insights', label: 'Overview', group: 'insights', path: 'insights', icon: ChartColumnIcon, built: true },
  { id: 'members', label: 'Members', group: 'insights', path: 'members', icon: UsersIcon, built: true },
  { id: 'activity', label: 'Activity', group: 'insights', path: 'activity', icon: ActivityIcon, built: true },
  { id: 'explore', label: 'Data visualization', group: 'insights', path: 'explore', icon: DatabaseIcon, built: true },
  // The plain list example. It keeps its address and its permissions, and has no place in the sidebar.
  { id: 'items', label: 'Items', group: 'workspace', path: 'items', icon: LayoutListIcon, built: true, inNav: false },
  // Working examples of components for whoever builds the next screen. No place in the sidebar.
  { id: 'examples', label: 'Component examples', group: 'workspace', path: 'examples', icon: BlocksIcon, built: true, inNav: false },
  { id: 'preferences', label: 'Preferences', group: 'settings', path: 'settings', icon: SettingsIcon, built: false },
]

/** Links that leave the app. The back office is for admins only. */
export interface OutLink {
  id: string
  label: string
  href: string
  icon: LucideIcon
  adminsOnly: boolean
  /** False until the destination exists. */
  built: boolean
}

export const OUT_LINKS: OutLink[] = [{ id: 'back-office', label: 'Back office', href: '/admin', icon: WrenchIcon, adminsOnly: true, built: true }]

export const hrefFor = (screen: Pick<Screen, 'path'>): string => (screen.path ? `${APP_BASE}/${screen.path}` : APP_BASE)
