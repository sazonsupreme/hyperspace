import { describe, expect, it } from 'vitest'
import { assertValid, getAjv, ROLES, schemas, SchemaValidationError, validate } from '../src/index'

describe('the schemas', () => {
  it('all compile, with every $ref resolved', () => {
    const ajv = getAjv()
    for (const schema of Object.values(schemas)) expect(ajv.getSchema(schema.$id as string), String(schema.$id)).toBeTypeOf('function')
  })

  it('each say whether they are stable or still a draft', () => {
    for (const [name, schema] of Object.entries(schemas)) expect(['stable', 'draft'], name).toContain(schema['x-stability'])
  })

  it('list the same roles the code does', () => {
    expect((schemas['common/defs'].$defs as { role: { enum: string[] } }).role.enum).toEqual([...ROLES])
  })
})

describe('a seeded user', () => {
  const user = { userId: 'user-editor-1', name: 'Editor 1 SYNTHETIC', email: 'editor1@example.test', role: 'editor' }

  it('is valid as the seed writes it', () => {
    expect(validate('objects/user', user)).toEqual({ ok: true, issues: [] })
  })

  it('must say it is synthetic, use the reserved test domain, and carry nothing extra', () => {
    expect(validate('objects/user', { ...user, name: 'Editor 1' }).ok).toBe(false)
    expect(validate('objects/user', { ...user, email: 'editor1@a-real-company.com' }).ok).toBe(false)
    expect(validate('objects/user', { ...user, phone: '555-0100' }).ok).toBe(false)
    expect(() => assertValid('objects/user', { ...user, role: 'owner' })).toThrow(SchemaValidationError)
  })
})
