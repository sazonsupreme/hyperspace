---
name: design
description: Build and change the visual side of a Hyperspace prototype from its three levels - the full shadcn/ui component set, our modules made from those components, and pages made from modules. Add a screen or a module, lay out pages, forms, tables and empty states, change the theme, and keep it accessible. Use when someone asks for a screen, page, layout, module, component, styling, theme or any UI work.
---

# Design in Hyperspace

This skill is written to be followed step by step. Do not skim it and work from memory of other projects: this repo differs from most examples in ways that are listed below. When a step names a file, open that file before you write code.

## 1. Rules that are never broken

Read these first. Each one has caused a real failure when ignored.

1. **Never guess a prop.** Before you use a module, read its entry in `references/module-props.md`. Before you use a component, open its file in `packages/ui/src/components/`. Use only the props you find there.
2. **Never edit a file in `packages/ui/src/components/`.** Those files come from a download and are replaced on refresh. To change how a component looks in one place, pass it `className` or a prop.
3. **Never fetch data in a module or a component.** Only a page (`page.tsx`) calls the data functions in `apps/web/src/data/`. A module is given its data as props. A test fails otherwise.
4. **Every page under the shell starts with the access gate** (section 5, step 3). A test fails otherwise.
5. **Never write a colour as a hex code, `rgb()`, or a Tailwind palette colour** such as `bg-blue-600` or `text-gray-500`. Use only the theme's colour classes (section 9).
6. **Never build a class name from pieces.** Write `className="text-sm font-medium"`, never `` className={`text-${size}`} ``. Tailwind only sees whole class names written out in the source.
7. **Never add a dependency** (`pnpm add ...`) without asking the person first.
8. **Never delete, skip or weaken a test to make it pass.** Fix the code. If you cannot, stop and report (section 13).
9. **Never use a company's name, logo, brand colours or fonts.** Every name on screen is invented. All data is synthetic.
10. **Never say a change is done until section 12 has passed**, and say exactly what you ran.

## 2. Words used in this skill

| Word | Meaning |
| --- | --- |
| The address | The page's URL including its query string, such as `/app/members?segment=new&page=2` |
| Page | A file named `page.tsx`. One screen |
| Screen | The same thing as a page, seen by a person |
| Module | Our own building block in `apps/web/src/modules/`, made of components. Such as a table toolbar |
| Component | One shadcn/ui part in `packages/ui/src/components/`. Such as a button |
| The shell | The frame around every screen: sidebar, breadcrumb, header. `apps/web/src/app/(app)/app/(shell)/layout.tsx` |
| The gate | The first two lines of every page, which check that the signed-in role may see it |
| The registry | `apps/web/src/navigation/registry.ts`: the list of every screen |
| Eyebrow | The small label in spaced capital letters above a title, a number or a group of controls |
| Tone | What a status means: `positive`, `neutral`, `info` or `negative`. The look follows from it |
| Server component | Code that runs on the server only. The default. Pages are server components |
| Client component | A file whose first line is `'use client'`. It runs in the browser, and is needed for clicks that change something on screen without a new address |

## 3. Find your task

| The person asked for | Do this |
| --- | --- |
| A new screen | Section 5 |
| A change to an existing screen | Section 6 |
| A new reusable piece, or the same cluster of components is about to be written a second time | Section 7 |
| A dialog, a side panel, tabs or any other component that no screen here uses yet | Section 8, "Use a component for the first time" |
| One word of direction, such as "bolder", "quieter", "denser" or "polish it" | Section 6, "When the person steers with one word" |
| A review of a screen, or "is this good?" | Section 12, "Review a screen" |
| A change to colours, fonts or corner radius everywhere | Section 10 |
| "What could we build?" or "what does a dashboard need?" | Read `references/module-catalogue.md` and answer from it |
| Something that needs data that does not exist yet | Stop. Use the `/data` skill first, then come back |
| Something not on this list, or you cannot tell which screen is meant | Ask the person (section 13) |

## 4. How the pieces fit: three levels

| Level | Where | What you may do |
| --- | --- | --- |
| **Page** | `apps/web/src/app/(app)/app/(shell)/<path>/page.tsx` | Copy an existing one and change what goes in |
| **Module** | `apps/web/src/modules/<id>.tsx` | Use as it is. Change one only when every screen that uses it should change |
| **Component** | `packages/ui/src/components/<name>.tsx` | Use as it is. Never edit |

Always work in this order. Do not skip a step.

1. **Page.** Find the sample page closest to what was asked (the table in section 5). Copy it.
2. **Modules.** For each part of the screen, find a module in section 8 that does it. Use it.
3. **Components.** Only for a part no module covers, compose components (section 8).
4. **Promote.** If you wrote the same cluster of components twice, make it a module (section 7).

To restyle one thing, change the lowest level that owns it. A colour belongs to the theme. A button's size belongs to a component prop. The order of a toolbar belongs to its module.

## 5. Add a screen

### What this project runs on

Next.js 16 (App Router), React 19, TypeScript in strict mode, Tailwind CSS 4, shadcn/ui built on **Base UI** (not Radix). Four things differ from most examples you have seen:

- `params` and `searchParams` are promises. Write `await searchParams`.
- Reading from a list by index can give `undefined`. Write `rows[0]?.name`, or check first.
- A type import must say so: `import type { Metadata } from 'next'`, or `import { cn, type Foo } from '...'`.
- There is no `tailwind.config` file. The theme is CSS variables in `packages/ui/src/styles/globals.css`.

### The sample pages

All are under `apps/web/src/app/(app)/app/(shell)/`. Pick the closest and copy the whole file.

