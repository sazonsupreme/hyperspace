/**
 * The app's data module: the one door to Payload.
 *
 * No other file under `src/app/(app)` or `src/components` talks to Payload or
 * to the repository's server code. Every read and write goes through here, as
 * the signed-in user, with access control on. Payload's Local API skips access
 * control unless told otherwise, so one forgotten flag elsewhere would bypass
 * every role. A test enforces the boundary.
 */
import 'server-only'

import config from '@payload-config'
import { canUseApp, demoSwitchEnabled, isAppAccount, levelFor, listDemoUsers, seedPassword, type DemoUser, type Level } from '@hyperspace/repository'
import type { Role } from '@hyperspace/schema'
import { login, logout } from '@payloadcms/next/auth'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { APP_BASE, SCREENS, type Screen } from '@/navigation/registry'
import { resolveScreen } from '@/navigation/visible'

export interface SessionUser {
  id: number | string
  userId: string
  name: string
  email: string
  role: Role
}

export interface Session {
  user: SessionUser
}

const repository = () => getPayload({ config })

/** The signed-in user, or null. An account with no access to the app is not a session. */
export async function getSession(): Promise<Session | null> {
  // Read the request first. It tells Next.js this page is rendered per request, so a
  // build never tries to render it ahead of time, with no request and no database.
  const requestHeaders = await headers()
  const payload = await repository()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!user || user.collection !== 'users' || !canUseApp(user.role)) return null
  return { user: { id: user.id, userId: user.userId ?? `user-${user.id}`, name: user.name, email: user.email, role: user.role } }
}

export type ScreenAccess = { allowed: true; session: Session; screen: Screen; level: Exclude<Level, 'hidden'>; rest: string[] } | { allowed: false; session: Session; screen: Screen }

/**
 * The gate every screen passes before it renders anything: who is signed in,
 * and may their role see this screen? Nobody signed in is sent to the sign-in
 * page. A role that may not see the screen gets `allowed: false`, and the page
 * shows the permission-denied state. A test checks that every page under the
 * shell calls this or `screenAccessForPath`.
 */
export async function screenAccess(screenId: string): Promise<ScreenAccess> {
  const session = (await getSession()) ?? redirect(`${APP_BASE}/sign-in`)
  const screen = SCREENS.find((s) => s.id === screenId)
  if (!screen) throw new Error(`No screen ${screenId} in the navigation registry`)
  const level = levelFor(session.user.role, screen.group)
  return level === 'hidden' ? { allowed: false, session, screen } : { allowed: true, session, screen, level, rest: [] }
}

/** The same gate for a route that serves many screens: it finds the screen from the path. Null when the path is no screen. */
export async function screenAccessForPath(segments: string[]): Promise<ScreenAccess | null> {
  const session = (await getSession()) ?? redirect(`${APP_BASE}/sign-in`)
  const resolved = resolveScreen(segments, session.user.role)
  if (resolved.kind === 'notFound') return null
  if (resolved.kind === 'denied') return { allowed: false, session, screen: resolved.screen }
  return { allowed: true, session, screen: resolved.screen, level: resolved.level, rest: resolved.rest }
}

export type SignInResult = { ok: true; user: SessionUser } | { ok: false }

/**
 * Signs in with Payload's own sign-in. Every failure is the same answer: an
 * unknown address, a wrong password, a locked account and an account that may
 * not use the app are told nothing that sets them apart.
 */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  if (!(await isAppAccount(await repository(), email))) return { ok: false }
  try {
    const { user } = await login({ collection: 'users', config, email, password })
    if (!user || !canUseApp(user.role)) return { ok: false }
    return { ok: true, user: { id: user.id, userId: user.userId ?? `user-${user.id}`, name: user.name, email: user.email, role: user.role } }
  } catch {
    return { ok: false }
  }
}

export async function signOut(): Promise<void> {
  await logout({ config })
}

/**
 * Prototype only: the seeded SYNTHETIC users a demo can switch to, so it can
 * change hands fast. Empty unless HS_DEMO_SWITCH_USER is "true", and only for
 * someone already signed in.
 */
export async function demoUsers(): Promise<DemoUser[]> {
  if (!demoSwitchEnabled() || !(await getSession())) return []
  const users = await listDemoUsers(await repository())
  return users.filter((u) => canUseApp(u.role as Role))
}

/** Prototype only: signs in as another seeded SYNTHETIC user. Refused unless the caller is signed in and the shortcut is on. */
export async function switchDemoUser(userId: string): Promise<SignInResult> {
  const target = (await demoUsers()).find((u) => u.userId === userId)
  if (!target) return { ok: false }
  return signIn(target.email, seedPassword())
}
