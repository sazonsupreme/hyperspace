---
name: install
description: Install and start the Hyperspace stack on this machine, with no Docker and no admin rights. Use this first, before any other work in this repo, whenever the stack is not yet installed or not running here. Also use it when someone asks to install, set up, start, run, update, repair or remove Hyperspace, or asks what they need to install themselves.
---

# Install Hyperspace

Get the stack running on this machine and tell the person, in plain words, what happened. Do the steps yourself wherever you can run commands. Stop and ask only where a step says to.

## What the person installs by hand

Only these. Everything else arrives with the stack.

| Needed | Why | Without admin rights |
| --- | --- | --- |
| **Node.js 24** | Runs everything | Download the `.tar.gz` for this machine from nodejs.org, unpack it in the home folder, add its `bin` folder to `PATH` |
| **pnpm 10** | Installs the stack | Comes with Node: run `corepack enable` |
| **git** | Fetches the repo | Or download the repo as a zip from GitHub and unpack it |
| **A browser** | To use the app | Any current browser |

Optional, only for the browser tests: Playwright's Chromium (`pnpm --filter @hyperspace/e2e exec playwright install chromium`, which installs into the home folder), or set `HS_E2E_CHANNEL=chrome` to use an installed Chrome.

Not needed: Docker, Homebrew, a compiler, a separately installed Postgres, `make`.

## Space and time it takes

A running copy uses about 1.5 GB of disk. Have 2 GB free before starting.

| What | Size | Made by |
| --- | --- | --- |
| The repo itself | about 3 MB | `git clone` |
| Dependencies | about 1.1 GB | `pnpm install` |
| The production build | about 270 MB | `pnpm stack up` |
| The local database | about 70 MB, growing with content | `pnpm stack up` and `pnpm stack seed` |

pnpm keeps one shared store of packages in the home folder and links each copy to it, so a second copy on the same machine costs far less than another 1.1 GB.

The first install takes a few minutes, mostly download. The first `pnpm stack up` takes about a minute more, to build the app.

## What comes free with `pnpm install`

| Piece | What it is |
| --- | --- |
| PostgreSQL 16 | Real Postgres binaries that run from the repo folder as the current user |
| Next.js and React | The web framework |
| Payload CMS | The content repository and the back office at `/admin` |
| shadcn/ui, Base UI, Tailwind CSS 4, lucide | The full component set (63 components, already in the repo), styling and icons |
| Inter and JetBrains Mono | The two open-source typefaces the theme uses, shipped with the app |
| Recharts and Shiki | Charts and code highlighting, used by the `chart` and `code-block` components |
| Fastify | The mock partner service |
| Ajv and JSON Schema tooling | Contracts and generated types |
| pino | Structured logs |
| TypeScript, tsx, Vitest, Playwright's test runner | Language, runner and tests |

Already in the repo, with nothing to download: the modules in `apps/web/src/modules/`, the sample pages built from them (Home, an insights dashboard, a members list and profile, an activity view, a query workbench, and a plain list at `/app/items`), and the three skills.

## Steps

1. **Check the machine.** From the repo root run:

   ```sh
   sh skills/install/scripts/preflight.sh
   ```

   It prints one line per requirement, `ok` or `MISSING`, with the fix. If everything is `ok`, go to step 3.

2. **Fix what is missing.** Ask before downloading anything.
   - **Node.js missing or older than 24.** With the person's go-ahead, install it into the home folder (no admin rights needed). Pick the file for this machine from https://nodejs.org/dist/latest-v24.x/ (`darwin-arm64` for an Apple silicon Mac, `darwin-x64` for an Intel Mac, `linux-x64` or `linux-arm64` for Linux), then:

     ```sh
     mkdir -p "$HOME/.local/node"
     tar -xzf <the downloaded file> -C "$HOME/.local/node" --strip-components=1
     export PATH="$HOME/.local/node/bin:$PATH"
     ```

     Add that `export` line to `~/.zshrc` (macOS) or `~/.bashrc` (Linux) so new terminals find it.
   - **pnpm missing.** Run `corepack enable`. If that is refused, run `npm install -g pnpm@10`.
   - **A port is busy.** Another program, often another local project, holds it. Copy `.env.example` to `.env` and give each busy one a free number: `HS_WEB_PORT` (the app, 3000), `HS_MOCKS_PORT` (the mocks, 4010) or `HS_PG_PORT` (Postgres, 5440). The preflight reads `.env`, so run it again to confirm the new numbers are free. Tell the person the app's new address. The health check and the browser tests read `.env` too, so they follow the new ports with no extra settings.
   - **Less than 2 GB of disk free.** Ask the person to free some space. Do not delete anything for them.
   - **Running as root.** Postgres refuses to. Switch to a normal user.

   Run the preflight again until it is clean.

