# Hyperspace

**The default stack for turning an idea into working software, fast.** Modern open-source components, already wired together, to create, manage and display data and content.

> **Coding agents (Claude Code, Codex and others):** do not start with the commands on this page. Clone this repo, open the clone as your working folder, then read `AGENTS.md` and follow `skills/install/SKILL.md`. It checks the machine before it installs anything.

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
- About 2 GB of free disk. A running copy uses about 1.5 GB
- A way to download from GitHub, nodejs.org and the npm registry, or from your organisation's mirrors of them

**Nothing has to be installed by hand, and nothing needs admin rights.** Everything lives inside the repo folder:

- **Node.js 24** is the tested version. If your machine has it, or a newer one, it is used. If not, `sh skills/install/scripts/get-node.sh` fetches a copy into this folder and checks it against the published checksum.
- **pnpm** is pinned to 10.32.1, and the repo will not install with another major version. If your machine has pnpm 10, use it. If it has another version, or none, write `sh pnpmw` wherever this page says `pnpm`.
- **Postgres** arrives with the install and runs from this folder as you.
- **git** is optional.

The preflight works out which of these apply to your machine and prints the commands to use. Your own Node.js, pnpm and shell settings are never changed.

## Install and run

**With a coding agent (the easy way):** give it this repo's URL and say "install Hyperspace". It clones the repo and follows the install skill, which checks your machine first, tells you what only you can install, and then does the rest. Already cloned? Open the folder in Claude Code or Codex and type `/install`.

**By hand:**

```sh
git clone https://github.com/sazonsupreme/hyperspace.git hyperspace
# or, with no git:  mkdir hyperspace && curl -fsSL https://github.com/sazonsupreme/hyperspace/archive/refs/heads/main.tar.gz | tar -xz -C hyperspace --strip-components=1
cd hyperspace
sh skills/install/scripts/preflight.sh   # checks the machine and prints the commands to run next; changes nothing
pnpm install --frozen-lockfile   # a few minutes the first time
pnpm stack up       # starts Postgres, builds the app, starts everything
pnpm stack seed     # loads the synthetic demo users
pnpm smoke          # must end with "All 8 checks passed."
```

The preflight's last lines are the exact commands for your machine. If they start with `sh pnpmw`, use that for every command.

**Behind a company network?** If a download fails, run `sh skills/install/scripts/netcheck.sh`. It says whether the cause is a certificate, a blocked registry or a registry that is not serving files, and what to set. `skills/install/SKILL.md` has the details.

**Cannot reach the package registry at all?** Use the offline pack: a second repo, about 750 MB, holding every file the install would download (the packages, pnpm and Node.js) for Macs and x64 Linux. From the repo folder:

```sh
git clone --depth 1 https://github.com/sazonsupreme/hyperspace-helper.git offline
sh skills/install/scripts/preflight.sh   # finds the pack and prints the commands; the install then downloads nothing
```

Every file is still checked against the lockfile. The pack is built from this repo's lockfile by `scripts/offline-pack.mjs`, and has to be rebuilt when the dependencies change.

**Want a copy other people can open?** The repo carries a deploy file for Render, `render.yaml`: one web service and one Postgres, behind the same sign-in. In Render choose New > Blueprint, pick this repo, and type a password of your own when it asks. A hosted copy refuses to start on the published secret, the published password or the "Switch user" shortcut. `skills/install/SKILL.md`, "Host a copy for other people", has the steps and the settings for other hosts.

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
| `pnpm e2e` | Run the browser tests against the running app. Needs a browser for Playwright: `pnpm --filter @hyperspace/e2e exec playwright install chromium` |
| `sh pnpmw <anything>` | The same commands, run with the repo's own pnpm |

If you have `make`, the same commands work as `make up`, `make seed`, `make test`, `make down` and `make reset`.

## What is in the box

| Path | What it is |
| --- | --- |
| `apps/web` | The app: Next.js, with shadcn/ui screens and Payload CMS in one process. Sign-in, a sidebar shell, role-aware navigation, Home, a 404 and a permission-denied page. The back office is at `/admin` |
| `apps/web/src/modules` | Modules: our own clusters of components, such as a table toolbar, a stat row or a chart card. The sample pages are built from them, all under Insights in the sidebar: Overview (a dashboard with insights that switch on and off), Members (a list with selection and two views, and a profile for each member), Activity (what members have been doing, with a feed) and Data visualization (a query workbench over a large data set, with models as filters). A plain list example is at `/app/items`, and tested examples of components the samples do not use are at `/app/examples` |
| `packages/ui` | The full shadcn/ui component set (63 components) on Base UI and Tailwind CSS 4 |
| `packages/repository` | The Payload config, collections, the permission table and the seed loader |
| `packages/schema` | JSON Schema contracts, generated types and a compatibility check |
| `packages/seed` | One deterministic synthetic dataset |
| `packages/logger` | Structured logs with sensitive values redacted |
| `services/mocks` | Stand-ins for partner systems, with failure modes you can switch on. Two examples: a catalog that can be edited, and a read-only audience of 48 synthetic members with segments and signals, which also answers queries over about ten thousand activity events |
| `tests/e2e` | Browser tests with an accessibility check |
| `scripts/` | The stack runner, the health check and the licence check |
| `pnpmw` | Runs the pnpm version the repo is pinned to, whatever the machine has, on the repo's own Node.js when it has one |
| `scripts/serve.ts`, `render.yaml` | Runs the stack on a host, for a copy other people open in a browser, and the deploy file for Render |
| `scripts/offline-pack.mjs` | Builds the offline pack from the lockfile, for machines that cannot reach the package registry |
| `skills/` | Three skills for coding agents: install, data and design |
| `AGENTS.md`, `CLAUDE.md` | What a coding agent reads first when it opens the repo |

