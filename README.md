# Hyperspace

**The default stack for turning an idea into working software, fast.** Modern open-source components, already wired together, to create, manage and display data and content.

## Why it exists

Good ideas stall in two places. Either they stay a slide deck that only pretends to be software, or they wait months for a big platform to make room for them.

Hyperspace is the third option. It's a working product on day one, built from open-source parts you can swap, running on your own laptop in minutes. Think speedboat, not cruise ship.

- **Create.** Define your data as contracts, generate the types, and build screens from a ready component library.
- **Manage.** A content repository and back office with sign-in, roles and access rules already in place.
- **Display.** An app shell with role-aware navigation, so every new screen is one entry and one folder.

It also brings what a demo needs to be believed: a real database, stand-ins for the systems you'd integrate with, a synthetic dataset, and tests that prove it works.

**No Docker and no admin rights needed.** Postgres arrives with `pnpm install` and runs from this folder as you. Everything is synthetic data, and every component carries a permissive licence.

## What you need

- macOS or Linux
- **Node.js 24** and **pnpm 10**
- git (or download this repo as a zip from GitHub)

No admin rights? Download the Node 24 `.tar.gz` for your machine from nodejs.org, unpack it in your home folder, and add its `bin` folder to your `PATH`. Then run `corepack enable` to get pnpm.

## Install and run

```sh
git clone <this repo> hyperspace
cd hyperspace
pnpm install        # a few minutes the first time
pnpm stack up       # starts Postgres, builds the app, starts everything
pnpm stack seed     # loads the synthetic demo users
```

Open **http://localhost:3000/app** and sign in:

| Email | Role |
| --- | --- |
| `admin1@example.test` | Admin (also opens the back office at `/admin`) |
| `editor1@example.test` | Editor |
| `reviewer1@example.test` | Reviewer |
| `viewer1@example.test` | Viewer |

Every user shares one throwaway password: `synthetic-demo-only-0000`.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm stack up` | Start everything and wait until it is healthy |
| `pnpm stack seed` | Load the synthetic data (safe to run twice) |
| `pnpm stack status` | Show what is running |
| `pnpm stack logs` | Show the last lines of each service's log |
| `pnpm stack down` | Stop everything (data is kept) |
| `pnpm stack reset` | Wipe all data, start clean and seed again |
| `pnpm smoke` | Check every running service and the seeded data |
| `pnpm test:unit` | Run the tests that need no database |
| `pnpm verify` | Generated code, types, licences and every test (needs the stack up) |
| `pnpm e2e` | Run the browser tests against the running app |

If you have `make`, the same commands work as `make up`, `make seed`, `make test`, `make down` and `make reset`.

## What is in the box

| Path | What it is |
| --- | --- |
| `apps/web` | The app: Next.js, with shadcn/ui screens and Payload CMS in one process. Sign-in, a sidebar shell, role-aware navigation, Home, a 404 and a permission-denied page. The back office is at `/admin` |
| `packages/ui` | shadcn/ui components on Base UI and Tailwind CSS 4 |
| `packages/repository` | The Payload config, collections, the permission table and the seed loader |
| `packages/schema` | JSON Schema contracts, generated types and a compatibility check |
| `packages/seed` | One deterministic synthetic dataset |
| `packages/logger` | Structured logs with sensitive values redacted |
| `services/mocks` | Stand-ins for partner systems, with failure modes you can switch on |
| `tests/e2e` | Browser tests with an accessibility check |
| `scripts/` | The stack runner, the health check and the licence check |

Ports, all on 127.0.0.1: the app on 3000, the mocks on 4010, Postgres on 5440. Change them in `.env` (copy `.env.example`).

## Skills for your coding agent

The repo ships three skills, so an agent can do the work with you. They live in `skills/` and are linked into `.claude/skills/` (Claude Code) and `.agents/skills/` (Codex), so both tools find them when you open the repo.

| Skill | Ask it to |
| --- | --- |
| `/install` | Check this machine, say exactly what you must install by hand and what comes with the stack, then install and start everything |
| `/data` | Add or change contracts, seed data, stored collections, roles and permissions, and mock partner systems |
| `/design` | Add a screen, use or add shadcn/ui components, lay out pages and forms, change the theme, and keep it accessible |

In Claude Code, type the name with a slash. In Codex, pick the skill from the skills list or just describe the task. No agent? Each one is a plain guide you can read: `skills/<name>/SKILL.md`.

## Add your first screen

1. Add one entry to `apps/web/src/navigation/registry.ts`.
2. Add one route folder under `apps/web/src/app/(app)/app/(shell)/`, with a `page.tsx` that starts with `screenAccess('<your screen id>')`.
3. Set who can see it in `packages/repository/src/permissions.ts`.

The sidebar, the breadcrumb and the permission-denied page pick it up from there.

## Guardrails

- **Synthetic data only.** Every record says SYNTHETIC in its name. No real customer, company, product or policy data, and no real credentials or endpoints.
- **No company branding or design-system assets.** Stock theme, invented names.
- **Permissive licences only:** Apache-2.0, MIT, BSD, ISC, MPL-2.0, PostgreSQL. `pnpm licences` checks.
- **Local by default.** Everything binds to 127.0.0.1. The app refuses to serve another origin while it is still on the local-only defaults.

## Status of this version

Checked on Linux from a fresh clone, without Docker:

- install, `pnpm stack up`, seed and the health check (`pnpm smoke`, 8 of 8)
- `pnpm verify`: generated code, types, licences and all 59 tests, including the ones that use Postgres
- the browser tests (`pnpm e2e`, 14 of 14), with the accessibility check
- stop and start with the data kept, and a full `pnpm stack reset`

Not yet checked: a run on macOS. Container files are not included yet.
