/**
 * The compatibility check: compares two versions of the contract
 * and lists every change that could surprise a client.
 *
 * It is a whitelist, not a blacklist. Only three kinds of change pass without
 * a word: a new schema, a new optional property, and edits to descriptions and
 * examples. Everything else is reported, at one of two levels:
 *
 *   breaking   A reader or writer that was correct against the old schema can
 *              be wrong against the new one: something was removed, became
 *              required, or got narrower.
 *   dangerous  The schema got wider: a requirement dropped, an enum value
 *              added, a bound loosened. Old data still validates, but a client
 *              that relied on the old promise may not cope.
 *
 * Unknown keywords count as breaking. Reordering `allOf` is reported too; that
 * is a false positive the check accepts in exchange for missing nothing.
 */
import { buildSchema, findBreakingChanges, findDangerousChanges } from 'graphql'

export type JsonSchema = Record<string, unknown>

export type Severity = 'breaking' | 'dangerous'

export interface ContractChange {
  /** The schema's short name, such as `objects/user`, or `graphql/api`. */
  schema: string
  /** Where in the schema, such as `properties/items/items/properties/name`. */
  path: string
  severity: Severity
  kind: string
  detail: string
}

const isObject = (v: unknown): v is JsonSchema => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined ? [] : [v])
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const show = (v: unknown) => (v === undefined ? '(none)' : JSON.stringify(v))

/** Keywords that say nothing about what is valid. */
const FREE = new Set(['description', 'examples', '$comment'])

/** Maps of name to schema: a removed entry breaks, a new entry is additive. */
const NAMED_SCHEMAS = new Set(['properties', '$defs'])

/** A single subschema that narrows what is valid when it is added. */
const NARROWING_SCHEMAS = new Set([
  'items',
  'additionalProperties',
  'unevaluatedProperties',
  'unevaluatedItems',
  'not',
  'if',
  'then',
  'else',
  'contains',
  'propertyNames',
])

const LOWER_BOUNDS = new Set(['minimum', 'exclusiveMinimum', 'minLength', 'minItems', 'minProperties', 'minContains'])
const UPPER_BOUNDS = new Set(['maximum', 'exclusiveMaximum', 'maxLength', 'maxItems', 'maxProperties', 'maxContains'])

/** Added or changed is breaking; removed is dangerous. */
const NARROWING_VALUES = new Set(['const', 'format', 'pattern', 'multipleOf'])

/** Changing any of these changes what the schema is, or what other schemas resolve to. */
const IDENTITY = new Set(['$ref', '$id', '$schema', 'title'])

