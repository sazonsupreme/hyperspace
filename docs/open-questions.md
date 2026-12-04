# Open questions

Decisions that are still waiting for the project's owner. Anything the code assumes in the meantime points to a row here.

| # | Question or assumption | Where raised | What it blocks | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Are these licences acceptable? They are found in the dependency tree, are not on the permissive list, and none is copyleft: Python-2.0 and PSF-2.0 (argparse), BlueOak-1.0.0 (small utilities), WTFPL (truncate-utf8-bytes), CC-BY-4.0 (caniuse-lite, data only). | `scripts/licences.ts`, the `WAITING` list | Nothing today: `pnpm licences` reports them and passes. A "no" means replacing the dependency that brings each one in. | Project owner | OPEN |