| You need | Copy this file | Address to see it |
| --- | --- | --- |
| A plain list | `items/page.tsx` | `/app/items` (not in the sidebar) |
| A list with row selection, a bulk action, a row menu, and a table or cards view | `members/(list)/page.tsx` | `/app/members` |
| A dashboard with switches | `insights/page.tsx` | `/app/insights` |
| An activity view with a feed | `activity/page.tsx` | `/app/activity` |
| A query workbench over a large data set | `explore/page.tsx` | `/app/explore` |
| One record | `members/[id]/page.tsx` | `/app/members/member-0001-SYNTHETIC` |
| A landing screen | `page.tsx` | `/app` |

### Steps

1. **Pick the three names.** They must agree with each other everywhere:
   - `id`: lower case with hyphens, such as `reports`. Used in the registry and in the gate.
   - `path`: the last part of the address, such as `reports`. It is also the folder name.
   - `label`: what the sidebar shows, such as `Reports`.

2. **Register it.** In `apps/web/src/navigation/registry.ts`, add one line to `SCREENS`, next to the other screens of its group:

   ```ts
   { id: 'reports', label: 'Reports', group: 'insights', path: 'reports', icon: FileTextIcon, built: true },
   ```

   - `group` must be one of the four that exist: `home`, `insights`, `workspace`, `settings`. The group decides who sees the screen:

     | Group | admin | editor | reviewer | viewer |
     | --- | --- | --- | --- | --- |
     | `home` | act | act | act | act |
     | `insights` | act | act | read | read |
     | `workspace` | act | act | read | read |
     | `settings` | act | hidden | hidden | hidden |

     `act` means the role can change things there. `read` means it can only look. `hidden` means it sees a "no access" page. Do not add a new group unless the person asks for one; if they do, ask them what each role should get.
   - `icon` comes from `lucide-react`, and its name ends in `Icon`. Add it to the import at the top of the same file. If the type-check says the icon does not exist, choose another.
   - To keep a screen out of the sidebar but reachable by its address, add `inNav: false`.

3. **Create the page.** Make the file `apps/web/src/app/(app)/app/(shell)/<path>/page.tsx`. Start from the sample you picked. The first lines of the function are always the gate, with **your screen's `id`**:

   ```tsx
   import type { Metadata } from 'next'
   import { PermissionDenied } from '@/components/permission-denied'
   import { screenAccess } from '@/data'
   import { PageHeader } from '@/modules/page-header'

   export const metadata: Metadata = { title: 'Reports' }

   type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

   export default async function ReportsPage({ searchParams }: Props) {
     const access = await screenAccess('reports')
     if (!access.allowed) return <PermissionDenied screen={access.screen.label} />
     const params = await searchParams

     return (
       <>
         <PageHeader eyebrow="Insights" title="Reports" description="One line on what this screen is for." />
         {/* modules first, then components for what no module covers */}
       </>
     )
   }
   ```

   - The page returns a fragment (`<>...</>`). Do not wrap it in a `<div>` or `<main>`: the shell already lays its children out in a column with even gaps.
   - The title comes from `PageHeader`. Never write your own `<h1>`.
   - `access.level` is `'act'` or `'read'`. Show a control that changes something only when it is `'act'`.

4. **Get the data.** Call one data function from `apps/web/src/data/` at the top of the page, then handle every answer it can give. Copy this shape from the sample page:

   | The data function returned | Show |
   | --- | --- |
   | `ok: false` | `TableError` |
   | `ok: true`, and no records at all | `TableEmpty` |
   | Records, and none match the search or filter | `NoResults` |
   | Records | The screen |

   If no data function gives what the screen needs, stop and use the `/data` skill (its recipe 7 covers handing data to a screen). Do not write `fetch` in a page, and do not make up data inside the page.

   Two more rules for data on a screen:
   - **Counting and averaging go in a helper file, not in the page.** A helper is a plain `.ts` file of functions beside the others in `apps/web/src/`, with a unit test in `apps/web/test/`. `apps/web/src/insights.ts` and its test are the example.
   - **A large set of rows is never fetched.** The page sends a question and draws the answer, as `activity/page.tsx` and `explore/page.tsx` do with `runActivityQuery`. Show how many rows were looked at and how many matched.

5. **Keep what the person chose in the address** (section 6 shows how).

6. **Update the sidebar tests.** A screen in the sidebar changes what three tests expect. In `tests/e2e/specs/shell.spec.ts`, add your `id` to each `navIds` list for the roles that can see it, in sidebar order, and to the list in the test named "every registry route lands on itself".

7. **Write a browser test** for the screen (section 12 has a template).

8. **Check your work** (section 12).

A screen with `built: false` and no folder still works: it shows a "Not built yet" page. Use that to agree the navigation before building.

## 6. Change an existing screen, and keep choices in the address

1. Open the page file and read all of it before changing anything.
2. Decide which level owns the change (section 4). If it is a module or the theme, the change shows on every screen that uses it: tell the person before you make it.
3. Make the smallest change that does what was asked.
4. If the page's test expects the old behaviour, update the test in the same change. Never delete the test.
5. Check your work (section 12).

### Choices live in the address

Search text, a filter, the sort, the page number, a view, and which parts are switched off are all kept in the query string. A person can then reload, go back, and send the link to someone. Do not hold these in React state.

The helpers are in `apps/web/src/list-query.ts`. This is the whole pattern:

```tsx
import { first, hrefWith } from '@/list-query'

const STATUSES = ['active', 'draft', 'retired'] as const

// 1. Read. `first` takes the first value when a parameter repeats. Anything unknown falls back to the default.
const params = await searchParams
const status = STATUSES.find((value) => value === first(params.status))   // undefined means "all"
const q = (first(params.q) ?? '').trim()

// 2. Say what the address carries now. Leave a default out, so the plain view has a plain address.
const base = '/app/reports'
const current = { q: q || undefined, status }

// 3. Build a link by naming only what changes. `undefined` removes a parameter.
hrefWith(base, current, { status: 'draft' })      // "/app/reports?status=draft" (keeps q if there is one)
hrefWith(base, current, { status: undefined })    // back to all statuses
```

- A choice is a **link** built with `hrefWith`, drawn with `Button` and `render={<Link href={...} />}`. `DashboardFilters`, `TableToolbar` and `PaginationBar` do this for you: give them the `href` for each option.
- A switch that shows or hides a part of the page uses the `InsightToggles` module. The list of what is off is one parameter, such as `hide=signals,details`. The helpers `hiddenFrom` and `toggled` in `apps/web/src/insights.ts` read and change that list. Copy their use from `insights/page.tsx`.
- Ticked rows in a table are the one exception. They are kept by `SelectionProvider`, not the address.

### When the person steers with one word

People often give direction as one word. Each word has one meaning here. Do what the table says and nothing more, then show the result.

| They say | It means | Do this | Never do this |
| --- | --- | --- | --- |
| Bolder | Nothing on the screen leads | Make **one** thing lead. Put the number or fact that matters most first, in a `StatRow`. Give the page one filled button; make the others `variant="outline"` | Add a second accent colour, a gradient, or larger text everywhere |
| Quieter | Too many things compete | Remove borders and cards from things that do not need a box. Turn supporting text to `text-muted-foreground`. Keep one filled button | Make text smaller than `text-xs`, or lower its contrast |
| Simpler | There is too much | Take out what the request did not ask for. Move optional parts behind `InsightToggles`, or to a second screen | Shrink things to fit them all in |
| Denser | Too much scrolling for the amount shown | Use a table, not cards. Offer more rows per page. Use `size="sm"` on buttons and inputs | Reduce the gap between unrelated groups, or go below `text-xs` |
| Roomier | It feels cramped | Fewer things per row. `gap-6` between groups. Cards two across, not three | Add empty decorative space, or pixel values |
| Clearer | The words are hard to follow | Rewrite. A label is a short noun. A button says what it does ("Remove member", never "OK" or "Submit"). An error says what happened and what to do next | Add more words to explain a confusing label: replace the label |
| More colour | It looks flat | Use what the theme has: `StatusBadge` tones, the five chart colours, the accent on the active choice | Add a new colour. That is a theme change: ask first |
| Sturdier | It breaks with unusual data | Run "Make a screen sturdy" in section 12 | |
| Polish it | Finish it | Run "Review a screen" in section 12, then fix what it finds, most serious first | Restyle things that were not found wanting |

If the word is not in this table, ask what they want to be different.

## 7. Add a module

Make one when a screen needs a piece that a second screen will also need, or when you are about to write the same cluster of components a second time. A piece only one screen will ever need stays in that screen's page file.

### Steps

1. **Look it up.** Open `references/module-catalogue.md` and find the module. Its **ID** is the file name. If it is not there, add a row for it at the end of the right category first, with status `Planned`:

   ```md
   | `<id>` | <Name> | <what it does, in one line> | <the components it is built from> | <the pages that use it> | P1 | Planned |
   ```

2. **Decide where it runs.** Answer this one question: when a person clicks it, does something change on screen **without** the address changing?

   | Answer | It is a | First line of the file |
   | --- | --- | --- |
   | No. It only shows things, or every click is a link to a new address | Server module | (nothing special) |
   | Yes. It opens, closes, ticks, switches, or draws a chart | Client module | `'use client'` |

   Choose "server" whenever you can. A filter, a sort, a page number and a view switch are all links, so they are server modules.

3. **Create the file** `apps/web/src/modules/<id>.tsx`. Start from the starter below that matches step 2. The exported name is the ID in capitals with the hyphens removed: `tag-list.tsx` exports `TagList`.

   **A server module.** This starter is a real file in the repo, `apps/web/src/modules/tag-list.tsx`. Yours will have another name and other props; keep the shape.

   ```tsx
   import { Badge } from '@hyperspace/ui/components/badge'

   export interface Tag {
     label: string
   }

   /** Module: small labels on a record, such as its topics. */
   export function TagList({ label, tags }: { /** Read by screen readers: what the labels are. */ label: string; tags: Tag[] }) {
     return (
       <ul aria-label={label} className="flex flex-wrap gap-2" data-module="tag-list">
         {tags.map((tag) => (
           <li key={tag.label}>
             <Badge variant="secondary">{tag.label}</Badge>
           </li>
         ))}
       </ul>
     )
   }
   ```

   **A client module.** Do not start from a blank file. Copy the real one closest to what you need and change it:

   | The module needs | Copy |
   | --- | --- |
   | A switch or checkbox that changes the address | `apps/web/src/modules/insight-toggles.tsx` |
   | To open a question and run something on "confirm" | `apps/web/src/modules/confirm-dialog.tsx` |
   | A menu | `apps/web/src/modules/row-actions.tsx` |
   | State shared between two modules | `apps/web/src/modules/row-selection.tsx` |
   | A chart | `apps/web/src/modules/bar-chart-card.tsx` |

