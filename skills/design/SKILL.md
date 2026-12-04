---
name: design
description: Build and change the visual side of a Hyperspace prototype with shadcn/ui - add a screen, add or use components, lay out pages, forms, tables and empty states, change the theme, and keep it accessible. Use when someone asks for a screen, page, layout, component, styling, theme or any UI work.
---

# Design in Hyperspace

Every screen is built from one shared component package, on the stock shadcn/ui system. The goal is screens that look finished on day one without anyone making design decisions from scratch.

## Three levels: components, modules, pages

Build from the largest piece that fits, and only drop a level when nothing there does.

| Level | What it is | Where | How much to change |
| --- | --- | --- | --- |
| **Page** | A whole screen: modules arranged for one job | `apps/web/src/app/(app)/app/(shell)/<path>/page.tsx` | The arrangement is the template. Keep it, change what goes in |
| **Module** | A cluster of components that does one thing, such as a table toolbar | `apps/web/src/modules/` | Reuse as it is. Change one only when every screen should change |
| **Component** | One shadcn/ui part, such as a button | `packages/ui/src/components/` | Never edited by hand. Vary it through its props and the theme |

Asked for a screen, look for a page like it first, then for the modules it needs, and write new markup from components only for what is left. Asked to restyle one element, go to the lowest level that owns it: a colour is the theme, a button's shape is a component prop, the order of a toolbar is its module.

## What you have

| Piece | Where | Notes |
| --- | --- | --- |
| Modules | `apps/web/src/modules/` | Our own clusters of components. The list is below |
| Components | `packages/ui/src/components/` | shadcn/ui, style `base-nova`, on Base UI primitives |
| Theme | `packages/ui/src/styles/globals.css` | Tailwind CSS 4, design tokens as CSS variables, light and dark |
| Icons | `lucide-react` | Import as `SomethingIcon`, always with `aria-hidden="true"` |
| App shell | `apps/web/src/app/(app)/app/(shell)/layout.tsx` | Sidebar, breadcrumb, header. Screens render inside it |
| Navigation | `apps/web/src/navigation/registry.ts` | One entry per screen |

Installed components: alert, avatar, badge, breadcrumb, button, card, checkbox, collapsible, dialog, dropdown-menu, empty, field, input, label, select, separator, sheet, sidebar, skeleton, table, tabs, textarea, tooltip.

Import them from the shared package, never from the primitives underneath:

```tsx
import { Button } from '@hyperspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { cn } from '@hyperspace/ui/lib/utils'
```

## Modules you can use today

Import each from `@/modules/<file>`. Every one takes plain data as props and fetches nothing itself.

| Module | File | What it gives you |
| --- | --- | --- |
| Page header | `page-header` | `PageHeader`: title, one-line description, and a slot for the page's main actions |
| Table toolbar | `table-toolbar` | `TableToolbar`: a search box, a row of quick filters and a count of what matched |
| Data table | `data-table` | `DataTable`: rows and columns from a list of column definitions, each saying how to draw its cell |
| Sortable header | `sortable-header` | `SortableHeader`: a column heading that sorts. `DataTable` uses it for any column with a `sortHref` |
| Status badge | `status-badge` | `StatusBadge`: one look per tone (`positive`, `neutral`, `info`, `negative`), so a status looks the same everywhere |
| Pagination bar | `pagination-bar` | `PaginationBar`: "Showing 1 to 5 of 6", the page number, and previous and next |
| Table states | `table-states` | `TableEmpty` (nothing exists yet), `NoResults` (nothing matched), `TableError` (could not be fetched), `TableSkeleton` (loading) |

The helpers in `apps/web/src/list-query.ts` go with them: `first`, `matches`, `compareBy`, `paginate` and `hrefWith`. They keep a list's search, filter, sort and page in the address, so a view can be linked to and reloaded.

**The page to copy for any list:** `apps/web/src/app/(app)/app/(shell)/items/page.tsx`. It reads the address, fetches through `@/data`, and hands the result to the modules above. A new list screen is that file with its own columns, statuses and data function.

## Add a module

Make one when the same cluster of components is about to be written a second time, or when a screen needs a piece that other screens will need too.

1. One file in `apps/web/src/modules/`, named for what it does (`stat-card.tsx`), exporting a component with the same name in capitals (`StatCard`).
2. Props in, markup out. A module never fetches, never imports Payload or `@/data`, and holds no knowledge of one kind of record: the screen passes labels, values and addresses.
3. Navigation is by address: take an `href`, or a function that builds one, and render a link. That keeps the state in the address and the module free of browser code. Add `'use client'` only for something that truly needs it, such as an open menu.
4. Build it from components in `packages/ui`. If it needs one that is not there, add the component first.
5. Give its outer element `data-module="<file name>"`, so a test or a person can find it.
6. Use it in a real screen, and cover that screen with a browser test that calls `expectAccessible(page)` in each of the module's states.

## Add a screen

Three small changes. The sidebar, breadcrumb and permission-denied page follow from them.