Ports, all on 127.0.0.1: the app on 3000, the mocks on 4010, Postgres on 5440. Change them in `.env` (copy `.env.example`).

## Skills for your coding agent

The repo ships three skills, so an agent can do the work with you. They live in `skills/` and are linked into `.claude/skills/` (Claude Code) and `.agents/skills/` (Codex), so both tools find them when you open the repo. `AGENTS.md` tells an agent to start with install, then pick the skill that fits the request.

| Skill | Ask it to |
| --- | --- |
| `/install` | Check this machine, say exactly what you must install by hand and what comes with the stack, then install and start everything. Also updates, repairs or removes a copy. **Use it first** |
| `/data` | Add or change contracts, seed data, stored collections, roles and permissions, and mock partner systems, and get data onto a screen |
| `/design` | Build screens from three levels: pages, our modules, and the shadcn/ui components. Add a screen or a module, change the theme, and keep it accessible. Includes a catalogue of 154 planned modules and 26 page templates |

In Claude Code, type the name with a slash. In Codex, pick the skill from the skills list or just describe the task. No agent? Each one is a plain guide you can read: `skills/<name>/SKILL.md`.

## Add your first screen

1. Add one entry to `apps/web/src/navigation/registry.ts`.
2. Add one route folder under `apps/web/src/app/(app)/app/(shell)/`, with a `page.tsx` that starts with `screenAccess('<your screen id>')`.
3. Set who can see it in `packages/repository/src/permissions.ts`.

The sidebar, the breadcrumb and the permission-denied page pick it up from there.

## Guardrails

- **Synthetic data only.** Every record says SYNTHETIC in its name. No real customer, company, product or policy data, and no real credentials or endpoints.
- **No company branding or design-system assets.** The starter's own theme, invented names.
- **Permissive licences only:** Apache-2.0, MIT, BSD, ISC, MPL-2.0, PostgreSQL, and the SIL Open Font License for the two bundled typefaces. `pnpm licences` checks. A few others are waiting for a ruling: see `docs/open-questions.md`.
- **Local by default.** Everything binds to 127.0.0.1. The app refuses to serve another origin while it is still on the local-only defaults.

## Status of this version

Checked on Linux (x64) from a fresh clone, without Docker, on Node.js 24 with pnpm 10.32.1:

- install, `pnpm stack up`, seed and the health check (`pnpm smoke`, 8 of 8)
- `pnpm verify`: generated code, types, licences and all 88 tests, including the ones that use Postgres
- the browser tests (`pnpm e2e`, 53 of 53), with the accessibility check in light and dark
- stop and start with the data kept, and a full `pnpm stack reset`
- the same on a machine whose only pnpm is version 11, through `sh pnpmw`
- install, start, seed, the health check and `pnpm verify` on Node.js 26.13
- everything on a machine with no Node.js and no pnpm, in a folder with spaces in its name, through `get-node.sh` and `sh pnpmw` (Node.js came from a local stand-in for nodejs.org)
- everything again with no network at all and an empty package cache, from the offline pack
- the hosted mode, behind a stand-in https front door with a separate database: build, start, the health check, and sign-in in a real browser

Reported from macOS (Apple silicon, Node.js 24.23.0, pnpm 10.32.1) by an install on 6 December 2026: install, start, seed, the health check (8 of 8) and `pnpm verify` (88 tests) passed. 52 of 53 browser tests passed. The one failure was the test's own wait for a menu to finish opening, fixed since and not yet run again on macOS.

Not yet checked: a real deploy on Render (the deploy file follows Render's documentation); `get-node.sh`, `pnpmw`, the new preflight and the offline pack on macOS (they are written for the tools every Mac has, and have only run on Linux); a fully passing browser run on macOS; Intel Macs, Linux on ARM and Windows under WSL2. Components that no screen uses yet compile in the production build but have not been through the browser tests. Container files are not included.

`.github/workflows/macos-install.yml` runs the whole install and every test on a fresh macOS machine. It is started by hand from the repo's Actions tab, and has not been run yet.