4. **Write the props.** These rules keep a module reusable:
   - The module never names one kind of record. Write `label`, `title`, `rows`, `items`; never `member` or `invoice`. The page passes the words.
   - Text a person reads comes in as a prop. Do not write a screen's wording inside a module.
   - A list of things is a prop of a named, exported shape (`export interface Tag`), so the page can build it.
   - A link is a prop named `href`. The module renders `<Link href={href}>`. The page builds the address with `hrefWith`.
   - A slot for anything the page wants to put in is a prop of type `ReactNode` (often `children` or `actions`).
   - Put a short comment (`/** ... */`) on any prop whose purpose is not obvious from its name. The props reference is built from these comments.
   - Mark a prop that can be left out with `?`, and give it a default.

5. **What may cross into a client module.** A page runs on the server. It can hand a client module text, numbers, true or false, lists and plain objects of those, and JSX. It can **not** hand it an ordinary function. The one exception is a **server action**: a function the page marks with `'use server'`. That is how a client module asks the server to do something. `examples/page.tsx` passes one to `ConfirmDialog`; copy that.

6. **Write the markup.**
   - The outermost element has `data-module="<id>"`.
   - Build it from components (section 8) and the classes in section 9. No hex colours, no new CSS.
   - A set of similar things is a real list (`<ul>` with `<li>`) with an `aria-label`, or a component that already is one.
   - It never imports from `@/data`, `@/app` or Payload. A test fails if it does.

7. **Use it on a real screen.** Import it into a page and give it real data. A module that no screen uses is not finished. This is how `members/[id]/page.tsx` uses the starter:

   ```tsx
   import { TagList } from '@/modules/tag-list'
   // ...
   <TagList label="Interests" tags={member.interests.map((interest) => ({ label: INTEREST[interest] }))} />
   ```

8. **Test it** in that screen's file in `tests/e2e/specs/`. At the least, that it is there and the screen is still accessible:

   ```ts
   await expect(page.locator('[data-module="tag-list"]')).toBeVisible()
   await expectAccessible(page)
   ```

   For a client module, also do what a person does with it (click, open, confirm) and call `expectAccessible(page)` again while it is open. `tests/e2e/specs/examples.spec.ts` shows this for `ConfirmDialog`.

9. **Update the three lists**, in the same change:
   - Run `node skills/design/scripts/module-props.mjs`. It rewrites `references/module-props.md`.
   - Add a row to the Modules table in section 8 of this file.
   - In `references/module-catalogue.md`, change the module's last cell from `Planned` to `Done`, and add a row to the "Already in the repo" table near the top: ``| `tag-list` | `modules/tag-list.tsx` |``.

10. **Check your work** (section 12).

Modules are our own arrangements of open-source components. Never copy a paid or licensed block, template or kit from another website into this repo, in whole or reworked.

## 8. What you can build with

### Modules

Import each from `@/modules/<file>`. **The exact props are in `references/module-props.md`. Read the entry before using a module.**

| Need | Module (file) |
| --- | --- |
| The title of a page | `PageHeader` (`page-header`) |
| The title of one record, with a way back | `RecordHeader` (`record-header`) |
| A boxed note | `Callout` (`callout`) |
| Headline numbers | `StatRow` (`stat-row`), made of `StatCard` (`stat-card`) |
| Cards two across | `DashboardGrid`, `DashboardWide` (`dashboard-grid`) |
| Groups of choices that drive a page | `DashboardFilters` (`dashboard-filters`) |
| Switches that show and hide parts of a page | `InsightToggles` (`insight-toggles`) |
| A measure compared across categories | `BarChartCard` (`bar-chart-card`) |
| A measure over time | `LineChartCard` (`line-chart-card`) |
| A few items in order, each with a bar | `RankedList` (`ranked-list`) |
| What happened, newest first | `ActivityFeed` (`activity-feed`) |
| Ready-made questions to start from | `SuggestedPrompts` (`suggested-prompts`) |
| Models used as filters, each held to a score | `ModelFilters` (`model-filters`) |
| A query written out for reading | `QueryStatement` (`query-statement`) |
| Facts about one record | `DescriptionList` (`description-list`) |
| Search, quick filters, a view switch, a count | `TableToolbar` (`table-toolbar`) |
| Rows and columns | `DataTable` (`data-table`) |
| Tick boxes on rows | `SelectionProvider` (`row-selection`), with `selection` on `DataTable` |
| Actions for ticked rows | `BulkActionBar`, `CopySelected` (`bulk-action-bar`) |
| A three-dot menu on a row | `RowActions` (`row-actions`) |
| Asking before something that cannot be undone | `ConfirmDialog` (`confirm-dialog`) |
| The same records as cards | `CardGrid` (`card-grid`) |
| A status | `StatusBadge` (`status-badge`) |
| Small labels on a record | `TagList` (`tag-list`) |
| Previous, next, rows per page | `PaginationBar` (`pagination-bar`) |
| Nothing yet, nothing matched, failed, loading | `TableEmpty`, `NoResults`, `TableError`, `TableSkeleton` (`table-states`) |

A status needs a label and a tone. The page decides them, in one table near the top of the file:

```tsx
const STATUS: Record<CatalogItem['status'], { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'positive' },
  draft: { label: 'Draft', tone: 'neutral' },
  retired: { label: 'Retired', tone: 'info' },
}
// then: <StatusBadge {...STATUS[item.status]} />
```

### Components

All 63 shadcn/ui components are already in `packages/ui/src/components/`. Nothing needs downloading. Do not run `shadcn add`.

