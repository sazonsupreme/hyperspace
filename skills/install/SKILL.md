---
name: install
description: Install and start the Hyperspace stack on this machine, with no Docker and no admin rights. Use this first, before any other work in this repo, whenever the stack is not yet installed or not running here. Also use it when someone asks to install, set up, start, run, update, repair, host or remove Hyperspace, or asks what they need to install themselves.
---

# Install Hyperspace

Get the stack running on this machine and tell the person, in plain words, what happened. Do the steps yourself wherever you can run commands. Stop and ask only where a step says to.

Follow the steps in order. Do not work from memory of other projects, and do not skip the preflight: it decides which commands to use on this machine.

## What the machine needs

Nothing has to be installed by hand, and nothing needs admin rights. Everything the stack uses lives inside the repo folder.

| Needed | If the machine does not have it |
| --- | --- |
| **macOS or Linux** | On Windows, use WSL2 |
| **About 2 GB of free disk** | Ask the person to free some |
| **A way to download** from GitHub, nodejs.org and the npm registry, or from an organisation's approved mirrors of them | See "Behind a company network" |
| **Node.js 24** (the tested version; a newer one is expected to work) | The repo fetches its own copy into the folder: `sh skills/install/scripts/get-node.sh` |
| **pnpm 10** (the repo is pinned to one version and will not install with another major version) | The repo brings its own: write `sh pnpmw` wherever these instructions say `pnpm` |
| **A browser**, to use the app | Any current browser |

The preflight in step 1 works out which of these apply and prints the commands to use. Never install, upgrade or replace the machine's own Node.js or pnpm.

Not needed: git, Docker, Homebrew, a compiler, Apple's developer tools, a separately installed Postgres, `make`, Corepack.

Optional, only for the browser tests: a browser for Playwright (see "The browser tests" below).

## Getting the repo

With git: `git clone https://github.com/sazonsupreme/hyperspace.git hyperspace`.

Without git, which needs nothing installed:

```sh
mkdir hyperspace && curl -fsSL https://github.com/sazonsupreme/hyperspace/archive/refs/heads/main.tar.gz | tar -xz -C hyperspace --strip-components=1
```

On a Mac, do not run `git` just to see whether it is there. Without Apple's developer tools it opens a window asking to install them, which needs admin rights. Use the line above.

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

   - **Node.js missing, or older than 24.** With the person's go-ahead, fetch the repo's own copy. It downloads about 50 MB from nodejs.org, checks it against the published checksum, and unpacks it into `.tools/node` inside this folder. No admin rights, no other project's Node.js replaced, no shell profile edited:

     ```sh
     sh skills/install/scripts/get-node.sh
     ```

     Then run the preflight again. It will tell you to use `sh pnpmw`, which finds that Node.js by itself in every new terminal.

     If nodejs.org cannot be reached, ask whether the organisation has a mirror of it and run `HS_NODE_DIST_URL=<that address> sh skills/install/scripts/get-node.sh`. As a last resort, the person downloads the `.tar.gz` for this machine from https://nodejs.org/dist/latest-v24.x/ in a browser (`darwin-arm64` for an Apple silicon Mac, `darwin-x64` for an Intel Mac, `linux-x64` or `linux-arm64` for Linux), and you unpack it to the same place: `mkdir -p .tools/node && tar -xzf <the downloaded file> -C .tools/node --strip-components=1`.
   - **Node.js newer than 24** is a `note`, not `MISSING`. Carry on. If a later step fails, fetch the repo's own Node.js 24 as above and say so in the report.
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
- **No mirror, or no answer?** Use the offline pack, in the next section. It needs no registry at all.
- The same settings apply to `sh pnpmw`, which downloads pnpm with npm, and to `pnpm install`.
- Tell the person exactly what you set, so the next run can use it.

## No access to the package registry: the offline pack

Use this when `netcheck.sh` says package files cannot be downloaded and there is no approved mirror to point at, or the person does not want to wait for one. The offline pack is a second repo that holds every file an install would download: the package files, the pinned pnpm, and Node.js. With it in place, the install downloads nothing.

