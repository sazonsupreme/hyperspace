---
name: install
description: Install and start the Hyperspace stack on this machine, with no Docker and no admin rights. Use when someone asks to install, set up, start, run or repair Hyperspace, or asks what they need to install themselves.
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

## What comes free with `pnpm install`

| Piece | What it is |
| --- | --- |
| PostgreSQL 16 | Real Postgres binaries that run from the repo folder as the current user |
| Next.js and React | The web framework |
| Payload CMS | The content repository and the back office at `/admin` |
| shadcn/ui, Base UI, Tailwind CSS 4, lucide | The component library, styling and icons |
| Fastify | The mock partner service |
| Ajv and JSON Schema tooling | Contracts and generated types |
| pino | Structured logs |
| TypeScript, tsx, Vitest, Playwright's test runner | Language, runner and tests |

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
   - **A port is busy.** Copy `.env.example` to `.env` and change `HS_WEB_PORT`, `HS_MOCKS_PORT` or `HS_PG_PORT`.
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
   - `pnpm stack down` stops it; `pnpm stack up` starts it again; the data is kept.

## If something fails

| Symptom | What to do |
| --- | --- |
| `pnpm install` cannot reach the registry | The network may need a company package mirror. Ask the person which registry to use, then `pnpm config set registry <url>` |
| "No Postgres binaries for this machine" | `pnpm install` was run on another machine or was interrupted. Run it again here |
| A service "did not come up" | Run `pnpm stack logs` and read the last lines for that service |
| "Port ... is in use by something else" | Change the port in `.env`, or stop the other program |
| The app shows errors after pulling new code | `pnpm install`, then `pnpm stack up` (it rebuilds when the code changed) |
| Anything stuck | `pnpm stack reset` wipes the local data, starts clean and seeds again |

## Rules

- Never use `sudo`, and never install anything system-wide. Everything here works as a normal user.
- Never put a real credential, endpoint or real data into `.env` or anywhere in the repo. The stack is for synthetic data only.
- Report what you ran and what each step printed. If a step failed, say so and show its output.
