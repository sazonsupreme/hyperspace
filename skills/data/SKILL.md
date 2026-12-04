---
name: data
description: Configure the data side of a Hyperspace prototype - contracts, generated types, synthetic seed data, stored collections, roles and permissions, mock partner systems, and the data functions that feed screens and modules. Use when someone asks to add, change or model data, content types, fields, users, roles, seed data or an integration stand-in, or to get data onto a screen.
---

# Data in Hyperspace

Data moves through five layers. Change them in this order, and run the check after each step.

| Layer | Where | What it holds |
| --- | --- | --- |
| 1. Contract | `packages/schema/schemas/` | The shape of each object, as JSON Schema. The source of truth |
| 2. Types | `packages/schema/src/generated/` | TypeScript generated from the contracts. Never edited by hand |
| 3. Seed | `packages/seed/src/index.ts` | One deterministic synthetic dataset |
| 4. Repository | `packages/repository/` | What is stored (Payload collections on Postgres), who may do what, and the seed loader |
| 5. Data functions | `apps/web/src/data/` | The only code in the app that reads or writes the repository or calls a partner system |

Mock partner systems sit beside these, in `services/mocks/`. The starter has two: `catalog`, which can be edited and refuses a stale edit, and `audience`, which is read-only, the way an insights system usually is to the apps that show its data. The audience serves its 48 members whole, and answers queries about their activity events (about ten thousand rows) without ever serving the rows whole.

Above layer 5 is the screen. A page calls a data function and hands the plain result to modules, which draw it and fetch nothing themselves. Building the screen is the `/design` skill's job; recipe 7 covers the handover.

The word "module" means a UI cluster in `apps/web/src/modules/`. To avoid confusion, the files in `apps/web/src/data/` are called data functions here.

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
2. Keep it pure: no clock, no random values. The same data must come out on every machine. For a larger dataset with a natural spread, use the repeatable number source `numbers(seed)` in that file, as the example members do: the same seed always gives the same numbers.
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

Every data function lives in a file under `apps/web/src/data/` that starts with `import 'server-only'`, and exports plain functions that return plain data. Screens import those, never Payload and never `fetch` to a partner.

**From the repository** (a collection):

1. Get the session first (`getSession()` or the `screenAccess` gate).
2. Go through `asUser(payload, session.user)` from `data/as-user.ts`. It binds every call to the signed-in user with access control on.

**From a partner system** (a mock): copy `apps/web/src/data/catalog.ts` for a list, or `apps/web/src/data/audience.ts` for a list and one record by ID, with a `not-found` result.

1. Check the session first, and return a signed-out result when there is none.
2. Call the partner over HTTP at `HS_MOCKS_URL`, with no caching and a timeout, the way a real system would be called.
3. Check every record against its contract with `isValid('objects/<name>', record)` and leave out any that fail. Never show a record as it came.
4. Never throw to the screen. Return a result the page can branch on:

   ```ts
   export type CatalogResult = { ok: true; items: CatalogItem[] } | { ok: false; reason: 'signed-out' | 'unavailable' }
   ```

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
2. Add `services/mocks/src/<partner>.ts` with a small store class. Follow `catalog.ts` for records that are edited: it holds state, bumps a version on each change and refuses a stale edit. Follow `audience.ts` for records that are only read.
3. In `services/mocks/src/app.ts`, add the partner's name to `PARTNERS`, create its store, and register its routes under `/partners/<partner>`. Honour the modes in a `preHandler`, as the catalog does.
4. Add tests in `services/mocks/test/`.
5. Add its data function in `apps/web/src/data/` (recipe 4, from a partner system).

Every mock supports five modes, set through the control endpoint: `normal`, `slow`, `down`, `conflict` and `empty`. The control endpoint needs the `x-hs-control` header and is a test hook only. Nothing in the app's own flows may call it.

The modes are how a screen is shown in each of its states without changing any code. With the stack up:

```sh
# The catalog stops answering: the screen should show its error state.
curl -X PUT http://127.0.0.1:4010/control/modes/catalog -H 'x-hs-control: local-control-only' -H 'content-type: application/json' -d '{"mode":"down"}'
# Put every partner back to normal.
curl -X POST http://127.0.0.1:4010/control/reset -H 'x-hs-control: local-control-only'
```

`empty` shows the nothing-here-yet state and `slow` shows loading. The browser tests do the same through `request.put(...)`: see `tests/e2e/specs/items.spec.ts`.

## 7. Hand the data to a screen

The example to copy for a list is the Items page, `apps/web/src/app/(app)/app/(shell)/items/page.tsx`, which shows the catalog. For data about people, with a dashboard and a profile for each record, copy the three audience screens: `insights/page.tsx`, `members/(list)/page.tsx` and `members/[id]/page.tsx`.

