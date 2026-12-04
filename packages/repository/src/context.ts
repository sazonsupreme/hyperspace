/**
 * Who is making a request, as the repository needs to know them.
 */
import type { Role } from '@hyperspace/schema'
import type { PayloadRequest } from 'payload'

export interface RepositoryUser {
  id: number | string
  userId?: string | null
  name?: string | null
  email?: string | null
  role?: Role | null
  collection?: string
}

export const userOf = (req: PayloadRequest): RepositoryUser | undefined => (req.user as RepositoryUser | null) ?? undefined

export const roleOf = (req: PayloadRequest): Role | undefined => userOf(req)?.role ?? undefined
