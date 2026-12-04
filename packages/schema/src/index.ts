/**
 * @hyperspace/schema: the contracts.
 *
 * Contracts come before code. Change the JSON Schema under schemas/ first, run
 * `pnpm generate`, and let the compatibility test tell you what you broke.
 */
export { CONTRACT_VERSION, schemas, sdl, type JsonSchema, type SchemaName } from './generated/schemas'
export type * from './generated/types'
export { assertValid, getAjv, isValid, SchemaValidationError, validate, type ValidationIssue, type ValidationResult } from './validate'
export * from './constants'