function walk(schema: string, path: string, oldS: unknown, newS: unknown, out: ContractChange[]): void {
  if (!isObject(oldS) || !isObject(newS)) {
    if (!same(oldS, newS)) out.push({ schema, path: path || '(root)', severity: 'breaking', kind: 'schemaReplaced', detail: `${show(oldS)} -> ${show(newS)}` })
    return
  }
  const at = (suffix: string) => (path ? `${path}/${suffix}` : suffix)
  const report = (severity: Severity, kind: string, detail: string, where = path) =>
    out.push({ schema, path: where || '(root)', severity, kind, detail })

  for (const key of new Set([...Object.keys(oldS), ...Object.keys(newS)])) {
    const o = oldS[key]
    const n = newS[key]
    if (FREE.has(key) || same(o, n)) continue

    if (key === 'x-stability') {
      if (o === 'stable' && n !== 'stable') report('breaking', 'stabilityLowered', `${show(o)} -> ${show(n)}`)
      continue
    }

    if (NAMED_SCHEMAS.has(key)) {
      const oldMap = isObject(o) ? o : {}
      const newMap = isObject(n) ? n : {}
      for (const name of Object.keys(oldMap)) {
        if (!(name in newMap)) report('breaking', 'propertyRemoved', name, at(key))
        else walk(schema, at(`${key}/${name}`), oldMap[name], newMap[name], out)
      }
      continue
    }

    if (key === 'required') {
      const before = new Set(asArray(o).map(String))
      const after = new Set(asArray(n).map(String))
      const added = [...after].filter((r) => !before.has(r))
      const removed = [...before].filter((r) => !after.has(r))
      if (added.length) report('breaking', 'requiredAdded', added.join(', '))
      if (removed.length) report('dangerous', 'requiredRemoved', removed.join(', '))
      continue
    }

    if (key === 'enum') {
      if (!Array.isArray(o)) report('breaking', 'enumAdded', show(n))
      else if (!Array.isArray(n)) report('dangerous', 'enumRemoved', show(o))
      else {
        const before = new Set(o.map((v) => JSON.stringify(v)))
        const after = new Set(n.map((v) => JSON.stringify(v)))
        const removed = [...before].filter((v) => !after.has(v))
        const added = [...after].filter((v) => !before.has(v))
        if (removed.length) report('breaking', 'enumValueRemoved', removed.join(', '))
        if (added.length) report('dangerous', 'enumValueAdded', added.join(', '))
      }
      continue
    }

    if (key === 'type') {
      const before = asArray(o).map(String)
      const after = asArray(n).map(String)
      if (!before.length) report('breaking', 'typeAdded', after.join('|'))
      else if (!after.length) report('dangerous', 'typeRemoved', before.join('|'))
      else if (before.every((t) => after.includes(t))) report('dangerous', 'typeWidened', `${before.join('|')} -> ${after.join('|')}`)
      else report('breaking', 'typeChanged', `${before.join('|')} -> ${after.join('|')}`)
      continue
    }

    if (NARROWING_SCHEMAS.has(key)) {
      if (isObject(o) && isObject(n)) walk(schema, at(key), o, n, out)
      else if (o === undefined) {
        if (n !== true) report('breaking', 'constraintAdded', `${key} added`)
      } else if (n === undefined) {
        if (o !== true) report('dangerous', 'constraintRemoved', `${key} removed`)
      } else if (n === false || (isObject(n) && o === true)) {
        report('breaking', 'constraintTightened', `${key}: ${show(o)} -> ${show(n)}`)
      } else {
        report('dangerous', 'constraintLoosened', `${key}: ${show(o)} -> ${show(n)}`)
      }
      continue
    }

    if (key === 'allOf') {
      const before = asArray(o)
      const after = asArray(n)
      if (before.length !== after.length) report('breaking', 'allOfChanged', `${before.length} -> ${after.length} members`)
      before.forEach((member, i) => i < after.length && walk(schema, at(`allOf/${i}`), member, after[i], out))
      continue
    }

    if (key === 'oneOf' || key === 'anyOf') {
      const before = asArray(o)
      const after = asArray(n)
      if (after.length < before.length) report('breaking', 'optionRemoved', `${key}: ${before.length} -> ${after.length}`)
      if (after.length > before.length) report('dangerous', 'optionAdded', `${key}: ${before.length} -> ${after.length}`)
      before.forEach((member, i) => i < after.length && walk(schema, at(`${key}/${i}`), member, after[i], out))
      continue
    }

    if (LOWER_BOUNDS.has(key) || UPPER_BOUNDS.has(key)) {
      const before = o as number | undefined
      const after = n as number | undefined
      const tighter =
        after !== undefined && (before === undefined || (LOWER_BOUNDS.has(key) ? after > before : after < before))
      report(tighter ? 'breaking' : 'dangerous', tighter ? 'boundTightened' : 'boundLoosened', `${key}: ${show(before)} -> ${show(after)}`)
      continue
    }

    if (key === 'uniqueItems') {
      report(n === true ? 'breaking' : 'dangerous', n === true ? 'boundTightened' : 'boundLoosened', `uniqueItems: ${show(o)} -> ${show(n)}`)
      continue
    }

    if (NARROWING_VALUES.has(key)) {
      report(n === undefined ? 'dangerous' : 'breaking', n === undefined ? `${key}Removed` : `${key}Changed`, `${show(o)} -> ${show(n)}`)
      continue
    }

    if (IDENTITY.has(key)) {
      report('breaking', `${key.replace('$', '')}Changed`, `${show(o)} -> ${show(n)}`)
      continue
    }

    // Anything this check does not understand: patternProperties, dependentRequired,
    // prefixItems, default, a new x- keyword. Reported, never waved through.
    report('breaking', 'keywordChanged', `${key}: ${show(o)} -> ${show(n)}`)
  }
}

/** Every reportable change between two sets of JSON Schemas, keyed by short name. */
export function findSchemaChanges(oldSchemas: Record<string, JsonSchema>, newSchemas: Record<string, JsonSchema>): ContractChange[] {
  const out: ContractChange[] = []
  for (const name of Object.keys(oldSchemas).sort()) {
    const next = newSchemas[name]
    if (!next) {
      out.push({ schema: name, path: '(root)', severity: 'breaking', kind: 'schemaRemoved', detail: name })
      continue
    }
    walk(name, '', oldSchemas[name], next, out)
  }
  return out
}

