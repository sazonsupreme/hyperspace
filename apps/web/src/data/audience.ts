/**
 * The example audience, as the app reads it. The audience is a mock partner
 * system (services/mocks), reached over HTTP the way a real insights system
 * would be, so a screen can be shown working, slow, empty and down.
 */
import 'server-only'

import { isValid, type Member } from '@hyperspace/schema'
import { getSession } from './index'

export type MembersResult = { ok: true; members: Member[] } | { ok: false; reason: 'signed-out' | 'unavailable' }
export type MemberResult = { ok: true; member: Member } | { ok: false; reason: 'signed-out' | 'unavailable' | 'not-found' }

const mocksUrl = (): string => process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`
const request = (path: string) => fetch(`${mocksUrl()}/partners/audience${path}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })

/** Every member of the audience. Records that do not match the contract are left out, never shown as they came. */
export async function listMembers(): Promise<MembersResult> {
  if (!(await getSession())) return { ok: false, reason: 'signed-out' }
  try {
    const response = await request('/members')
    if (!response.ok) return { ok: false, reason: 'unavailable' }
    const body = (await response.json()) as { members?: unknown[] }
    return { ok: true, members: (body.members ?? []).filter((member): member is Member => isValid('objects/member', member)) }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}

/** One member, by ID. */
export async function getMember(id: string): Promise<MemberResult> {
  if (!(await getSession())) return { ok: false, reason: 'signed-out' }
  try {
    const response = await request(`/members/${encodeURIComponent(id)}`)
    if (response.status === 404) return { ok: false, reason: 'not-found' }
    if (!response.ok) return { ok: false, reason: 'unavailable' }
    const member: unknown = await response.json()
    return isValid('objects/member', member) ? { ok: true, member: member as Member } : { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