1. The page calls one data function and branches on the result. Each branch has a module ready for it:

   | The data function returned | The page shows |
   | --- | --- |
   | `ok: false` | `TableError`, in plain words, with a retry link |
   | `ok: true` with no records | `TableEmpty` |
   | Records, but none match the search or filter | `NoResults`, with a link that clears them |
   | Records | `TableToolbar`, `DataTable` and `PaginationBar` |

2. Search, filter, sort and page live in the address (`?q=`, `?status=`, `?sort=`, `?dir=`, `?page=`), so a view can be linked to and reloaded. The helpers in `apps/web/src/list-query.ts` do the work: `first`, `matches`, `compareBy`, `paginate` and `hrefWith`.
3. The page, not the module, knows what the data means. For a status field, map each value in the contract's enum to a label and a tone for `StatusBadge`:

   ```ts
   const STATUS: Record<CatalogItem['status'], { label: string; tone: Tone }> = {
     active: { label: 'Active', tone: 'positive' },
     draft: { label: 'Draft', tone: 'neutral' },
     retired: { label: 'Retired', tone: 'info' },
   }
   ```

   Typed this way, adding a value to the contract fails the type-check until the screen says how to show it.
4. Stored names carry the word SYNTHETIC. Show them with `shown(name)` from `@/display`.
5. The Items page filters and sorts in memory, which suits a prototype's few dozen records. For a large collection in the repository, do it in the data function instead: pass the search, sort and page to Payload's `where`, `sort`, `limit` and `page`.
   For a large set of rows at a partner, never fetch the rows. Send a query and draw the answer, as the Activity and Data visualization screens do:
   - The query and the answer each have a contract: `objects/activity-query` (what to count, how to split it, which rows to keep, and an optional page of sample rows) and `objects/activity-result` (rows scanned, rows matched, the count per group, the sample).
   - The mock does the counting: `AudienceStore.query` in `services/mocks/src/audience.ts`, behind `POST /partners/audience/query`. It refuses a query that does not match the contract.
   - The data function, `apps/web/src/data/activity.ts`, sends the query and checks the answer against its contract.
   - The screen keeps the whole question in the address and builds the query object from it. `apps/web/src/activity.ts` holds the labels, reads and writes the model filters, and writes the query out as a statement for the person to read.
   Built this way, the screen is the same whether the partner holds ten thousand rows or ten billion.
6. Seed enough records to show the screen working. A list needs more than one page of them, and at least one record in each status. A dashboard needs enough for its charts to have a shape: the example audience has 48 members, spread across every segment, region and channel.
7. Counts, averages and shares for a dashboard are worked out in a pure helper with its own unit test, never in the page and never in a module. `apps/web/src/insights.ts` is the example: it turns members into rows a chart or a list can draw, and holds the labels for every enum value. Typed against the contract, a new enum value fails the type-check until it has a label.
8. A signal, score or other insight about a person is data like any other: it is in the contract, with its range, and it is synthetic. Never show a worked-out insight that the contract does not define.
9. A model used as a filter is a score in the contract and a level in the query: `models: [{ key, min }]`. Keep only records the model scores at or above the level. To add a model, add its key to the member contract's signals and to the query contract, seed its scores, and give it a label in `apps/web/src/insights.ts`.
10. Sets of data that describe the same people must tell one story. The seed builds the activity from the members and then sets each member's last-active time from their latest event; a seed test checks that nobody acts before they joined or after they went quiet.

For the modules themselves, and for building a new one, use the `/design` skill.

## Check your work

| After | Run |
| --- | --- |
| Any change to contracts, seed, mocks or permissions | `pnpm test:unit` |
| A collection or migration | `pnpm stack up`, then `pnpm stack seed` and `pnpm smoke` |
| A data function or a screen that uses one | `pnpm stack up`, then `pnpm e2e`, with a browser test for the working, empty and failed states |
| Everything, before saying it is done | `pnpm verify` (needs the stack up) |

## Rules

- **Synthetic data only.** No real customer, company, product or policy data, and no real credentials or endpoints, anywhere in the repo.
- **Contracts before code.** Change the schema first and let the generated types and tests show what else must change.
- **Never edit generated files** (`packages/schema/src/generated/`, `apps/web/src/payload-types.ts`). Regenerate them.
- **One door to the data.** Only `apps/web/src/data/` talks to Payload or to a partner system. Pages and the shell's own components call it; modules never do.
- **Check what comes in.** A record from a partner is validated against its contract before a screen sees it.
