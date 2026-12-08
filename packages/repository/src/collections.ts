/**
 * The Payload collections. The starter has one: users. A prototype adds its
 * own content model here, one collection per object, each with access rules
 * that read the permission table.
 */
import { ROLES } from '@hyperspace/schema'
import type { Access, CollectionConfig } from 'payload'
import { roleOf, userOf } from './context'
import { ROLE_LABELS, canUseBackOffice } from './permissions'

const isAdmin: Access = ({ req }) => canUseBackOffice(roleOf(req))

/** An admin sees every user. Everyone else sees themself. */
const selfOrAdmin: Access = ({ req }) => {
  const user = userOf(req)
  if (!user) return false
  return canUseBackOffice(user.role ?? undefined) ? true : { id: { equals: user.id } }
}

/** True when the app has been told a public https address, which is how a hosted copy is served (HS_WEB_ORIGINS). */
export const servedOverHttps = (env: Record<string, string | undefined> = process.env): boolean =>
  (env.HS_WEB_ORIGINS ?? '').split(',').some((origin) => origin.trim().startsWith('https://'))

export const users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'User', plural: 'Users' },
  admin: { useAsTitle: 'name', group: 'Access', defaultColumns: ['name', 'email', 'role'] },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 10,
    lockTime: 60 * 1000,
    // On one laptop the app is plain http, so the cookie cannot be marked secure.
    // A hosted copy is https, and there the browser must never send it any other way.
    cookies: { sameSite: 'Lax', secure: servedOverHttps() },
  },
  access: {
    // Only admins enter the back office.
    admin: ({ req }) => canUseBackOffice(roleOf(req)),
    read: selfOrAdmin,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
    unlock: isAdmin,
  },
  lockDocuments: false,
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      // A prototype guardrail: nobody here is a real person.
      validate: (value: unknown) => (typeof value === 'string' && value.includes('SYNTHETIC')) || 'This is a prototype on synthetic data. Put SYNTHETIC in the name.',
    },
    { name: 'userId', type: 'text', unique: true, index: true, admin: { description: 'A stable handle, such as user-editor-1. Recorded on every change this user makes.' } },
    {
      name: 'role',
      type: 'select',
      required: true,
      // In the token too, so a client that holds one can read the role from it. The access rules do not rely
      // on that: Payload loads the user afresh on every request, so a changed role takes effect at once.
      saveToJWT: true,
      options: ROLES.map((value) => ({ label: ROLE_LABELS[value], value })),
    },
  ],
}

export const collections: CollectionConfig[] = [users]