3. **Install and start.**

   ```sh
   pnpm install
   pnpm stack up
   pnpm stack seed
   pnpm smoke
   ```

   - `pnpm install` takes a few minutes the first time.
   - `pnpm stack up` creates the local Postgres on first run, builds the app (about a minute) and waits until every service is healthy.
   - `pnpm smoke` must end with "All 8 checks passed."

4. **Hand over.** Tell the person:
   - The app is at http://localhost:3000/app (or the port set in `.env`).
   - Sign in as `editor1@example.test`, `admin1@example.test`, `reviewer1@example.test` or `viewer1@example.test`. The shared password is `synthetic-demo-only-0000`.
   - The admin can also open the back office at `/admin`.
   - The sidebar has working samples on synthetic data, all under Insights: Overview (a dashboard with insights that switch on and off), Members (a list with selection and a profile for each member), Activity (what members have been doing) and Data visualization (ask a question of a large data set and filter it with models). A plain list example is at `/app/items`.
   - To build from here, ask for `/design` (screens, modules, the look) or `/data` (contracts, seed data, roles, mock systems).
   - `pnpm stack down` stops it; `pnpm stack up` starts it again; the data is kept.

## Update a copy that is already installed

When the repo has changed since this copy was installed:

```sh
git pull
pnpm install
pnpm stack up
pnpm smoke
```

`pnpm install` fetches anything new, and `pnpm stack up` applies new migrations and rebuilds the app when the code changed. The data is kept. If the seed data changed, run `pnpm stack seed` as well.

## A second copy on the same machine

Each copy keeps its own database, build and settings in its own folder, so two can run side by side. Give the second one its own three ports in its `.env` before `pnpm stack up`, or the preflight will report them busy.

## Remove a copy

Stop it first, then delete the folder. Nothing was installed outside it.

```sh
pnpm stack down
```

Then ask the person to delete the folder, or do it only if they asked you to. Deleting the folder without stopping the stack leaves its Postgres running until the next restart. `pnpm store prune` afterwards clears packages no other project uses from pnpm's shared store.

## Where this has been checked

| Machine | What ran |
| --- | --- |
| Linux, x64 | Everything: install from a fresh clone, start, seed, the 8 health checks, the unit tests, the browser tests with the accessibility check, stop, start and reset |
| macOS, Apple silicon, Node 24.13 | Preflight, install from a fresh clone, start, seed and the 8 health checks |

Not yet run on macOS: `pnpm verify` and the browser tests. Not checked at all: Intel Macs, Linux on ARM, Windows under WSL2. If the install is on one of those, say so in the report.

## If something fails

| Symptom | What to do |
| --- | --- |
| `pnpm install` cannot reach the registry | The network may need a company package mirror. Ask the person which registry to use, then `pnpm config set registry <url>` |
| "No Postgres binaries for this machine" | `pnpm install` was run on another machine or was interrupted. Run it again here |
| A service "did not come up" | Run `pnpm stack logs` and read the last lines for that service |
| "Port ... is in use by something else" | Change the port in `.env`, or stop the other program |
| The install or the build stops with "no space left" | A copy needs about 1.5 GB. Free some space, then run the same command again |
| The app shows errors after pulling new code | `pnpm install`, then `pnpm stack up` (it rebuilds when the code changed) |
| Anything stuck | `pnpm stack reset` wipes the local data, starts clean and seeds again |

## Rules

- Never use `sudo`, and never install anything system-wide. Everything here works as a normal user.
- Never put a real credential, endpoint or real data into `.env` or anywhere in the repo. The stack is for synthetic data only.
- Report what you ran and what each step printed. If a step failed, say so and show its output.
