# Open questions

Decisions that are still waiting for the project's owner. Anything the code assumes in the meantime points to a row here.

| # | Question or assumption | Where raised | What it blocks | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Are these licences acceptable? They are found in the dependency tree, are not on the permissive list, and none is copyleft: Python-2.0 and PSF-2.0 (argparse), BlueOak-1.0.0 (small utilities), WTFPL (truncate-utf8-bytes), CC-BY-4.0 (caniuse-lite, data only). | `scripts/licences.ts`, the `WAITING` list | Nothing today: `pnpm licences` reports them and passes. A "no" means replacing the dependency that brings each one in. | Project owner | OPEN |
| 2 | Is the SIL Open Font License (OFL-1.1) acceptable for the two bundled typefaces, Inter and JetBrains Mono? It is the standard open licence for fonts and is not copyleft for the app that ships them. | `scripts/licences.ts`, the `WAITING` list; `packages/ui/src/styles/globals.css` | Nothing today. A "no" means removing the two font packages and their two import lines in the app's root layout: the theme then falls back to the system fonts. | Project owner | RESOLVED 2026-12-04: approved. OFL-1.1 is on the allowed list for fonts. |