| Job | Components (file names) |
| --- | --- |
| Actions | button, button-group, toggle, toggle-group, dropdown-menu, context-menu, menubar |
| Form inputs | field, label, input, input-group, input-otp, textarea, checkbox, radio-group, switch, slider, select, native-select, combobox, calendar |
| Layout and grouping | card, item, separator, tabs, accordion, collapsible, resizable, scroll-area, aspect-ratio, carousel, sidebar |
| Finding your way | breadcrumb, navigation-menu, pagination, command |
| Overlays | dialog, alert-dialog, sheet, drawer, popover, hover-card, tooltip |
| Feedback and status | alert, toast, progress, spinner, skeleton, empty, badge, marker |
| Showing data | table, chart, avatar, kbd, code-block |
| Conversation screens | message, message-scroller, bubble, attachment, questionnaire, trace |

**Import one component file at a time, by its path.** There is no single entry point:

```tsx
import { Button } from '@hyperspace/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { cn } from '@hyperspace/ui/lib/utils'
// Wrong: import { Button } from '@hyperspace/ui'
// Wrong: import { Button } from '@/components/ui/button'
```

`@/` means `apps/web/src/`. Icons come from `lucide-react`; each name ends in `Icon` and each gets `aria-hidden="true"`.

**These components are built on Base UI. Examples you find elsewhere assume Radix and will not work as written.** Translate them:

| Elsewhere | Here |
| --- | --- |
| `<Button asChild><Link href="/x">Go</Link></Button>` | `<Button render={<Link href="/x" />}>Go</Button>` |
| `<DropdownMenuTrigger asChild><Button>Open</Button></DropdownMenuTrigger>` | `<DropdownMenuTrigger render={<Button />}>Open</DropdownMenuTrigger>` |
| `<DropdownMenuItem asChild><Link href="/x">Go</Link></DropdownMenuItem>` | `<DropdownMenuItem render={<Link href="/x" />}>Go</DropdownMenuItem>` |
| `data-[state=open]:...` | `data-open:...` |

There is no `asChild` anywhere. The text goes inside the outer element, and `render` names the element to draw it as.

Things that are not single components:

- **A data table:** use the `DataTable` module.
- **A date picker:** `Calendar` inside a `Popover`.
- **A chart:** use `BarChartCard` or `LineChartCard`. Do not use the `chart` component directly unless you are writing a new chart module, and then copy `bar-chart-card.tsx` whole, including its hidden table.
- **A short confirmation after an action:** `toast.add({ type: 'success', title: 'Saved' })` from a client component, with `import { toast } from '@hyperspace/ui/components/toast'`. It is already set up.

### Where each component is already used

Before using a component, find it here, open the file, and copy how it is used. Every one of these is covered by a browser test.

| Component | A working use to copy |
| --- | --- |
| A form: `FieldGroup`, `Field`, `FieldLabel`, `Input`, with a server action | `apps/web/src/components/sign-in-form.tsx` |
| `Dialog` | `apps/web/src/app/(app)/app/(shell)/examples/page.tsx` |
| `AlertDialog` | Do not use it by hand. Use the `ConfirmDialog` module |
| `Sheet` | `examples/page.tsx` |
| `Popover` | `examples/page.tsx` |
| `Tooltip` | `examples/page.tsx` |
| `HoverCard` | `examples/page.tsx` |
| `Tabs` | `examples/page.tsx` |
| `Accordion` | `examples/page.tsx` |
| `Select` | `examples/page.tsx` |
| `DropdownMenu` | `apps/web/src/modules/row-actions.tsx` |
| `Switch` | `apps/web/src/modules/insight-toggles.tsx` |
| `Checkbox` | `apps/web/src/modules/row-selection.tsx` |
| `Progress` | `apps/web/src/modules/ranked-list.tsx` |
| `Empty`, `Skeleton` | `apps/web/src/modules/table-states.tsx` |
| `Alert` | `apps/web/src/modules/callout.tsx` |
| `Item` | `apps/web/src/modules/activity-feed.tsx` |
| `ButtonGroup` | `apps/web/src/modules/dashboard-filters.tsx` |
| `Badge` | `apps/web/src/modules/status-badge.tsx` |
| `Card` | `apps/web/src/modules/stat-card.tsx` |
| `Table` | `apps/web/src/modules/data-table.tsx` |
| `toast` | `apps/web/src/modules/bulk-action-bar.tsx` |
| `chart` | `apps/web/src/modules/bar-chart-card.tsx` |

The examples screen is at `/app/examples`. It is not in the sidebar.

### Use a component for the first time

Follow this when the component you need is **not** in the table above. No screen here has used it, so it has never been tested in this repo. The steps prove it works before a real screen depends on it.

1. **Check the table above once more.** If the component is there, copy that use and stop.

2. **Read the component's file**, `packages/ui/src/components/<name>.tsx`. Do not edit it.
   - The last lines, `export { ... }`, list its parts. You may use only those names.
   - For each part you will use, read its function to see what props it takes.

3. **Work out how the parts nest.** Find the closest relative on the examples screen and follow its shape:

   | Kind | Shape | Relative to copy |
   | --- | --- | --- |
   | Something that opens over the page | Root, then a Trigger, then a Content that holds a Header with a Title and a Description | `Dialog`, `Sheet` or `Popover` in `examples/page.tsx` |
   | Something that shows one of several panels | Root, then a list of triggers, then one content per trigger, matched by `value` | `Tabs` or `Accordion` |
   | A form input | Inside a `Field`, with a `FieldLabel` whose `htmlFor` matches the input's `id` | `Select` |

   Rules that hold for all of them:
   - A trigger is drawn as a button with `render`: `<DialogTrigger render={<Button variant="outline" />}>Open</DialogTrigger>`.
   - A dialog, a sheet and a popover each have a Title part. Always use it: without one, a screen reader cannot say what opened, and the accessibility check fails.
   - A tooltip and a hover card have no Title part. Their trigger must make sense by itself (a button with an `aria-label`, or a link with words), and what they show is extra, never the only place something is said.
   - Give `Select` an `items` list (`[{ value, label }]`), so the chosen option shows its label.
   - These components keep their own open and closed state. A page can use them without `'use client'`.
   - To do something when a person confirms, you need a client module. Use `ConfirmDialog`, or copy it.