1. **Ask first.** The pack is about 750 MB, downloaded once from GitHub. It covers Macs (Apple silicon and Intel) and x64 Linux.
2. **Put it at `offline/` inside the repo folder.** From the repo root, with git:

   ```sh
   git clone --depth 1 https://github.com/sazonsupreme/hyperspace-helper.git offline
   ```

   Without git:

   ```sh
   mkdir offline && curl -fsSL https://github.com/sazonsupreme/hyperspace-helper/archive/refs/heads/main.tar.gz | tar -xz -C offline --strip-components=1
   ```

   If the pack is somewhere else on the machine, leave it there and `export HS_OFFLINE_DIR=<that folder>`.
3. **Run the preflight again.** It reports `ok offline pack` and prints the commands for this machine. Two of them change:
   - Node.js missing: `sh skills/install/scripts/get-node.sh` now takes it from the pack. Nothing is downloaded.
   - The install: `sh skills/install/scripts/offline-install.sh` in place of `pnpm install --frozen-lockfile`.

   Everything after the install is the same: `sh pnpmw stack up`, `sh pnpmw stack seed`, `sh pnpmw smoke`.

What to know:

- **Every file is still checked.** The install checks each package file against the lockfile, and `get-node.sh` checks Node.js against its published checksum, exactly as a download would be.
- **The pack and the repo must be the same version.** If the preflight says the pack was built for a different version, get the newest copy of both. If they still differ, the pack has not been rebuilt since the repo's dependencies changed: tell the person, who can rebuild it from the pack repo's own page (its README says how).
- **It does not cover the browser tests' browser** (see below), and **adding a new dependency later still needs the registry.** Running, changing and rebuilding the app do not.
- **Never copy the pack into this repo's history.** `offline/` is ignored by git on purpose.

## The browser tests

`pnpm e2e` drives a real browser through every screen. It needs one:

| Option | Command | Notes |
| --- | --- | --- |
| Playwright's own Chromium (the tested way) | `pnpm --filter @hyperspace/e2e exec playwright install chromium`, then `pnpm e2e` | A download of a few hundred MB into the home folder. Ask first. Every test run uses the same browser version, so results can be compared |
| An installed Chrome | `HS_E2E_CHANNEL=chrome pnpm e2e` | No download. The version is whatever the machine has, so treat a failure here as unconfirmed until the tested way agrees |

If the Chromium download is blocked by the network, say so and use the installed Chrome, or skip the browser tests and report that they were not run. The browser tests are not part of installing.

## Host a copy for other people

Use this when the person wants a copy others can open in a browser, behind sign-in. It is not an install on a laptop: the database is the host's, the address is public, and the laptop-only shortcuts are refused.

A hosted copy is one web service and one Postgres. The web service runs `scripts/serve.ts`, which applies the migrations, loads the seed users, runs the mocks inside itself on `127.0.0.1` (so nothing outside can reach them) and starts the app on the port the host gives it.

**On Render.** The repo carries the deploy file, `render.yaml`. You cannot do these steps for the person: they need their Render account.

1. The person opens the Render Dashboard, chooses **New > Blueprint**, and picks this repo.
2. Render asks for one value, `HS_SEED_USER_PASSWORD`: the password every seeded user signs in with. The person chooses it and types it there. Do not ask them to tell you what it is.
3. Render creates the database and the web service, builds, and starts. The first deploy takes several minutes. The address is `https://<name>.onrender.com`, where `<name>` is the web service's `name` in `render.yaml`.
4. Check it, with the person: the address shows the sign-in page; `admin1@example.test` with their password lands on Home; `/admin` opens the back office for that user; the account menu has no "Switch user".

Both pieces are paid sizes, the smallest Render offers. Say so before the person starts. Never create the web service by hand from Render's "New > Web Service": its default build command is not this repo's, and the database and settings would be missing.

**On another host.** Anything that runs a long-lived Node.js 24 process next to a Postgres 16 will do:

| What | Value |
| --- | --- |
| Build command | `sh pnpmw install --frozen-lockfile --prod=false && sh pnpmw --filter @hyperspace/web build` |
| Start command | `node --import tsx scripts/serve.ts` |
| Health check | `/app/sign-in` |
| `HS_DATABASE_URL` | The Postgres connection string |
| `HS_WEB_ORIGINS` | The public address, starting with `https://` |
| `PAYLOAD_SECRET` | A long random value, kept on the host |
| `HS_SEED_USER_PASSWORD` | The password the person chose, kept on the host |
| `HS_DEMO_SWITCH_USER` | `false` |
| `PORT` | The port to listen on, if the host does not set it |

