import Ajv2020, { type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { schemas, type SchemaName } from './generated/schemas'

export interface ValidationIssue {
  /** JSON pointer to the failing value, such as `/items/0/name`. */
  path: string
  message: string
  keyword: string
}

export type ValidationResult = { ok: true; issues: [] } | { ok: false; issues: ValidationIssue[] }

let ajv: Ajv2020 | undefined

/** One shared Ajv instance with every schema registered, so `$ref`s resolve by `$id`. */
export function getAjv(): Ajv2020 {
  if (ajv) return ajv
  const instance = new Ajv2020({
    allErrors: true,
    strict: true,
    // Object schemas put `required` in the envelope and `properties` in a sibling `allOf` member.
    strictRequired: false,
    allowUnionTypes: true,
  })
  addFormats(instance)
  instance.addKeyword('x-stability')
  for (const schema of Object.values(schemas)) instance.addSchema(schema)
  ajv = instance
  return instance
}

const compiled = new Map<SchemaName, ValidateFunction>()

function validatorFor(name: SchemaName): ValidateFunction {
  let fn = compiled.get(name)
  if (!fn) {
    const id = schemas[name].$id as string
    fn = getAjv().getSchema(id)
    if (!fn) throw new Error(`No schema registered for ${name}`)
    compiled.set(name, fn)
  }
  return fn
}

function toIssue(error: ErrorObject): ValidationIssue {
  const unknownProperty = error.params.unevaluatedProperty ?? error.params.additionalProperty
  const message = `${error.message ?? 'is invalid'}${unknownProperty ? `: ${String(unknownProperty)}` : ''}`
  return { path: error.instancePath || '/', message, keyword: error.keyword }
}

/** Validates a value against a named schema. Never throws for invalid data. */
export function validate(name: SchemaName, data: unknown): ValidationResult {
  const fn = validatorFor(name)
  if (fn(data)) return { ok: true, issues: [] }
  return { ok: false, issues: (fn.errors ?? []).map(toIssue) }
}

export function isValid(name: SchemaName, data: unknown): boolean {
  return validate(name, data).ok
}

export class SchemaValidationError extends Error {
  constructor(
    readonly schema: SchemaName,
    readonly issues: ValidationIssue[],
  ) {
    super(`${schema}: ${issues.map((i) => `${i.path} ${i.message}`).join('; ')}`)
    this.name = 'SchemaValidationError'
  }
}

/** Validates and returns the value typed, or throws a SchemaValidationError. */
export function assertValid<T = unknown>(name: SchemaName, data: unknown): T {
  const result = validate(name, data)
  if (!result.ok) throw new SchemaValidationError(name, result.issues)
  return data as T
}