4. **Add an example** to `apps/web/src/app/(app)/app/(shell)/examples/page.tsx`. Copy one `<Example ...>` block, give it a new `id`, the component's name, one line on what to use it for, and the smallest correct use. Use invented text.

5. **Add its test** to `tests/e2e/specs/examples.spec.ts`:
   - In the first test, raise the number in `toHaveCount(...)` by one.
   - Add a test, or extend one, that opens or uses the component, calls `expectAccessible(page)` while it is open, and closes it. Copy the test for the relative you chose in step 3.

6. **Check your work** (section 12). If the accessibility check fails on your example, the message names the rule and the element. Fix the example; never remove the check.

7. **Add a row** to the table above, pointing at `examples/page.tsx`.

8. **Now use it on the real screen**, by copying from your example.

## 9. The look: use exactly these

The look is ink and paper with one accent, heavy tight headings, and small monospace labels. Do not invent styles. Use the classes in these tables.

**Text**

| For | Write |
| --- | --- |
| The page title | `<PageHeader title="..." />`. Never your own `<h1>` |
| A section label inside a page | `<h2 className="eyebrow">Latest first</h2>` |
| A card's title | `<CardTitle>` |
| Body text | `text-sm` |
| Secondary text | `text-sm text-muted-foreground` |
| Small print under something | `text-xs text-muted-foreground` |
| An ID, an email address, a time, a code | `font-mono text-xs` |
| A number in a table cell | add `tabular-nums` |
| A big number | Use `StatCard`. Do not style one by hand |

An eyebrow holds one to three words, never a sentence. If you put the `eyebrow` class on a component that sets its own text size, the size will be wrong; put it on a plain `<p>`, `<h2>` or `<span>`.

**Colour.** Only these. They change by themselves between light and dark.

| For | Class |
| --- | --- |
| The page background | (none: the shell sets it) |
| A panel or card background | `bg-card` |
| A quiet background | `bg-muted` |
| Normal text | `text-foreground` (the default) |
| Quiet text | `text-muted-foreground` |
| The one accent: the active choice, a main button | `bg-primary text-primary-foreground` (or `<Button>`, which has it) |
| A line | `border` |
| Something wrong or dangerous | `<Alert variant="destructive">`, `<StatusBadge tone="negative">` |

Never put `text-muted-foreground` on `bg-muted`: use `text-foreground` there. There is one accent colour. For emphasis use weight (`font-medium`, `font-bold`) or size, not a second colour.

**Space and layout**

- The shell puts an even gap between the top-level parts of a page. Do not add margins between them.
- Inside your own groups use `flex flex-col gap-3` (tight) or `gap-4`. Use only Tailwind's spacing steps; never a pixel value such as `mt-[13px]`.
- For cards side by side use `DashboardGrid`. For numbers across use `StatRow`. For records as cards use `CardGrid`. Do not write your own grid.
- Screens are built for a laptop, 1280 px wide and up.

**Words and data on screen**

- Stored names begin with the word SYNTHETIC. Show a name with `shown(name)` from `@/display`, which removes the marker.
- Format a date with a formatter made once at the top of the file, with a fixed language and time zone. Without both, the server and the browser can print different text:

  ```tsx
  const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
  // then: dateFormat.format(new Date(item.updatedAt))
  ```

- Format a count with `count(value)` from `@/activity` (it adds thousands separators).
- Say things plainly. "Nothing matched" is better than "No results found for your query".

**Habits to avoid.** These make a screen look machine-made, and several also fail the accessibility check. Do not do any of them:

- A card inside a card. If a card needs parts, separate them with space, a `Separator` or an eyebrow.
- A gradient, a glow, or a drop shadow used to make something stand out. Separate things with a `border` and space.
- An icon in a coloured tile above every heading or every card. An icon goes beside its words, and only where it helps a person find something.
- Grey text on a coloured background.
- A second accent colour, or colour used only for decoration.
- Every button filled. One filled button per view; the rest are `outline` or `ghost`.
- Body text centred. Only an empty state is centred.
- A heading level skipped. The page title is the only `h1`; a section is an `h2`. Do not jump to `h3`.
- Text packed against the edge of its box. Leave a card's own padding alone.
- An emoji used as an icon. Use `lucide-react`.
- Placeholder text doing the job of a label.
- Filler words: "Welcome to your dashboard", "Powerful insights at your fingertips", or lorem ipsum. Say what the screen is for, in plain words, or say nothing.

## 10. Change the look everywhere

Do this only when the person asks to change colours, fonts or corners for the whole app. Every value is in `packages/ui/src/styles/globals.css`.

1. Colours are CSS variables in two blocks: `:root` (light) and `.dark` (dark). Change both blocks.
2. `--primary` and `--primary-foreground` are a pair: the text on the accent must stay readable. Keep a contrast of 4.5 to 1 or more.
3. `--destructive` (the red) is set so it stays readable on its own pale tint, in a badge. If you change it, the accessibility test for the Members screen will tell you if it no longer is.
4. Corners: `--radius`.
5. Fonts: `--font-sans` and `--font-mono` name the families. The font files come from the two `@fontsource-variable/...` imports at the top of `apps/web/src/app/(app)/layout.tsx`. Changing a font is adding a dependency: ask first (rule 7).
6. Run section 12 in full. A colour change can fail the accessibility check on any screen.

