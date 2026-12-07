---
name: install
description: Install and start the Hyperspace stack on this machine, with no Docker and no admin rights. Use this first, before any other work in this repo, whenever the stack is not yet installed or not running here. Also use it when someone asks to install, set up, start, run, update, repair or remove Hyperspace, or asks what they need to install themselves.
---

# Install Hyperspace

Get the stack running on this machine and tell the person, in plain words, what happened. Do the steps yourself wherever you can run commands. Stop and ask only where a step says to.

Follow the steps in order. Do not work from memory of other projects, and do not skip the preflight: it decides which commands to use on this machine.

## What the person installs by hand

Only these. Everything else arrives with the stack.

| Needed | Why | Without admin rights |
| --- | --- | --- |
| **Node.js 24** | Runs everything. 24 is the tested version | Download the `.tar.gz` for this machine from nodejs.org, unpack it in the home folder, add its `bin` folder to `PATH` (step 2) |
| **git** | Fetches the repo | Or download the repo as a zip from GitHub and unpack it |
| **A browser** | To use the app | Any current browser |

**pnpm is not on this list.** The repo is pinned to one pnpm version (the `packageManager` line in `package.json`) and will not install with another major version. If this machine has that version, use it. If it has another version, or none, the repo brings its own: write `sh pnpmw` wherever these instructions say `pnpm`. The preflight tells you which applies.

Not needed: Docker, Homebrew, a compiler, a separately installed Postgres, `make`, Corepack.

Optional, only for the browser tests: a browser for Playwright (see "The browser tests" below).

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

   It changes nothing. It prints one line per requirement:

   | Line starts with | Means | Do |
   | --- | --- | --- |
   | `ok` | Fine | Nothing |
   | `note` | Fine, with something to know | Read it. It may tell you to use `sh pnpmw` |
   | `MISSING` | Must be fixed first | Step 2 |

   **Its last lines are the exact commands to run next on this machine.** Use them as printed. They start with `pnpm` when this machine's pnpm is right, and with `sh pnpmw` when it is not. If they say `sh pnpmw`, use `sh pnpmw` for **every** command in this repo from now on, including the ones in the other skills.

   If nothing is `MISSING`, go to step 3.

2. **Fix what is `MISSING`.** Ask before downloading anything. Then run the preflight again until nothing is `MISSING`.

   - **Node.js missing, or older than 24.** With the person's go-ahead, install Node.js 24 into the home folder (no admin rights needed, and no other project's Node is replaced). Pick the file for this machine from https://nodejs.org/dist/latest-v24.x/ (`darwin-arm64` for an Apple silicon Mac, `darwin-x64` for an Intel Mac, `linux-x64` or `linux-arm64` for Linux), then:

     ```sh
     mkdir -p "$HOME/.local/node"
     tar -xzf <the downloaded file> -C "$HOME/.local/node" --strip-components=1
     export PATH="$HOME/.local/node/bin:$PATH"
     ```

     That `export` lasts for one terminal. If you run each command in a fresh shell, put it at the start of every command. To make it permanent, add the line to `~/.zshrc` (macOS) or `~/.bashrc` (Linux), with the person's agreement.
   - **Node.js newer than 24** is a `note`, not `MISSING`. Carry on. If a later step fails, switch to Node.js 24 as above and say so in the report.
   - **pnpm missing or another version** is a `note`, not `MISSING`. Do not install or change pnpm. Use `sh pnpmw`, as the preflight says.
   - **A port is busy.** Another program, often another local project, holds it. Copy `.env.example` to `.env` and give each busy one a free number: `HS_WEB_PORT` (the app, 3000), `HS_MOCKS_PORT` (the mocks, 4010) or `HS_PG_PORT` (Postgres, 5440). The preflight, the health check and the browser tests all read `.env`, so they follow the new ports. Tell the person the app's new address.
   - **Not enough disk.** Ask the person to free some space. Do not delete anything for them.
   - **Running as root.** Postgres refuses to. Switch to a normal user.
   - **`network`: packages cannot be downloaded.** The line says what was tried, the error, and what to do. See "Behind a company network" below. This is a problem with the network, not with the repo: do not change the repo to get round it.

