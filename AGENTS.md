# Working in this repo

Instructions for coding agents (Claude Code, Codex and others). People: the README is for you.

Hyperspace is a starter stack for prototypes: a web app, a content repository with a back office, mock partner systems and synthetic data, all running locally with no Docker and no admin rights.

## Start with install

Before any other work, check whether the stack is installed and running on this machine:

- Does `sh skills/install/scripts/preflight.sh` say the dependencies are installed? (A `node_modules` folder alone does not prove it.)
- Does `pnpm stack status` show every service healthy?

If either answer is no, or the person asked to install, set up, start, run or repair Hyperspace, **read `skills/install/SKILL.md` and follow it first.** Do not run install commands from the README or from memory: the skill starts with a preflight that catches the usual problems (the wrong Node.js or pnpm version, a half-finished install, a blocked download, busy ports, too little disk) before they cost time.

If you were only given this repo's URL: clone it, open the clone as your working folder, then do the above.

**Which Node.js and pnpm.** Nothing has to be installed on the machine, and nothing needs admin rights. Every command in this repo is written with `pnpm`. The repo runs on Node.js 24 and is pinned to pnpm 10; it will not install with another major version of pnpm. The preflight (`sh skills/install/scripts/preflight.sh`) tells you whether this machine's own are right. If it tells you to use `sh pnpmw`, write `sh pnpmw` in place of `pnpm` in every command, in every skill, for as long as you work here: it uses the repo's own copies, kept inside this folder. Never install, upgrade or replace the machine's own pnpm or Node.js, and never edit a shell profile.

## Then use the skill that fits the request

| The request is about | Read and follow |
| --- | --- |
| Installing, starting, updating, repairing, hosting or removing the stack | `skills/install/SKILL.md` |
| Data: contracts, seed data, stored collections, roles and permissions, mock partner systems, getting data onto a screen | `skills/data/SKILL.md` |
| The interface: screens, modules, components, layout, theme, accessibility | `skills/design/SKILL.md` |

The skills are linked into `.claude/skills/` and `.agents/skills/`, so Claude Code and Codex load them by name (`/install`, `/data`, `/design`). If your tool does not load skills, open the file and follow it as a guide. A request that touches both data and the interface uses both: data first, then design.

## Rules that always apply

- **Synthetic data only.** No real customer, company, product or policy data, and no real credentials, keys or endpoints, anywhere in the repo, in `.env`, or in a commit.
- **White label.** No company names, logos, brand colours, fonts or design-system assets. The starter's own theme, invented names.
- **No `sudo`, nothing installed system-wide.** Everything runs as a normal user from this folder.
- **Never edit `pnpm-lock.yaml`, and never turn certificate checking off,** to get an install or a download through. Stop and report.
- **Permissive licences only.** After adding a dependency, run `pnpm licences`.
- **Never edit generated files** (`packages/schema/src/generated/`, `apps/web/src/payload-types.ts`) or the component files in `packages/ui/src/components/`. Regenerate or re-fetch them.
- **Do not copy paid or licensed blocks, templates or kits** from other sites into this repo. Build from the open-source components.
- **Never delete a person's files or folders unless they asked you to.**

## How the stack behaves

- `pnpm stack up` starts Postgres, the mocks and the app, and waits until all are healthy. `pnpm stack down` stops them and keeps the data.
- The app runs as a production build. After changing code, run `pnpm stack up` again to rebuild; there is no hot reload unless you start the dev server yourself.
- The app is at `http://localhost:3000/app` and the back office at `/admin`, unless `.env` sets other ports.
- Seeded users are `admin1@`, `editor1@`, `reviewer1@` and `viewer1@example.test`, with the shared throwaway password in `.env.example`.

## Before saying a change is done

1. `pnpm verify` with the stack up: generated code, types, licences and every test.
2. For anything a person sees, `pnpm e2e`: the browser tests, with the accessibility check.
3. Report what you ran and what it printed. If something failed or was not run, say so.
