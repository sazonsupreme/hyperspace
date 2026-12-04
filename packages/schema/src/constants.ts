/**
 * Values the code needs as values, not only as types. Each list is the same
 * list a schema states; a test keeps the two in step.
 */
import type { SeedUser } from './generated/types'

/** What a signed-in user may do. Derived from the contract, so the two cannot differ. */
export type Role = SeedUser['role']

/** Every role, in the order screens list them. The same set as `common/defs#/$defs/role`. */
export const ROLES = ['admin', 'editor', 'reviewer', 'viewer'] as const satisfies readonly Role[]

/** The word every synthetic record carries in its name. */
export const SYNTHETIC = 'SYNTHETIC'