Rules for a hosted copy:

- **The secret and the password live on the host, never in the repo,** in `render.yaml`, in a commit or in chat.
- **Do not work around a refusal to start.** With a public address the app refuses the published signing secret, the published seed password and "Switch user". The message names which. Fix the setting; never change the check.
- **Synthetic data only.** A hosted copy is on the public internet.
- **The password is set when a user is first created.** Changing `HS_SEED_USER_PASSWORD` later does not change users that already exist: an admin changes a password in the back office.
- **What the mocks hold is in memory.** A restart or a new deploy puts the mock partners' data back to the seed. What is in the database stays.

| What you see | Cause | What to do |
| --- | --- | --- |
| `package.json defines "packageManager": "yarn@pnpm@..."` in the build log | The web service was created by hand, with the host's default build command | Delete that service and create the copy from the Blueprint |
| "is still on local-only settings" in the log, and the service does not start | A setting is still the repo's published default | Set the one the message names, on the host |
| "The app does not know its public address" | The host did not say what the address is | Set `HS_WEB_ORIGINS` to the https address |
| The build is killed, or runs out of memory | The build needs more memory than the host's build step gives | Use a larger size for the build, or report it |
| Sign-in works, then every page sends you back to sign in | The address in the browser is not the one in `HS_WEB_ORIGINS`, for example a custom domain | Add that address to `HS_WEB_ORIGINS`, separated by a comma |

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
| `node: command not found` or `pnpm: command not found`, though the preflight passed | A new terminal does not know about the repo's own Node.js and pnpm | Use `sh pnpmw` in place of `pnpm`, for every command |
| "not in the pack" during `offline-install.sh` | The offline pack and the repo are different versions | Get the newest copy of both. See "No access to the package registry" |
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
| Linux, x64 | No Node.js and no pnpm on the machine, in a folder with spaces in its name | Everything, through `get-node.sh` and `sh pnpmw`. Node.js came from a local stand-in for nodejs.org, so the real download site was not exercised |
| Linux, x64 | The hosted mode (`scripts/serve.ts`), behind a stand-in https front door, with a separate database owned by an ordinary role | The host's build command with no database reachable, the start, the 8 health checks over https, and a real browser: sign-in through the form, the secure session cookie, a screen fed by the mocks, sign-out and the back office. It also refused each unsafe setting. **Not checked: a real deploy on Render**, which this was written for from Render's documentation |
| Linux, x64 | No Node.js, no pnpm, an empty package cache and **no network at all**, with the offline pack | Everything, browser tests included, through `get-node.sh` and `offline-install.sh`. The Mac package files in the pack are checked against the lockfile but have not been installed on a Mac |
| macOS, Apple silicon | Node.js 24.23.0, pnpm 10.32.1 | Reported by an install on 6 December 2026: install, start, seed, the 8 health checks and `pnpm verify` passed. 52 of 53 browser tests passed; the one failure was the test's own wait, fixed since and not yet run again on macOS |

Not checked: Intel Macs, Linux on ARM, Windows under WSL2. If the install is on one of those, say so in the report.

## Rules

- Never use `sudo`, and never install anything system-wide. Everything here works as a normal user.
- Never replace or upgrade the machine's own Node.js or pnpm. Use `sh skills/install/scripts/get-node.sh` for Node.js and `sh pnpmw` for pnpm: both stay inside this folder.
- Never edit the person's shell profile (`~/.zshrc`, `~/.bashrc`) or `~/.npmrc` unless they ask.
- Never edit `pnpm-lock.yaml`, `package.json` or `pnpm-workspace.yaml` to make an install pass.
- Never turn certificate checking off.
- Never delete the person's files or folders, `node_modules` included, unless they ask.
- Never put a real credential, endpoint or real data into `.env` or anywhere in the repo. The stack is for synthetic data only.
- Report what you ran and what each step printed. If a step failed, say so and show its output.