1. **Register it** in `apps/web/src/navigation/registry.ts`: add an entry to `SCREENS` with an `id`, `label`, `group`, `path`, an icon, and `built: true`.
2. **Add its route folder** at `apps/web/src/app/(app)/app/(shell)/<path>/page.tsx`:

   ```tsx
   import type { Metadata } from 'next'
   import { PermissionDenied } from '@/components/permission-denied'
   import { screenAccess } from '@/data'

   export const metadata: Metadata = { title: 'Items' }

   export default async function ItemsPage() {
     const access = await screenAccess('items')
     if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

     return (
       <>
         <h1 className="text-lg font-semibold">Items</h1>
         {/* the screen */}
       </>
     )
   }
   ```

   Every page under the shell starts with that gate. A test fails if one does not.
3. **Decide who sees it** in `packages/repository/src/permissions.ts`. The screen's `group` sets its level per role: `act`, `read` or `hidden`. `access.level` tells the page which one applies, so show edit controls only when it is `act`.

A registry entry with `built: false` and no route folder still works: it shows a "Not built yet" page, so the navigation can be reviewed before the screens exist.

## Add a component

Use the shadcn CLI, from the UI package. Never write a component file by hand and never edit the primitives.

```sh
cd packages/ui
pnpm exec shadcn add <component>
```

It writes into `packages/ui/src/components/` and adds any dependency. It needs network access to the shadcn registry. Then run `pnpm install` at the repo root and commit the new file.

Before adding one, check the installed list above. Compose what is there first.

## How these components differ from most shadcn examples

They are built on **Base UI**, not Radix. Most examples online assume Radix, so translate as you copy:

| In Radix-style examples | Here |
| --- | --- |
| `<Button asChild><Link href="/x">Go</Link></Button>` | `<Button render={<Link href="/x" />}>Go</Button>` |
| `<DropdownMenuTrigger asChild><Button /></DropdownMenuTrigger>` | `<DropdownMenuTrigger render={<Button />}>...</DropdownMenuTrigger>` |
| `data-[state=open]:...` classes | Base UI data attributes such as `data-open` and `data-[panel-open]` |

When unsure, read the component's file in `packages/ui/src/components/` and an existing use of it, for example `apps/web/src/components/account-menu.tsx`.

## Patterns to reuse

| Need | Use | Example in the repo |
| --- | --- | --- |
| Page title and actions | The `PageHeader` module | `(shell)/items/page.tsx` |
| A list of records | The list modules: `TableToolbar`, `DataTable`, `PaginationBar`, and the table states | `(shell)/items/page.tsx` |
| A status | The `StatusBadge` module, with a tone | `(shell)/items/page.tsx` |
| A block of content | `Card` with `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` | `(shell)/page.tsx` |
| Nothing to show yet | `Empty` with `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription` | `(shell)/[...screen]/page.tsx` |
| A form | `FieldGroup`, `Field`, `FieldLabel`, `Input`, with a server action and `useActionState` | `components/sign-in-form.tsx` |
| An error on a form | `Alert variant="destructive" role="alert"` | `components/sign-in-form.tsx` |
| A menu | `DropdownMenu` and its parts | `components/account-menu.tsx` |
| A side panel or dialog | `Sheet` or `Dialog` | add as needed |

Layout rules the shell already follows:

- Screens are built for a laptop: 1280 px and wider. Check at 1440 px.
- Page content is a column with `gap-6`. Keep spacing on the Tailwind scale; do not invent pixel values.
- Use the theme's colour tokens (`bg-background`, `text-foreground`, `bg-muted`, `text-muted-foreground`, `bg-primary`, `border`) so light and dark both work. Avoid hard-coded colours.
- Stored names carry the word SYNTHETIC. Show them with `shown(name)` from `@/display`, which drops the marker on screen.

## Server and client components

- Pages and layouts are server components. They fetch through `@/data` and pass plain data down.
- Add `'use client'` only to a component that needs state, effects or browser events.
- Components never import Payload or the repository. They get data as props, or call a server action. A test enforces this.

## Change the look

All of it lives in `packages/ui/src/styles/globals.css`.

- **Colours:** the CSS variables under `:root` (light) and `.dark` (dark). Change `--primary` and its `-foreground` pair together, in both blocks.
- **Corner radius:** `--radius`.
- **Fonts:** `--font-sans` and `--font-mono`. The default is the system font stack, which needs no download and no font licence.
- **Dark mode:** already wired through the account menu's Theme setting.

The product name on screen comes from `apps/web/src/product.ts`.

Do not add a company's logo, brand colours, fonts or design-system assets. Use the stock theme and invented names.

## Accessibility is part of done

- The browser tests run an automated WCAG 2.1 AA check. Call `expectAccessible(page)` from `tests/e2e/specs/helpers.ts` in a test for every new screen, and again with any menu, dialog or drawer open.
- The mistake that fails most often: muted text on a muted background. Do not put `text-muted-foreground` on `bg-muted`; use `text-foreground` there.
- Every input has a label. Every icon-only button has an `aria-label`. Decorative icons have `aria-hidden="true"`.

## Check your work

1. `pnpm test:unit` covers the registry, the permission table and the import boundaries.
2. `pnpm stack up` rebuilds the app when the code changed. The stack runs the production build, so there is no hot reload: rebuild to see a change.
3. Open the screen in a browser at laptop width, in light and dark, signed in as a role that can act on it and one that can only read it.
4. Add or extend a browser test in `tests/e2e/specs/`, then run `pnpm e2e`.

For fast iteration on one screen, `pnpm --filter @hyperspace/web dev` runs the dev server with hot reload (stop the stack's web service first, or use another port). Always finish with the production build and the browser tests.
