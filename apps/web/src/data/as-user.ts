/**
 * Payload's Local API, bound to the signed-in user with access control on.
 *
 * The Local API skips access control unless a call says `overrideAccess: false`
 * and names the user. Forgetting either is silent: the call works, for
 * everyone. So a screen's data functions never call the Local API directly.
 * They call these, which cannot forget.
 */
import 'server-only'

import type { CollectionSlug, Payload, Where } from 'payload'
import type { SessionUser } from './index'

export interface AsUser {
  find(args: { collection: CollectionSlug; where?: Where; limit?: number; page?: number; sort?: string; draft?: boolean }): ReturnType<Payload['find']>
  findByID(args: { collection: CollectionSlug; id: string | number; draft?: boolean }): ReturnType<Payload['findByID']>
  count(args: { collection: CollectionSlug; where?: Where }): ReturnType<Payload['count']>
}

export function asUser(payload: Payload, user: SessionUser): AsUser {
  // What every call carries. `depth: 0` keeps a read to the document asked for.
  const actor = { ...user, collection: 'users' as const }
  const guard = { user: actor, overrideAccess: false, depth: 0 } as const
  return {
    find: (args) => payload.find({ ...args, ...guard }),
    findByID: (args) => payload.findByID({ ...args, ...guard }),
    count: (args) => payload.count({ collection: args.collection, where: args.where, user: actor, overrideAccess: false }),
  }
}