3. **Install and start.** Run the commands the preflight printed. On a machine with the right pnpm they are:

   ```sh
   pnpm install --frozen-lockfile
   pnpm stack up
   pnpm stack seed
   pnpm smoke
   ```

   - `--frozen-lockfile` installs exactly the versions the repo was tested with. If it refuses, do not remove the flag and do not edit `pnpm-lock.yaml`: stop and report the message.
   - `pnpm install` takes a few minutes the first time.
   - `pnpm stack up` creates the local Postgres on first run, builds the app (about a minute) and waits until every service is healthy.
   - `pnpm smoke` must end with "All 8 checks passed."

   **The install has succeeded when all four are true:** the dependencies installed, `pnpm stack up` reported every service healthy, the seed ran, and `pnpm smoke` passed all 8 checks. Report `pnpm verify` and the browser tests separately if you ran them; they are not part of installing.

4. **Hand over.** Tell the person:
   - The app is at http://localhost:3000/app (or the port set in `.env`).
   - Sign in as `editor1@example.test`, `admin1@example.test`, `reviewer1@example.test` or `viewer1@example.test`. The shared password is `synthetic-demo-only-0000`.
   - The admin can also open the back office at `/admin`.
   - The sidebar has working samples on synthetic data, all under Insights: Overview (a dashboard with insights that switch on and off), Members (a list with selection and a profile for each member), Activity (what members have been doing) and Data visualization (ask a question of a large data set and filter it with models). A plain list example is at `/app/items`.
   - To build from here, ask for `/design` (screens, modules, the look) or `/data` (contracts, seed data, roles, mock systems).
   - `pnpm stack down` stops it; `pnpm stack up` starts it again; the data is kept. (`sh pnpmw` in place of `pnpm`, if that is what this machine uses.)
   - Which Node.js and pnpm versions were used, and anything you had to set to get downloads working.

## Behind a company network

A company network can block or alter downloads in ways that look like a broken repo. They are not. Find out which it is before changing anything:

```sh
sh skills/install/scripts/netcheck.sh
```

It reads a package's details from the registry, then downloads one small package file, and gives up after about 20 seconds per step. The second step matters: on some networks the details can be read while every file download fails.

| It reports | What it means | What to do |
| --- | --- | --- |
| A certificate error (`SELF_SIGNED_CERT_IN_CHAIN`, `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`) | The network puts its own certificate in the way, and Node.js does not trust it | `export NODE_USE_SYSTEM_CA=1` to use the certificates the machine already trusts. If that is not enough, ask for the organisation's certificate file and `export NODE_EXTRA_CA_CERTS=/path/to/that.pem` |
| `E503`, `E429`, or another answer in the 500s, on a file download | The registry, or a proxy on the way to it, is not serving files | Run it again in a minute. If it keeps failing, ask which approved package mirror to use, then `export npm_config_registry=<that address>` |
| `E401` or `E403` | The network only allows an approved mirror | Ask which, then `export npm_config_registry=<that address>` |
| `ENOTFOUND` | The registry's name cannot be found | Check the machine is online. An agent in a sandbox needs permission to use the network |
| A timeout | Nothing answered | Check the connection, a VPN, or `HTTPS_PROXY` |

Rules for this:

- **Never turn certificate checking off.** No `strict-ssl=false`, no `NODE_TLS_REJECT_UNAUTHORIZED=0`.
- **Set these for the commands you run, not for the machine.** An `export` in the shell, or the setting in front of the command. Do not write them into the repo, and do not write them into the person's shell profile or `~/.npmrc` unless they ask.
- **Ask which mirror to use.** Do not pick a public mirror yourself and leave it in place: an organisation usually has an approved one.
- The same settings apply to `sh pnpmw`, which downloads pnpm with npm, and to `pnpm install`.
- Tell the person exactly what you set, so the next run can use it.

## The browser tests

`pnpm e2e` drives a real browser through every screen. It needs one:

| Option | Command | Notes |
| --- | --- | --- |
| Playwright's own Chromium (the tested way) | `pnpm --filter @hyperspace/e2e exec playwright install chromium`, then `pnpm e2e` | A download of a few hundred MB into the home folder. Ask first. Every test run uses the same browser version, so results can be compared |
| An installed Chrome | `HS_E2E_CHANNEL=chrome pnpm e2e` | No download. The version is whatever the machine has, so treat a failure here as unconfirmed until the tested way agrees |

If the Chromium download is blocked by the network, say so and use the installed Chrome, or skip the browser tests and report that they were not run. The browser tests are not part of installing.

## Update a copy that is already installed

