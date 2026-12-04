---
name: design
description: Build and change the visual side of a Hyperspace prototype from its three levels - the full shadcn/ui component set, our modules made from those components, and pages made from modules. Add a screen or a module, lay out pages, forms, tables and empty states, change the theme, and keep it accessible. Use when someone asks for a screen, page, layout, module, component, styling, theme or any UI work.
---

# Design in Hyperspace

Every screen is built from one shared component package, on the shadcn/ui system, with the starter's own look on top. The goal is screens that look finished on day one without anyone making design decisions from scratch.

## Three levels: components, modules, pages

Build from the largest piece that fits, and only drop a level when nothing there does.

| Level | What it is | Where | How much to change |
| --- | --- | --- | --- |
| **Page** | A whole screen: modules arranged for one job | `apps/web/src/app/(app)/app/(shell)/<path>/page.tsx` | The arrangement is the template. Keep it, change what goes in |
| **Module** | A cluster of components that does one thing, such as a table toolbar | `apps/web/src/modules/` | Reuse as it is. Change one only when every screen should change |
| **Component** | One shadcn/ui part, such as a button | `packages/ui/src/components/` | Never edited by hand. Vary it through its props and the theme |

**The order to work in, every time:**

1. **Page.** Is there a page like the one asked for? Copy it and change what goes in.
2. **Modules.** Which modules in the list below cover parts of it? Use them as they are.
3. **Components.** For what is left, compose components from the installed set below. All of shadcn/ui is already in the repo, so nothing needs downloading.
4. **Promote.** If the cluster you just composed will be needed on a second screen, make it a module before you use it twice.

Asked to restyle one element, go to the lowest level that owns it: a colour is the theme, a button's shape is a component prop, the order of a toolbar is its module.

## Handling a design request

1. **Place it.** Say which level the request touches: the theme, a component prop, a module, or a page's arrangement. A change to a module or the theme shows on every screen that uses it, so say that before making it.
2. **Name the pieces.** Before building, list the page template, the modules and the components you will use, and which modules are new. Take names from the catalogue (below) so nothing is built twice.
3. **Build the smallest change** that answers the request, then rebuild.
4. **Show it.** Give the person screenshots at laptop width in light and dark, or the address to open. Say what you changed and what you left alone.
5. **Take feedback one change at a time**, at the level it belongs to. "Make this table denser" is the module; "make everything denser" is the theme.

## What you have

| Piece | Where | Notes |
| --- | --- | --- |
| Modules | `apps/web/src/modules/` | Our own clusters of components. The built ones are listed below; the full planned set is in `references/module-catalogue.md` |
| Components | `packages/ui/src/components/` | The full shadcn/ui set, 63 files, style `base-nova`, on Base UI primitives |
| Theme | `packages/ui/src/styles/globals.css` | Tailwind CSS 4, design tokens as CSS variables, light and dark |
| Icons | `lucide-react` | Import as `SomethingIcon`, always with `aria-hidden="true"` |
| App shell | `apps/web/src/app/(app)/app/(shell)/layout.tsx` | Sidebar, breadcrumb, header. Screens render inside it |
| Navigation | `apps/web/src/navigation/registry.ts` | One entry per screen |

## Components: the full set is installed

Every component shadcn/ui publishes is in `packages/ui/src/components/`. Pick by the job:

| Job | Components |
| --- | --- |
| Actions | button, button-group, toggle, toggle-group, dropdown-menu, context-menu, menubar |
| Form inputs | field, label, input, input-group, input-otp, textarea, checkbox, radio-group, switch, slider, select, native-select, combobox, calendar |
| Layout and grouping | card, item, separator, tabs, accordion, collapsible, resizable, scroll-area, aspect-ratio, carousel, sidebar |
| Finding your way | breadcrumb, navigation-menu, pagination, command |
| Overlays | dialog, alert-dialog, sheet, drawer, popover, hover-card, tooltip |
| Feedback and status | alert, toast, progress, spinner, skeleton, empty, badge, marker |
| Showing data | table, chart, avatar, kbd, code-block |
| Conversation screens | message, message-scroller, bubble, attachment, questionnaire, trace |
| App-wide | direction (right-to-left support) |

Three entries on shadcn's list are recipes, not files:

- **Data table:** use our `DataTable` module.
- **Date picker:** compose `Popover` with `Calendar`.
- **Typography:** Tailwind classes on plain elements, such as `text-lg font-semibold`.

Things to know before reaching for a few of them:

- `toast` is wired in: the `Toaster` is in the app's root layout. From client code, `import { toast } from '@hyperspace/ui/components/toast'` and call `toast.add({ type: 'success', title: '...' })`.
- `chart` draws with Recharts and `code-block` highlights with Shiki. Both are client components and add weight to the page, so use them where a screen needs them and nowhere else. For a chart, start from `BarChartCard` or `LineChartCard`.
- `code-block` goes with `@hyperspace/ui/hooks/use-highlighted-code` and `@hyperspace/ui/lib/highlighter`.
- Only the components the shell, the sign-in screen and the modules already use have been through the browser and accessibility tests. Treat any other as untested until a screen with a browser test uses it.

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
| Page header | `page-header` | `PageHeader`: a small label, the title, a one-line description, and a slot for the page's main actions |
| Record header | `record-header` | `RecordHeader`: a way back, the record's title and status, a line of identifying facts, and its actions |
| Callout | `callout` | `Callout`: a boxed note for something a person should know |
| Stat card and stat row | `stat-card`, `stat-row` | `StatCard`: one number with its label and a line of context. `StatRow`: two to four of them across the top of a page |
| Dashboard grid | `dashboard-grid` | `DashboardGrid`: cards two across. `DashboardWide`: a card that takes the full width |
| Dashboard filters | `dashboard-filters` | `DashboardFilters`: groups of linked choices that drive every card on a page, such as a segment and what to break the numbers down by |
| Insight toggles | `insight-toggles` | `InsightToggles`: a row of switches that turn parts of a page on and off. What is off is kept in the address |
| Bar chart card | `bar-chart-card` | `BarChartCard`: one measure compared across a few categories |
| Line chart card | `line-chart-card` | `LineChartCard`: one measure over time |
| Ranked list | `ranked-list` | `RankedList`: a few items in order, each with a bar, a value and a line of meaning |
| Activity feed | `activity-feed` | `ActivityFeed`: what happened, newest first. One line per event: who did what, where, and when |
| Suggested prompts | `suggested-prompts` | `SuggestedPrompts`: a few ready-made questions to start from. Each is a link to the view that answers it |
| Model filters | `model-filters` | `ModelFilters`: put models to work as filters. Each model's score is held to a level, any number can be on at once, and the set in use lives in the address |
| Query statement | `query-statement` | `QueryStatement`: the query a screen has formed, written out for reading, with a line of facts about how it ran |
| Description list | `description-list` | `DescriptionList`: the facts about one record, as label and value pairs |
| Table toolbar | `table-toolbar` | `TableToolbar`: a search box, a row of quick filters, a switch between views, and a count of what matched |
| Data table | `data-table` | `DataTable`: rows and columns from a list of column definitions. Give it `selection` for tick boxes |
| Sortable header | `sortable-header` | `SortableHeader`: a column heading that sorts. `DataTable` uses it for any column with a `sortHref` |
| Row selection | `row-selection` | `SelectionProvider` around a table and its bulk bar; `useSelection()` in any client code under it |
| Bulk action bar | `bulk-action-bar` | `BulkActionBar`: appears when rows are ticked and holds actions for all of them. `CopySelected`: a safe first action that copies one value per row and confirms with a toast |
| Row actions | `row-actions` | `RowActions`: the three-dot menu on a row. Each action is a link |
| Card grid | `card-grid` | `CardGrid`: the same records as cards. The screen says how to draw one |
| Status badge | `status-badge` | `StatusBadge`: one look per tone (`positive`, `neutral`, `info`, `negative`), so a status looks the same everywhere |
| Pagination bar | `pagination-bar` | `PaginationBar`: "Showing 1 to 10 of 48", previous and next, and a choice of rows per page |
| Table states | `table-states` | `TableEmpty` (nothing exists yet), `NoResults` (nothing matched), `TableError` (could not be fetched), `TableSkeleton` (loading) |

The helpers in `apps/web/src/list-query.ts` go with them: `first`, `matches`, `compareBy`, `paginate` and `hrefWith`. They keep a list's search, filter, sort and page in the address, so a view can be linked to and reloaded.

**Pages to copy.** Each reads the address, fetches through `@/data`, and hands the result to modules. All are under `apps/web/src/app/(app)/app/(shell)/`:

