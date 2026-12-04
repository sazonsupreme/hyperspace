---
name: data
description: Configure the data side of a Hyperspace prototype - contracts, generated types, synthetic seed data, stored collections, roles and permissions, and mock partner systems. Use when someone asks to add, change or model data, content types, fields, users, roles, seed data or an integration stand-in.
---

# Data in Hyperspace

Data moves through five layers. Change them in this order, and run the check after each step.

| Layer | Where | What it holds |
| --- | --- | --- |
| 1. Contract | `packages/schema/schemas/` | The shape of each object, as JSON Schema. The source of truth |
| 2. Types | `packages/schema/src/generated/` | TypeScript generated from the contracts. Never edited by hand |
| 3. Seed | `packages/seed/src/index.ts` | One deterministic synthetic dataset |
| 4. Repository | `packages/repository/` | What is stored (Payload collections on Postgres), who may do what, and the seed loader |
| 5. Data module | `apps/web/src/data/` | The only code in the app that reads or writes the repository |

Mock partner systems sit beside these, in `services/mocks/`.

## Before you start

Ask what the object is, which fields it has, who may read and change it, and whether people edit it in the app or it comes from another system. Edited in the app means a collection (recipe 3). From another system means a mock partner (recipe 6).

## 1. Add or change a contract

1. Add `packages/schema/schemas/objects/<name>.schema.json`. Copy `catalog-item.schema.json` as the pattern:
   - `$schema` is draft 2020-12, and `$id` follows `https://hyperspace.invalid/schemas/objects/<name>.schema.json`.
   - `title` becomes the TypeScript type name, so it must be unique.
   - `x-stability` is `draft` while the shape is still moving, `stable` once something depends on it.
   - End with `"unevaluatedProperties": false` so unknown fields are refused.
   - Reuse shared value types from `common/defs.schema.json` with `$ref`.
2. Run `pnpm generate`. The type appears in `@hyperspace/schema` under its `title`.
3. Validate data anywhere with `validate('objects/<name>', value)` or `assertValid(...)`.

Changing a **stable** contract in a way that could break a reader fails the compatibility test. If the change is meant, run `pnpm --filter @hyperspace/schema baseline:accept` (a breaking change also needs a major version bump in `schemas/contract.json`, or `--allow-breaking "<reason>"`).

## 2. Add seed data

1. In `packages/seed/src/index.ts`, add the records to `SeedDataset` and build them in `buildSeed()`.
2. Keep it pure: no clock, no random values. The same data must come out on every machine.
3. Every name carries `SYNTHETIC`. Every address uses `@example.test`. Nothing describes a real person, company or product.
4. The seed test pins the dataset's hash. After a deliberate change it fails and prints the new hash: copy it into `PINNED` in `packages/seed/test/seed.test.ts`, in the same commit.

## 3. Store it: add a collection

For content people create or edit in the app.

1. In `packages/repository/src/collections.ts`, add a `CollectionConfig` and put it in the `collections` array. Follow `users`: a `slug`, `fields`, and an `access` block.
2. Write the access rules from the permission table (`packages/repository/src/permissions.ts`), using `roleOf(req)`. Never leave `access` out: a collection with no rules is open to every signed-in user.
3. With the stack up, generate the types and the migration:

   ```sh
   cd apps/web
   pnpm generate:types
   pnpm payload migrate:create <short-name>
   ```

4. Open the new file in `packages/repository/migrations/` and make its first line read:

   ```ts
   import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'
   ```

   Payload writes those two as plain imports, and the migration will not load until they are marked `type`.
5. Run `pnpm stack up`. It applies new migrations and rebuilds the app.
6. To seed the collection, extend `loadSeed` in `packages/repository/src/seed.ts`. Follow the users block: find by a stable key, then create, update or leave alone, so running it twice changes nothing.

Migrations are forward only. Never edit one that has been applied; add a new one.

## 4. Read and write it from a screen

1. Add a file under `apps/web/src/data/` that starts with `import 'server-only'`.
2. Get the session first (`getSession()` or the `screenAccess` gate), then go through `asUser(payload, session.user)` from `data/as-user.ts`. It binds every call to the signed-in user with access control on.
3. Export plain functions that return plain data. Screens and components import those, never Payload.

Payload's Local API skips access control unless a call names the user and says `overrideAccess: false`. `asUser` does both. Calling `payload.find(...)` directly from a screen would bypass every role, and `apps/web/test/boundaries.test.ts` fails if a screen or component imports Payload.

## 5. Roles and permissions

The starter's roles are `admin`, `editor`, `reviewer` and `viewer`. To add or rename one, change every place it is listed:

| File | What to change |
| --- | --- |
| `packages/schema/schemas/common/defs.schema.json` | The `role` enum (then `pnpm generate` and `baseline:accept`) |
| `packages/schema/src/constants.ts` | `ROLES` |
| `packages/repository/src/permissions.ts` | `APP_ROLES`, `GROUP_ACCESS` (one column per role), `ROLE_LABELS` |
| `packages/seed/src/index.ts` | `ROLE_NAMES` (the seed makes two users per role) |
| `tests/e2e/specs/helpers.ts` | `ROLES` |

A role change alters a database enum, so it also needs a migration (recipe 3, steps 3 to 5).

`GROUP_ACCESS` says what each role gets in each navigation group: `act`, `read` or `hidden`. The sidebar, the routes and the tests all read that one table.

## 6. Stand in for another system: add a mock partner

For data that would come from a system you cannot or should not connect to.

1. Add a contract for its records (recipe 1) and seed records (recipe 2).
2. Add `services/mocks/src/<partner>.ts` with a small store class. Follow `catalog.ts`: it holds state, bumps a version on each change and refuses a stale edit.
3. In `services/mocks/src/app.ts`, add the partner's name to `PARTNERS`, create its store, and register its routes under `/partners/<partner>`. Honour the modes in a `preHandler`, as the catalog does.
4. Add tests in `services/mocks/test/`.

Every mock supports five modes, set through the control endpoint: `normal`, `slow`, `down`, `conflict` and `empty`. The control endpoint needs the `x-hs-control` header and is a test hook only. Nothing in the app's own flows may call it.

## Check your work

| After | Run |
| --- | --- |
| Any change to contracts, seed, mocks or permissions | `pnpm test:unit` |
| A collection or migration | `pnpm stack up`, then `pnpm stack seed` and `pnpm smoke` |
| Everything, before saying it is done | `pnpm verify` (needs the stack up) |

## Rules

- **Synthetic data only.** No real customer, company, product or policy data, and no real credentials or endpoints, anywhere in the repo.
- **Contracts before code.** Change the schema first and let the generated types and tests show what else must change.
- **Never edit generated files** (`packages/schema/src/generated/`, `apps/web/src/payload-types.ts`). Regenerate them.
- **One door to the repository.** Only `apps/web/src/data/` talks to Payload.