/** Every reportable change between two versions of a GraphQL schema, by graphql-js's own rules. */
export function findSdlChanges(name: string, oldSdl: string, newSdl: string): ContractChange[] {
  const before = buildSchema(oldSdl)
  const after = buildSchema(newSdl)
  const toChange = (severity: Severity) => (c: { type: string; description: string }) => ({
    schema: `graphql/${name}`,
    path: '(sdl)',
    severity,
    kind: c.type,
    detail: c.description,
  })
  return [...findBreakingChanges(before, after).map(toChange('breaking')), ...findDangerousChanges(before, after).map(toChange('dangerous'))]
}

export const majorOf = (version: string): number => Number(version.split('.')[0])

/** Stable schemas gate the build; draft schemas only warn. */
export function isStable(schema: JsonSchema | undefined): boolean {
  return schema?.['x-stability'] === 'stable'
}

// ---------------------------------------------------------------------------
// A contract, and the verdict on it against its accepted baseline
// ---------------------------------------------------------------------------

export interface Contract {
  version: string
  schemas: Record<string, JsonSchema>
  /** SDL files by name. Each is compared with the baseline file of the same name. */
  sdl: Record<string, string>
}

export interface BaselineVerdict {
  /** Changes to contracts that were stable in the baseline. These gate. */
  gating: ContractChange[]
  /** Changes to draft contracts. Reported, never blocking. */
  warnings: ContractChange[]
  /** True when the tests can pass as things stand: nothing gating at all. */
  inStep: boolean
  /** True when `baseline:accept` may take the current contract as the new baseline. */
  acceptable: boolean
  /** Why it is not acceptable, in words. */
  reason?: string
}

/**
 * Compares the current contract with the accepted baseline.
 *
 * - A schema counts as stable if it was stable in the baseline, so retagging it
 *   `draft` does not get a change past the gate (and the retag itself is reported).
 * - The tests pass only when nothing gates. An additive change needs nothing;
 *   anything else needs a deliberate `baseline:accept`.
 * - `baseline:accept` refuses a breaking change unless the contract's major
 *   version went up, or the caller gives a reason that is written to the log.
 */
export function compareWithBaseline(baseline: Contract, current: Contract, options: { allowBreakingReason?: string } = {}): BaselineVerdict {
  const all = findSchemaChanges(baseline.schemas, current.schemas)
  const gating = all.filter((c) => isStable(baseline.schemas[c.schema]))
  const warnings = all.filter((c) => !isStable(baseline.schemas[c.schema]))

  for (const name of Object.keys(baseline.sdl)) {
    if (!(name in current.sdl)) gating.push({ schema: `graphql/${name}`, path: '(sdl)', severity: 'breaking', kind: 'schemaRemoved', detail: name })
  }
  for (const [name, before] of Object.entries(baseline.sdl)) {
    const after = current.sdl[name]
    if (after) gating.push(...findSdlChanges(name, before, after))
  }

  const breaking = gating.filter((c) => c.severity === 'breaking')
  const bumped = majorOf(current.version) > majorOf(baseline.version)
  const acceptable = breaking.length === 0 || bumped || Boolean(options.allowBreakingReason?.trim())
  return {
    gating,
    warnings,
    inStep: gating.length === 0,
    acceptable,
    reason: acceptable
      ? undefined
      : `${breaking.length} breaking change(s) to stable contracts, and the major version is still ${majorOf(current.version)}. Bump the major version in schemas/contract.json, or pass --allow-breaking "<reason>".`,
  }
}

/** Short names of stable schemas that `$ref` a draft one. A stable contract must not lean on something that can change freely. */
export function stableSchemasReferencingDraft(schemas: Record<string, JsonSchema>): Array<{ schema: string; references: string }> {
  const found: Array<{ schema: string; references: string }> = []
  const resolve = (from: string, ref: string): string | null => {
    const file = ref.split('#')[0]
    if (!file) return from
    const base = from.split('/').slice(0, -1)
    for (const part of file.replace(/\.schema\.json$/, '').split('/')) {
      if (part === '..') base.pop()
      else if (part !== '.') base.push(part)
    }
    return base.join('/')
  }
  const visit = (name: string, node: unknown) => {
    if (Array.isArray(node)) return node.forEach((n) => visit(name, n))
    if (!isObject(node)) return
    if (typeof node.$ref === 'string') {
      const target = resolve(name, node.$ref)
      if (target && target !== name && !isStable(schemas[target])) found.push({ schema: name, references: target })
    }
    Object.values(node).forEach((n) => visit(name, n))
  }
  for (const [name, schema] of Object.entries(schemas)) if (isStable(schema)) visit(name, schema)
  return found
}

export function formatChanges(changes: ContractChange[]): string {
  return changes.map((c) => `  [${c.severity}] ${c.schema} ${c.path}: ${c.kind} (${c.detail})`).join('\n')
}
