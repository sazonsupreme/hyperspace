/**
 * Who can do what. One table, read by Payload's access rules and by the app's
 * navigation, so a screen never offers what the server would refuse.
 *
 * This is the starter's example table. A prototype replaces the roles (in
 * packages/schema) and the groups here with its own, from its UI spec.
 *
 * This file imports nothing from Payload, so the browser can load it.
 */
import type { Role } from '@hyperspace/schema'

/** Roles that may sign in to the app. A service account, when a prototype adds one, is left out here. */
export const APP_ROLES: readonly Role[] = ['admin', 'editor', 'reviewer', 'viewer']

export const canUseApp = (role: Role | undefined): boolean => role !== undefined && APP_ROLES.includes(role)

/** The back office (Payload's stock admin) is for admins only. */
export const canUseBackOffice = (role: Role | undefined): boolean => role === 'admin'

/** act: at least one write action there. read: read-only. hidden: no nav item, and the URL shows the permission-denied page. */
export type Level = 'act' | 'read' | 'hidden'

export type NavGroup = 'home' | 'workspace' | 'insights' | 'review' | 'settings'

/** What each role sees in the app, group by group. */
export const GROUP_ACCESS: Record<NavGroup, Record<Role, Level>> = {
  home: { admin: 'act', editor: 'act', reviewer: 'act', viewer: 'act' },
  workspace: { admin: 'act', editor: 'act', reviewer: 'read', viewer: 'read' },
  insights: { admin: 'act', editor: 'act', reviewer: 'read', viewer: 'read' },
  review: { admin: 'read', editor: 'read', reviewer: 'act', viewer: 'hidden' },
  settings: { admin: 'act', editor: 'hidden', reviewer: 'hidden', viewer: 'hidden' },
}

export const levelFor = (role: Role | undefined, group: NavGroup): Level => (role === undefined ? 'hidden' : GROUP_ACCESS[group][role])

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  editor: 'Editor',
  reviewer: 'Reviewer',
  viewer: 'Viewer',
}