| For | Copy | What it shows |
| --- | --- | --- |
| A plain list | `items/page.tsx` | Search, filters, sorting, pages, rows per page. It has no place in the sidebar: open it at `/app/items` |
| A full list | `members/(list)/page.tsx` | The same, plus row selection, a bulk action, row actions, and a table or cards view |
| A dashboard | `insights/page.tsx` | Filters, insight switches, a stat row, two bar charts, a line chart and a ranked list |
| An activity view | `activity/page.tsx` | A period and a segment, switches for the kinds of event, a stat row, two charts, and a paged feed |
| A query workbench | `explore/page.tsx` | A large set of rows questioned from the screen: suggested questions, a builder, model filters, the query written out, the answer as a chart and a table, and sample rows |
| One record | `members/[id]/page.tsx` | A record header, switches for its parts, a stat row, a ranked list and a description list |
| A landing screen | `page.tsx` (Home) | A callout, a stat row and a card for each screen the role can reach |

A new screen is one of those files with its own columns, labels and data function. Where the data comes from, and what the page does when it is empty or fails, is the `/data` skill's recipe 7.

## Patterns the sample pages set

- **Whatever a person chose is in the address.** Search, filter, sort, page, rows per page, the view, the segment, and which insights are switched off. A view can then be linked to, reloaded and sent to someone else. Use `hrefWith` to build each link, and leave defaults out so the plain view has a plain address.
- **Switches that show and hide.** `InsightToggles` takes, for each switch, the address of the same page with that one flipped. The helpers `hiddenFrom` and `toggled` in `apps/web/src/insights.ts` keep the `hide=a,b` list tidy.
- **Selection is the exception.** Ticked rows are a passing thing, so they live in `SelectionProvider`, not the address. They are kept while a person searches, sorts and pages.
- **A chart is never the only way to the numbers.** `BarChartCard` and `LineChartCard` hide the drawing from screen readers and give the same rows as a table only they meet. A new chart module does the same: `aria-hidden` on the chart, `accessibilityLayer={false}` on the Recharts element, and an `sr-only` table.
- **Work the numbers out in a pure helper, not in the page.** `apps/web/src/insights.ts` turns records into rows for a chart or a list, and has its own unit test.
- **A question is a set of choices.** The query workbench forms its question from a few link groups (what to count, how to split it, the period, the segment) and the model filters. `DashboardFilters` is the builder; no free-text box pretends to understand a sentence. `SuggestedPrompts` are ready-made sets of the same choices.
- **Large data stays where it lives.** A screen over many rows sends a query and draws the answer. It shows how many rows were scanned and matched, and at most a page of sample rows. See the `/data` skill's recipe 7.
- **A screen can exist without a place in the sidebar.** Give its registry entry `inNav: false`. It keeps its address and its permissions. The sidebar shows a group only when it has a screen to show.
- **A page that can answer "not found" must not sit under a `loading.tsx`.** A loading file starts the answer early, so the status is already 200. Put the list and its loading file in a route group, as `members/(list)/` does, and leave the record page beside it.

## The module catalogue

`references/module-catalogue.md`, beside this file, is the planned set: 154 modules in 14 categories and 26 page templates, each with an ID, what it does, the components it is built from, the pages that use it, a priority and a status. Read it when:

- a request needs a module that is not built yet. Use the catalogue's ID and description, so the same thing is never built twice under two names;
- asked for a whole screen. Find its page template and build the modules it lists, P0 first;
- asked what could be built next, or what a kind of screen needs.

If the request is for something the catalogue does not have, add a row for it in the right category before building.

## Add a module

Make one when the same cluster of components is about to be written a second time, or when a screen needs a piece that other screens will need too.

1. One file in `apps/web/src/modules/`, named with its ID from the catalogue (`stat-card.tsx`), exporting a component with the same name in capitals (`StatCard`).
2. Props in, markup out. A module never fetches, never imports Payload or `@/data`, and holds no knowledge of one kind of record: the screen passes labels, values and addresses.
3. Navigation is by address: take an `href`, or a function that builds one, and render a link. That keeps the state in the address and the module free of browser code. Add `'use client'` only for something that truly needs it, such as an open menu.
4. Build it from components in `packages/ui`. The full set is installed, so pick from the table above. Never restyle a component inside a module by copying its file: pass props and classes.
5. Give its outer element `data-module="<file name>"`, so a test or a person can find it.
6. Use it in a real screen, and cover that screen with a browser test that calls `expectAccessible(page)` in each of the module's states.
7. Add it to the "Modules you can use today" table above, and set its status to `Done` in the catalogue, in the same commit.