The current values, for reference:

| Part | Light | Dark |
| --- | --- | --- |
| Page | `#f5f5f8` | `#0b0a14` |
| Cards | `#ffffff` | `#14121e` |
| Text | `#0e0d18` | `#f2f2f7` |
| Accent | `#3050b4`, white text | `#7b9cec`, dark text |

The product name on screen is in `apps/web/src/product.ts`.

## 11. Accessibility rules

The browser tests check every screen against WCAG 2.1 AA automatically. These rules keep them passing:

- Every input has a visible label, or a `<label className="sr-only">`.
- A button that shows only an icon has an `aria-label` that says what it does.
- A decorative icon has `aria-hidden="true"`.
- A group of links or buttons that belong together is inside `<nav aria-label="...">` or has `role="group"` and an `aria-label`.
- A table has a caption (`DataTable` takes `caption`).
- A chart is hidden from screen readers and comes with the same numbers in a table only they meet. `BarChartCard` and `LineChartCard` already do this.
- Check both themes. They have different contrast.

## 12. Check your work

Run these in order, from the repo root. Do not skip one because an earlier one passed. If the install's preflight told you to use `sh pnpmw` on this machine, write that in place of `pnpm` in each command.

1. **Types.** `pnpm typecheck`. Passing prints no line containing `error TS`.
2. **Unit tests.** `pnpm test:unit`. Passing ends with `Test Files  N passed` and no `failed`.
3. **Rebuild and restart.** The app runs as a built copy, so a code change is not on screen until you rebuild:

   ```sh
   pnpm stack up
   ```

   If you changed anything under `packages/seed/` or `services/mocks/`, the mock system must restart too. Run `pnpm stack down` first, then `pnpm stack up`.
4. **Browser tests.** `pnpm e2e`. Passing ends with `N passed` and no `failed`. They run against the rebuilt app, so step 3 must come first. If it says a browser is missing, see "The browser tests" in `skills/install/SKILL.md`. To run one file: `pnpm --filter @hyperspace/e2e exec playwright test specs/<name>.spec.ts`.
5. **Look at it.** Open the screen at `http://localhost:3000/app/<path>` (or the port in `.env`). Sign in as `editor1@example.test`, then as `viewer1@example.test`; the password for both is in `.env.example`. If you cannot open a browser, take pictures with the snippet below and look at them.
6. **Report.** Tell the person each command you ran and its last line. If one failed or was not run, say so. Never report success you did not see.

### A browser test for a new screen

Put it in `tests/e2e/specs/<name>.spec.ts`. This is the least a new screen needs:

```ts
import { expect, test } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

test.describe('the Reports screen', () => {
  test('opens from the sidebar, and is accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')                       // 'admin', 'editor', 'reviewer' or 'viewer'
    await page.locator('[data-nav="reports"]').click() // the screen's id
    await expect(page).toHaveURL(/\/app\/reports$/)
    await expect(page.getByRole('heading', { name: 'Reports', level: 1 })).toBeVisible()
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
  })
})
```

Add a test for each thing a person can do on the screen (filter, sort, switch, open a menu), and call `expectAccessible(page)` again while any menu or dialog is open. For examples of every kind, read `tests/e2e/specs/members.spec.ts`.

### Pictures of a screen

Save this as `tests/e2e/specs/zz-shots.spec.ts`, run it with `pnpm --filter @hyperspace/e2e exec playwright test specs/zz-shots.spec.ts`, and look at the pictures it writes to `tests/e2e/test-results/`. Then **delete the spec file. Never commit it.**

```ts
import { test } from '@playwright/test'
import { signIn } from './helpers'

for (const scheme of ['light', 'dark'] as const) {
  test(`pictures, ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await signIn(page, 'editor')
    await page.goto('/app/reports')
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: `test-results/reports-${scheme}.png`, fullPage: true })
  })
}
```

### Make a screen sturdy

Do this before calling a new screen done, and whenever asked to make one sturdier. Try each case and fix what breaks.

| Try | How | It should |
| --- | --- | --- |
| No records | `curl -X PUT http://127.0.0.1:4010/control/modes/audience -H 'x-hs-control: local-control-only' -H 'content-type: application/json' -d '{"mode":"empty"}'` (use `catalog` for the catalog) | Show `TableEmpty`, with words that say what will appear here |
| The partner system is down | The same command with `"mode":"down"` | Show `TableError`, with a way to try again. Home still opens |
| The partner system is slow | The same command with `"mode":"slow"` | Still open. A list shows its loading state first (the `loading.tsx` beside its page) |
| Put it back | `curl -X POST http://127.0.0.1:4010/control/reset -H 'x-hs-control: local-control-only'` | Always do this when you finish |
| A search that matches nothing | Type nonsense in the search box | Show `NoResults`, with a link that clears the search |
| A very long name | Temporarily make one label long in the page | Wrap, or cut short with `truncate`. Never push the layout sideways |
| One record, and many | Filter down to one; raise rows per page | Look right both ways |
| A role that can only read | Sign in as `viewer1@example.test` | Show no control that changes anything |
| An address for something that does not exist | Open a record address with a made-up ID | Answer "not found" (status 404) |
| Reload, and the back button | Make some choices, reload, go back | Keep the choices; go back one choice at a time |
| The narrowest laptop | Make the window 1280 px wide | Nothing overlaps or is cut off |
| The keyboard only | Press Tab through the screen; Escape on anything open | Reach every control, always see where you are, and close what is open |