When the repo has changed since this copy was installed:

```sh
git pull
pnpm install --frozen-lockfile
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

## If something fails

Find the message, do what its row says, and nothing more. Do not reinstall, reset or delete anything as a first move.

| What you see | What it means | What to do |
| --- | --- | --- |
| `ERR_PNPM_UNSUPPORTED_ENGINE`, "Your pnpm version is incompatible" | The command ran with a pnpm other than version 10 | Use `sh pnpmw` in place of `pnpm`, for every command |
| `ERR_PNPM_IGNORED_BUILDS`, or "Ignored build scripts" naming `@embedded-postgres` | The same: another pnpm version ran the install, and it left Postgres half set up | `sh pnpmw install --frozen-lockfile` |
| The install says a package is too new, or fails a "release age" or "supply-chain" check | Another pnpm version is applying its own rules to the lockfile | Use `sh pnpmw`. Do not relax the rule and do not edit the lockfile |
| The install stops with a certificate error, `E503`, `E403`, `ENOTFOUND` or a timeout | A download failed | `sh skills/install/scripts/netcheck.sh`, then "Behind a company network" above |
| The preflight says "the installation is incomplete" | An earlier install stopped part way | Run the install command again. It picks up where it stopped. Do not delete `node_modules` first |
| "No Postgres binaries for this machine" | The install was interrupted, or the folder was copied from another kind of machine | Run the install command again here |
| A service "did not come up" | It failed to start | `pnpm stack logs`, and read the last lines for that service |
| "Port ... is in use by something else" | Another program holds the port | Change the port in `.env`, or stop the other program |
| "no space left" | The disk is full | A copy needs about 1.5 GB. Ask the person to free space, then run the same command again |
| The app shows errors after pulling new code | The build is older than the code | `pnpm install --frozen-lockfile`, then `pnpm stack up` |
| The data itself is wrong or half-written, and nothing above applies | The local database is in a bad state | **Ask first:** `pnpm stack reset` wipes the local data, starts clean and seeds again. It fixes nothing about downloads, versions or the build |

If the message is not in this table, stop and report it. Give the person the list below.

## What to tell the person when you are stuck

Report these, so someone else can help without asking again. Never include a password, a token, or a full dump of environment variables.

- The operating system and processor: the `system` line of the preflight.
- `node --version`, and the pnpm version in use (`pnpm --version`, or `sh pnpmw --version`).
- The whole output of the preflight.
- The commit being installed: `git rev-parse --short HEAD`.
- The command that failed, and the first error line it printed.
- Which stage it failed in: downloading, installing, migrating, building, starting, seeding or testing.
- Whether the network needs an approved package mirror or a certificate file, if known.
- If a service failed to start: the output of `pnpm stack status`, and the last lines of `pnpm stack logs` for that service.

## Where this has been checked

| Machine | Versions | What ran |
| --- | --- | --- |
| Linux, x64 | Node.js 24, pnpm 10.32.1 | Everything: install from a fresh clone, start, seed, the 8 health checks, `pnpm verify`, the browser tests with the accessibility check, stop, start and reset |
| Linux, x64 | Node.js 24, with only pnpm 11 on the machine | The same, through `sh pnpmw` |
| Linux, x64 | Node.js 26.13 | Install, start, seed, the 8 health checks and `pnpm verify` |
| macOS, Apple silicon | Node.js 24.23.0, pnpm 10.32.1 | Reported by an install on 6 December 2026: install, start, seed, the 8 health checks and `pnpm verify` passed. 52 of 53 browser tests passed; the one failure was the test's own wait, fixed since and not yet run again on macOS |

Not checked: Intel Macs, Linux on ARM, Windows under WSL2. If the install is on one of those, say so in the report.

## Rules

- Never use `sudo`, and never install anything system-wide. Everything here works as a normal user.
- Never replace or upgrade the machine's own Node.js or pnpm. Add Node.js 24 beside it in the home folder, and use `sh pnpmw` for pnpm.
- Never edit `pnpm-lock.yaml`, `package.json` or `pnpm-workspace.yaml` to make an install pass.
- Never turn certificate checking off.
- Never delete the person's files or folders, `node_modules` included, unless they ask.
- Never put a real credential, endpoint or real data into `.env` or anywhere in the repo. The stack is for synthetic data only.
- Report what you ran and what each step printed. If a step failed, say so and show its output.