Modules are our own arrangements of the open-source components. shadcn's own open-source blocks are a fair starting point for an arrangement. Never copy a paid or licensed block, template or kit from another site into this repo, in whole or reworked: build the module from the components instead.

## Add a screen

Three small changes. The sidebar, breadcrumb and permission-denied page follow from them.

1. **Register it** in `apps/web/src/navigation/registry.ts`: add an entry to `SCREENS` with an `id`, `label`, `group`, `path`, an icon, and `built: true`.
2. **Add its route folder** at `apps/web/src/app/(app)/app/(shell)/<path>/page.tsx`:

   ```tsx
   import type { Metadata } from 'next'
   import { PermissionDenied } from '@/components/permission-denied'
   import { screenAccess } from '@/data'
   import { PageHeader } from '@/modules/page-header'

   export const metadata: Metadata = { title: 'Reports' }

   export default async function ReportsPage() {
     const access = await screenAccess('reports')
     if (!access.allowed) return <PermissionDenied screen={access.screen.label} />

     return (
       <>
         <PageHeader title="Reports" description="One line on what this screen is for." />
         {/* modules, then components for what is left */}
       </>
     )
   }
   ```

   Every page under the shell starts with that gate. A test fails if one does not.
3. **Decide who sees it** in `packages/repository/src/permissions.ts`. The screen's `group` sets its level per role: `act`, `read` or `hidden`. `access.level` tells the page which one applies, so show edit controls only when it is `act`.

A registry entry with `built: false` and no route folder still works: it shows a "Not built yet" page, so the navigation can be reviewed before the screens exist.

## Keep the components current

The component files come from the shadcn CLI and are never written or edited by hand. That is what makes them safe to refresh.

To pull in components shadcn has published since this set was downloaded:

```sh
cd packages/ui
pnpm exec shadcn add --all --yes
cd ../..
pnpm install
```

It adds what is missing and skips files that already exist. It needs network access to the shadcn registry. Afterwards run `pnpm typecheck` and `pnpm licences`, add the new names to the table above, and commit the new files with `packages/ui/package.json` and `pnpm-lock.yaml`.

To take shadcn's newer version of one existing component, run `pnpm exec shadcn add <component> --overwrite`, read the diff, and run the browser tests before committing.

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
| Page title and actions | The `PageHeader` module, with an `eyebrow` for the small label above it | `(shell)/items/page.tsx` |
| A list of records | The list modules: `TableToolbar`, `DataTable`, `PaginationBar`, and the table states | `(shell)/items/page.tsx` |
| A status | The `StatusBadge` module, with a tone | `(shell)/items/page.tsx` |
| A block of content | `Card` with `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` | `(shell)/page.tsx` |
| Nothing to show yet | `Empty` with `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription` | `(shell)/[...screen]/page.tsx` |
| A form | `FieldGroup`, `Field`, `FieldLabel`, `Input`, with a server action and `useActionState` | `components/sign-in-form.tsx` |
| An error on a form | `Alert variant="destructive" role="alert"` | `components/sign-in-form.tsx` |
| A menu | `DropdownMenu` and its parts | `components/account-menu.tsx` |
| A side panel or dialog | `Sheet` for a panel, `Dialog` for a question, `AlertDialog` to confirm something that cannot be undone | compose as needed |
| Choosing from a long list | `Combobox`, or `Command` inside a `Popover` | compose as needed |
| Choosing a date | `Calendar` inside a `Popover` | compose as needed |
| A short message after an action | `toast.add(...)` from client code | `modules/bulk-action-bar.tsx` |
| A number over time, or compared across categories | The `LineChartCard` or `BarChartCard` module | `(shell)/insights/page.tsx` |
| Headline numbers | The `StatRow` module | `(shell)/insights/page.tsx` |
| Parts of a page that switch on and off | The `InsightToggles` module | `(shell)/insights/page.tsx` |
| The facts about one record | The `RecordHeader` and `DescriptionList` modules | `(shell)/members/[id]/page.tsx` |
| Acting on several rows at once | `DataTable` with `selection`, inside a `SelectionProvider`, with a `BulkActionBar` | `(shell)/members/(list)/page.tsx` |
| Something still loading | `Skeleton` for a known shape, `Spinner` for a short wait, `Progress` when the amount done is known | `modules/table-states.tsx` |

Layout rules the shell already follows:

- Screens are built for a laptop: 1280 px and wider. Check at 1440 px.
- Page content is a column with `gap-6`. Keep spacing on the Tailwind scale; do not invent pixel values.
- Use the theme's colour tokens (`bg-background`, `text-foreground`, `bg-muted`, `text-muted-foreground`, `bg-primary`, `border`) so light and dark both work. Avoid hard-coded colours.
- Stored names carry the word SYNTHETIC. Show them with `shown(name)` from `@/display`, which drops the marker on screen.

## Server and client components

- Pages and layouts are server components. They fetch through `@/data` and pass plain data down.
- Add `'use client'` only to a component that needs state, effects or browser events.
- Screens, modules and components never import Payload or the repository. A test enforces this.
- Modules also never import `@/data` or a server action: they get data as props. A test enforces this too. Only pages and the shell's own components call the data layer, which is why the sidebar, the account menu and the sign-in form live in `apps/web/src/components/` and not in `modules/`.

## The look

Ink and paper, one accent, heavy tight headings and monospace labels.

| Part | Light | Dark |
| --- | --- | --- |
| Page | Cool paper, `#f5f5f8` | Blue-black ink, `#0b0a14` |
| Cards | White | A step lighter than the page, `#14121e` |
| Text | Ink, `#0e0d18` | Near white, `#f2f2f7` |
| Accent (`primary`) | Deep cornflower, `#3050b4`, with white text | Cornflower, `#7b9cec`, with ink text |
| Charts | `--chart-1` is the accent; `--chart-2` to `--chart-5` are violet, teal, amber and slate | The same hues, lighter |

- **Type:** Inter for text and headings, JetBrains Mono for labels, IDs and addresses. Both are open source and ship with the app, so no font is fetched at run time. Headings are bold with tight letter spacing.
- **The eyebrow:** the small monospace label in spaced capitals above a title, a number or a group of controls. Use the `eyebrow` class, or the `eyebrow` prop on `PageHeader` and `RecordHeader`. It carries a short noun, never a sentence.
- **Numbers:** big, bold and `tabular-nums` in a stat; monospace when small, as in a table cell.
- **Corners:** moderate, from `--radius: 0.625rem`.
- **One accent.** The active choice in a group, a switch that is on, a bar in a chart and a link's focus ring are all the accent. Do not add a second accent colour to a screen: use weight, size and the muted text colour for emphasis.

The look is the starter's own. Do not add a company's logo, brand colours, fonts or design-system assets, and use invented names.

## Change the look

All of it lives in `packages/ui/src/styles/globals.css`.

- **Colours:** the CSS variables under `:root` (light) and `.dark` (dark). Change `--primary` and its `-foreground` pair together, in both blocks, and keep white or ink text on it at 4.5:1 or better, hovered included.
- **Red:** `--destructive` is tuned to keep 4.5:1 as text on its own tint, which a badge and a button use. Check that again if you change it.
- **Corner radius:** `--radius`.
- **Fonts:** `--font-sans` and `--font-mono` name the families. The files come from two packages imported at the top of `apps/web/src/app/(app)/layout.tsx`. To change a font, swap the package and the name. To use the system fonts, remove the two imports and the two names: the fallback stack is already there.
- **Dark mode:** already wired through the account menu's Theme setting.

The product name on screen comes from `apps/web/src/product.ts`.

## Accessibility is part of done

- The browser tests run an automated WCAG 2.1 AA check. Call `expectAccessible(page)` from `tests/e2e/specs/helpers.ts` in a test for every new screen, and again with any menu, dialog or drawer open.
- Check dark as well as light: `await page.emulateMedia({ colorScheme: 'dark' })`, then `expectAccessible(page)` again. The two themes have different contrast.
- The mistake that fails most often: muted text on a muted background. Do not put `text-muted-foreground` on `bg-muted`; use `text-foreground` there.
- Every input has a label. Every icon-only button has an `aria-label`. Decorative icons have `aria-hidden="true"`.

## Check your work

1. `pnpm typecheck` and `pnpm test:unit`. The unit tests cover the registry, the permission table, the list helpers and the import boundaries for screens, modules and components.
2. `pnpm stack up` rebuilds the app when the code changed. The stack runs the production build, so there is no hot reload: rebuild to see a change.
3. Open the screen in a browser at laptop width, in light and dark, signed in as a role that can act on it and one that can only read it.
4. Add or extend a browser test in `tests/e2e/specs/`, then run `pnpm e2e`.

For fast iteration on one screen, `pnpm --filter @hyperspace/web dev` runs the dev server with hot reload (stop the stack's web service first, or use another port). Always finish with the production build and the browser tests.