### Review a screen

Do this when asked to review, critique or polish a screen. **Report first. Change nothing until the person says which findings to fix**, unless they asked you to fix as you go.

1. Open the screen in light and in dark, as `editor1@example.test` and as `viewer1@example.test`.
2. Go through every line of this list and write down each thing that is wrong.

   | Check | A finding is |
   | --- | --- |
   | One thing leads | Nothing stands out, or several things fight for attention |
   | Built from modules | A title, table, filter or empty state written by hand where a module exists (section 8) |
   | The look | Any colour, text style or spacing not in section 9. Any "habit to avoid" |
   | Words | A label that is a sentence. A button that says "OK" or "Submit". Jargon. Filler |
   | Every state | No empty state, error state, "nothing matched" state or loading state |
   | Choices in the address | A choice that is lost on reload, or cannot be linked to |
   | Roles | A read-only role is shown a control that changes something |
   | Sturdy | Anything that fails "Make a screen sturdy" above |
   | Accessibility | No browser test for the screen, or one that does not check dark, or does not check with a menu or dialog open |

3. Give each finding a rank:

   | Rank | Means |
   | --- | --- |
   | P0 | Broken, or a person cannot use it: a failing check, a control out of reach of the keyboard, the wrong role allowed |
   | P1 | Misleading or wrong: unclear words, a missing state, a choice lost on reload |
   | P2 | Inconsistent with the rest of the app: breaks section 9, or hand-written where a module exists |
   | P3 | Could be better: a matter of taste |

4. Report the findings as a list, most serious first. For each: its rank, where it is (screen and part), what is wrong, and the fix in one line. Say how many of each rank there are. If there are none at a rank, say so. Do not pad the list: a screen with nothing wrong at P0 to P2 is a good result.
5. Fix only what the person chooses, one finding at a time, then run the checks at the top of this section.

## 13. When to stop and ask

Stop and ask the person, in one short question, when:

- you cannot tell which screen or which part they mean;
- the screen needs data that no data function provides (offer to use the `/data` skill);
- the request needs a new dependency, a new navigation group, or a new role;
- the change is to the theme or to a module, and so will show on screens they did not mention;
- the request is to remove a screen, a module or a test.

Stop and report, with the failing output, when a check in section 12 still fails after you have tried to fix it twice. Do not keep changing things, and do not change a test to get past it.

## 14. Mistakes that have already happened here

Each of these passed the type-check and still broke something. Check your work against the list.

| What was done | What went wrong | Do this |
| --- | --- | --- |
| Passed an ordinary function to a client module | The build failed: functions cannot cross from server to client | Pass data, JSX or a server action. See section 7, step 5 |
| Wrote `asChild` | Nothing rendered as intended; these components have no `asChild` | Use `render={<... />}` |
| Used `AlertDialog` by hand and put the work on `AlertDialogAction` | That button is a plain button: it does not close the dialog or wait for the work | Use the `ConfirmDialog` module |
| Looked for a tooltip in a test with `getByRole('tooltip')` | Not found: this tooltip has no such role | Find it with `[data-slot="tooltip-content"]` |
| Put `aria-hidden` on a chart that could take keyboard focus | Accessibility check failed | Copy `bar-chart-card.tsx`: it also sets `accessibilityLayer={false}` |
| Red text on its own pale red tint | Contrast was 4.4 to 1; the check needs 4.5 | Do not change `--destructive` without rerunning the browser tests |
| `text-muted-foreground` on `bg-muted` | Contrast too low | Use `text-foreground` on a muted background |
| A `loading.tsx` in the same folder as a page that can be "not found" | The page answered 200 for a missing record, not 404 | Put the list and its `loading.tsx` in a route group, as `members/(list)/` does |
| An always-present empty `<div>` between two parts of a page | It took a gap and left a hole | Give it `className="contents"`, or do not render it |
| The `eyebrow` class on a component with its own text size | The label came out too large | Put `eyebrow` on a plain element |
| Imported `@/something` in a file that a unit test imports | The unit test could not load it | In a pure helper that tests import, use a relative path: `./insights` |
| Ran `pnpm e2e` without `pnpm stack up` first | The tests ran against the old build and gave a false result | Always rebuild first |
| Changed the seed data, then ran the tests | The mock system was still serving the old data | `pnpm stack down`, then `pnpm stack up` |
| Added a screen to the sidebar | Three sidebar tests failed | Section 5, step 6 |
| Used `toLocaleDateString()` | The server and the browser printed different dates | Use a formatter with `en-US` and `timeZone: 'UTC'` |
| Checked accessibility the moment a menu opened | The menu was still fading in, so its text was pale and failed the contrast rule on one machine and not another | Always call `expectAccessible(page)`. It waits, frame by frame, until nothing is still opening. Never write your own check, and never add a fixed delay |

## 15. Reference files

| File | What it is | Read it when |
| --- | --- | --- |
| `references/module-props.md` | The exact props of every module | Before using any module |
| `references/module-catalogue.md` | Every module and page template that is built or planned, with IDs, priorities and status | Before adding a module, or when asked what to build |
| `apps/web/src/app/(app)/app/(shell)/examples/page.tsx` | A working, tested example of each component the sample screens do not use | Before using one of those components |
| `scripts/module-props.mjs` | Rewrites `module-props.md` from the source | After adding or changing a module |

To take in components that shadcn has published since this set was downloaded (only when the person asks): `cd packages/ui && pnpm exec shadcn add --all --yes && cd ../.. && pnpm install`, then `pnpm typecheck` and `pnpm licences`. It needs network access, adds only what is missing, and never changes an existing file.
