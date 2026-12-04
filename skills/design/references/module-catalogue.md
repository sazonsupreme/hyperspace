# Module catalogue

The planned set of modules and the pages they build: 154 modules in 14 categories, and 26 page templates. The design skill reads this file to name, scope and place the next module.

## How to read it

- **ID** is the file name in `apps/web/src/modules/` and the value of `data-module`. Use it as written, so the same module is never built twice under two names.
- **Built from** lists the components it is composed of. All of them are installed in `packages/ui/src/components/`.
- **Priority:** P0 is needed by almost any prototype (36 modules), P1 by most, P2 only by some.
- **Status:** `Done` means a first version exists in the repo (38 today). The description is the full intent, so a `Done` module may not do all of it yet. `Building` is partly there. `Planned` is not started.
- When you build or extend a module, change its status here in the same commit.
- These are our own arrangements of open-source components. Names and descriptions are generic on purpose: no company, brand or product names.

## Already in the repo

| ID | Where |
| --- | --- |
| `app-sidebar` | `apps/web/src/components/app-sidebar.tsx` |
| `header-bar` | the shell layout, `(shell)/layout.tsx` |
| `account-menu` | `apps/web/src/components/account-menu.tsx` |
| `page-header` | `modules/page-header.tsx` |
| `pagination-bar` | `modules/pagination-bar.tsx` |
| `sign-in-form` | `apps/web/src/components/sign-in-form.tsx` |
| `demo-user-switcher` | inside the account menu |
| `data-table` | `modules/data-table.tsx` |
| `table-toolbar` | `modules/table-toolbar.tsx` |
| `sortable-header` | `modules/sortable-header.tsx` |
| `row-actions` | `modules/row-actions.tsx` |
| `bulk-action-bar` | `modules/bulk-action-bar.tsx` |
| `table-states` | `modules/table-states.tsx` |
| `card-grid` | `modules/card-grid.tsx` |
| `description-list` | `modules/description-list.tsx` |
| `status-badges` | `modules/status-badge.tsx` |
| `tag-list` | `modules/tag-list.tsx` |
| `row-selection` | `modules/row-selection.tsx` |
| `record-header` | `modules/record-header.tsx` |
| `confirm-dialog` | `modules/confirm-dialog.tsx` |
| `stat-card` | `modules/stat-card.tsx` |
| `stat-row` | `modules/stat-row.tsx` |
| `line-chart-card` | `modules/line-chart-card.tsx` |
| `bar-chart-card` | `modules/bar-chart-card.tsx` |
| `ranked-list` | `modules/ranked-list.tsx` |
| `dashboard-filters` | `modules/dashboard-filters.tsx`; link groups only, no date range yet |
| `dashboard-grid` | `modules/dashboard-grid.tsx` |
| `insight-toggles` | `modules/insight-toggles.tsx` |
| `search-bar` | the search box inside `modules/table-toolbar.tsx`; not yet its own module |
| `no-results` | `NoResults` in `modules/table-states.tsx` |
| `model-filters` | `modules/model-filters.tsx` |
| `query-statement` | `modules/query-statement.tsx` |
| `activity-feed` | `modules/activity-feed.tsx` |
| `empty-state` | `TableEmpty` in `modules/table-states.tsx` |
| `loading-skeletons` | `TableSkeleton` in `modules/table-states.tsx`, used by the `loading.tsx` of each list; tables only so far |
| `not-found` | `apps/web/src/app/(app)/not-found.tsx` |
| `permission-denied` | `apps/web/src/components/permission-denied.tsx` |
| `not-built` | `(shell)/[...screen]/page.tsx` |
| `toasts` | the `Toaster` in `apps/web/src/app/(app)/layout.tsx`; raise one with `toast.add(...)` from `@hyperspace/ui/components/toast` |
| `callout` | `modules/callout.tsx` |
| `suggested-prompts` | `modules/suggested-prompts.tsx` |

The sidebar, the account menu, the sign-in form and the permission-denied screen live in `apps/web/src/components/`, not `modules/`. They belong to the shell and call the data layer, which a module may not, so they stay there.

## Modules

### Shell & navigation

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `app-sidebar` | App sidebar | Role-aware main navigation with groups, icons and a collapsed icon mode | sidebar, tooltip, collapsible | Every page | P0 | Done |
| `header-bar` | Header bar | Sticky top bar with the sidebar toggle, the breadcrumb and a slot for page actions | breadcrumb, separator, button | Every page | P0 | Done |
| `account-menu` | Account menu | Signed-in user, theme choice and sign out | dropdown-menu, avatar, sidebar | Every page | P0 | Done |
| `page-header` | Page header | Title, one-line description and primary actions at the top of a page | button, badge | Most pages | P0 | Done |
| `section-tabs` | Section tabs | Tabs that switch between sub-views of one page and keep the address in step | tabs | Record detail, Settings | P1 | Planned |
| `secondary-nav` | Secondary nav | A second, vertical menu inside a page, for settings-style areas | button, separator | Settings | P1 | Planned |
| `command-palette` | Command palette | Keyboard-first search across screens and actions | dialog, command, kbd | Every page | P1 | Planned |
| `workspace-switcher` | Workspace switcher | Switch between workspaces, tenants or environments | dropdown-menu, avatar | Every page | P2 | Planned |
| `notification-panel` | Notification panel | Bell with an unread count and a panel of recent notices | badge, button, avatar, popover, scroll-area | Every page | P2 | Planned |
| `prototype-banner` | Prototype banner | A thin strip that says the app is a prototype on synthetic data | alert, badge | Every page | P1 | Planned |
| `pagination-bar` | Pagination bar | Page controls with a rows-per-page choice and a result count | select, button, pagination | List, Card index, Search results | P0 | Done |
| `mobile-nav` | Mobile nav | The main navigation in a slide-over, for narrow screens | sheet, sidebar | Every page | P2 | Planned |

### Sign-in & account

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `sign-in-form` | Sign-in form | Email and password sign-in with one error message for every failure | card, field, input, button, alert | Sign-in | P0 | Done |
| `demo-user-switcher` | Demo user switcher | Switch to another seeded user without a password, for handing a demo over | dropdown-menu | Every page | P0 | Done |
| `sign-up-form` | Sign-up form | Create an account with name, email and password | card, field, input, button | Sign-up and password reset | P2 | Planned |
| `password-reset` | Password reset | Ask for a reset link, then set a new password | card, field, input, button, alert | Sign-up and password reset | P2 | Planned |
| `one-time-code` | One-time code | Enter a six-digit code sent by email or an app | card, button, input-otp | Sign-in | P2 | Planned |
| `sso-buttons` | Single sign-on buttons | Sign in with a company identity provider | button, separator | Sign-in | P2 | Planned |
| `profile-form` | Profile form | View and edit the signed-in user's name, picture and preferences | field, input, avatar, button | Profile | P1 | Planned |
| `signed-out-notice` | Signed-out notice | Says the session ended and offers to sign in again | empty, button | Sign-in | P2 | Planned |

### Data display

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `data-table` | Data table | Rows and columns of records with sorting and row selection | table, checkbox, button | List, Report, Users and roles | P0 | Done |
| `table-toolbar` | Table toolbar | Search box, quick filters and view options above a table | input, select, button, dropdown-menu | List, Report | P0 | Done |
| `sortable-header` | Sortable column header | A column heading that sorts and shows its direction | button, table | List, Report | P0 | Done |
| `row-actions` | Row actions menu | The three-dot menu of actions for one record | dropdown-menu, button | List, Card index | P0 | Done |
| `bulk-action-bar` | Bulk action bar | Appears when rows are selected, with actions for all of them | checkbox, button, badge | List | P1 | Done |
| `column-chooser` | Column chooser | Show, hide and reorder a table's columns | dropdown-menu, checkbox | List, Report | P1 | Planned |
| `inline-cell-edit` | Inline cell editing | Edit a value in place in a table and save on leaving the cell | input, select, table | List | P2 | Planned |
| `expandable-row` | Expandable row | A table row that opens to show more detail beneath it | collapsible, table | List, Audit | P2 | Planned |
| `table-states` | Table states | What a table shows while loading, when empty and when it fails | skeleton, empty, alert | List, Report | P0 | Done |
| `card-grid` | Card grid | Records as a responsive grid of cards | card, badge | Card index, Media library | P0 | Done |
| `item-list` | Item list | Compact rows with an icon or avatar, a title, a note and an action | avatar, badge, button, item | List and detail, Search results | P1 | Planned |
| `grouped-list` | Grouped list | A list split under section headings | separator, badge, item | List and detail | P2 | Planned |
| `description-list` | Description list | Label and value pairs that describe one record | separator, label | Record detail, Profile | P0 | Done |
| `tree-list` | Tree list | Nested records that open and close | collapsible, button | List | P2 | Planned |
| `comparison-table` | Comparison table | Options side by side, with ticks and values for each row | table, badge | Report | P2 | Planned |
| `status-badges` | Status badges | One shared set of status labels and colours used everywhere | badge | Every page | P0 | Done |
| `tag-list` | Tag list | Small labels on a record, with an overflow count | badge, tooltip | List, Record detail | P1 | Done |
| `avatar-stack` | Avatar stack | Overlapping avatars for the people on a record | avatar, tooltip | Record detail, Board | P2 | Planned |
| `row-selection` | Row selection | Tick boxes on a table's rows and heading, shared with the bulk action bar | checkbox | List | P1 | Done |

### Record detail

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `record-header` | Record header | A record's title, status, key facts and actions | badge, button, dropdown-menu | Record detail | P0 | Done |
| `detail-drawer` | Detail drawer | A record opened in a side panel without leaving the list | sheet, separator, button | List, Board | P0 | Planned |
| `properties-panel` | Properties panel | A side column of a record's fields, editable in place | label, select, input, separator | Record detail | P1 | Planned |
| `related-records` | Related records | Lists of the records linked to this one | card, table, button | Record detail | P1 | Planned |
| `version-history` | Version history | Earlier versions of a record, with who changed it and when | avatar, badge, button, item | Record detail, Audit | P1 | Planned |
| `diff-view` | Diff view | What changed between two versions, field by field | table, badge | Review and approval | P2 | Planned |
| `preview-pane` | Preview pane | Shows how a record will look where it is used, with a device switch | tabs, card, toggle-group | Content editor, Review and approval | P1 | Planned |
| `record-footer` | Record footer | Created and last-changed details at the foot of a record | separator | Record detail | P2 | Planned |

### Forms & data entry

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `form-section` | Form section | A titled group of fields with help text | field, input, textarea, select, label | Form, Settings | P0 | Planned |
| `form-actions` | Form actions bar | Save and cancel, kept in view, with an unsaved-changes warning | button | Form, Settings | P0 | Planned |
| `validation-summary` | Validation summary | Errors beside each field and a summary at the top | alert, field | Form, Wizard | P0 | Planned |
| `form-dialog` | Form dialog | A short create or edit form in a dialog | dialog, field, input, button | List, Record detail | P0 | Planned |
| `confirm-dialog` | Confirm dialog | Asks before an action that cannot be undone | button, alert-dialog | Every page | P0 | Done |
| `wizard` | Wizard | A long task split into steps, with back, next and a review step | card, button, field, progress | Wizard, Getting started | P1 | Planned |
| `step-indicator` | Step indicator | Shows the steps, which are done and which is current | badge, separator | Wizard | P1 | Planned |
| `date-field` | Date field | Pick one date from a calendar | button, field, calendar, popover | Form, Dashboard | P1 | Planned |
| `date-range-field` | Date range field | Pick a start and an end date, with presets | button, field, calendar, popover | Dashboard, Report | P2 | Planned |
| `searchable-select` | Searchable select | Type to find one option in a long list | field, combobox | Form | P1 | Planned |
| `multi-select` | Multi-select | Choose several options, shown as removable labels | badge, field, combobox | Form, List | P2 | Planned |
| `setting-toggle-row` | Setting toggle row | A label, a note and an on/off switch on one line | label, field, switch | Settings | P1 | Planned |
| `option-cards` | Option cards | Pick one of a few options, each shown as a card | card, label, radio-group | Wizard, Settings | P1 | Planned |
| `checkbox-group` | Checkbox group | Tick any number of options from a short list | checkbox, field, label | Form, List | P1 | Planned |
| `file-upload` | File upload | Drop or choose files, with progress and a list of what was added | button, card, progress | Form, Media library | P1 | Planned |
| `rich-text-field` | Rich text field | Formatted text with a small toolbar | textarea, button, toggle-group | Content editor | P2 | Planned |
| `repeating-rows` | Repeating rows | Add and remove lines of the same fields | input, button, field | Form | P2 | Planned |
| `record-picker` | Record picker | Search for existing records and attach them | dialog, input, table, checkbox | Form, Record detail | P2 | Planned |
| `range-slider` | Range slider | Set a number or a range by dragging | field, label, slider | Form, List | P2 | Planned |
| `filter-builder` | Filter builder | Build conditions of field, test and value | select, input, button | List, Report | P2 | Planned |
| `input-addons` | Input with add-ons | An input with a unit, an icon or a button attached | input, button, input-group | Form | P2 | Planned |

### Dashboards & metrics

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `stat-card` | Stat card | One number with its label and the change since last period | card, badge | Dashboard, Home | P0 | Done |
| `stat-row` | Stat row | Three or four stat cards across the top of a page | card | Dashboard, Report | P0 | Done |
| `trend-card` | Trend card | A number with a small line showing its recent direction | card, badge, chart | Dashboard | P1 | Planned |
| `line-chart-card` | Line chart card | A measure over time, as a line or an area | card, select, chart | Dashboard, Report | P1 | Done |
| `bar-chart-card` | Bar chart card | A measure compared across categories | card, select, chart | Dashboard, Report | P1 | Done |
| `share-chart-card` | Share chart card | Parts of a whole, as a ring | card, chart | Dashboard | P2 | Planned |
| `progress-card` | Progress card | How far along something is toward a target | card, badge, progress | Dashboard, Getting started | P1 | Planned |
| `ranked-list` | Ranked list | The top items by a measure, with a bar for each | card, table, progress | Dashboard | P2 | Done |
| `dashboard-filters` | Dashboard filter bar | Date range and segment choices that drive every chart on a page | select, button, calendar, popover | Dashboard, Report | P1 | Building |
| `dashboard-grid` | Dashboard grid | The layout that arranges cards in rows of two, three or four | card | Dashboard | P0 | Done |
| `funnel-steps` | Funnel steps | Counts at each stage and the drop between them | card, badge, chart | Dashboard, Report | P2 | Planned |
| `activity-heatmap` | Activity heatmap | A grid of days shaded by how much happened | card, tooltip | Dashboard | P2 | Planned |
| `insight-toggles` | Insight toggles | Switches that turn parts of a page on and off, kept in the address so a view can be shared | switch | Dashboard, Record detail | P1 | Done |

### Search & filtering

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `search-bar` | Search bar | A search box with a result count and a clear button | input, button, input-group | List, Card index, Search results | P0 | Building |
| `filter-chips` | Filter chips | The filters in use, each removable, with a clear-all | badge, button | List, Card index | P1 | Planned |
| `facet-panel` | Facet panel | A side panel of filter groups with counts | checkbox, collapsible, label, scroll-area | Search results, Card index | P2 | Planned |
| `saved-views` | Saved views | Named combinations of filters and columns, as tabs | tabs, dropdown-menu | List | P2 | Planned |
| `search-results` | Search results list | Results of mixed kinds, grouped, with the match highlighted | badge, separator, item | Search results | P1 | Planned |
| `no-results` | No-results state | Says nothing matched and offers to clear the filters | empty, button | List, Search results | P0 | Done |
| `sort-menu` | Sort menu | Choose what a list is ordered by | dropdown-menu, button | Card index, Search results | P0 | Planned |
| `model-filters` | Model filters | Put models to work as filters: hold each model's score to a level, any number at once, kept in the address | card, button-group, button | Report, Dashboard | P1 | Done |
| `query-statement` | Query statement | The query a screen has formed, written out for reading, with facts about how it ran | card | Report | P1 | Done |

### Workflow & status

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `board` | Board | Records as cards in columns by status | card, badge, avatar, scroll-area | Board | P1 | Planned |
| `activity-feed` | Activity feed | What happened to a record or a workspace, newest first | avatar, separator, badge, item | Record detail, Home | P1 | Done |
| `approval-panel` | Approval panel | Approve or send back, with a required note | card, button, textarea, dialog | Review and approval | P1 | Planned |
| `status-stepper` | Status stepper | Where a record is on its path, such as draft, in review, live | badge, separator | Record detail, Review and approval | P1 | Planned |
| `task-checklist` | Task checklist | Things to do on a record, ticked off as they are done | checkbox, label, progress | Record detail | P2 | Planned |
| `upcoming-list` | Upcoming list | What is scheduled next, grouped by day | badge, separator, item | Schedule, Home | P1 | Planned |
| `month-calendar` | Month calendar | Records laid out on a month grid | card, badge, button, calendar | Schedule | P2 | Planned |
| `change-summary` | Change summary card | One pending change: what, who, when and its state | card, badge, avatar | Review and approval | P2 | Planned |
| `audit-log` | Audit log | Every change, who made it and when, with filters | table, badge, select | Audit | P1 | Planned |
| `comment-thread` | Comment thread | Comments and replies on a record | avatar, textarea, button | Record detail, Review and approval | P1 | Planned |
| `assignee-picker` | Assignee picker | Find a person and assign them | avatar, combobox | Record detail, Board | P2 | Planned |

### Feedback & states

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `empty-state` | Empty state | Says there is nothing here yet and what to do first | empty, button | Every page | P0 | Done |
| `loading-skeletons` | Loading skeletons | Grey placeholders shaped like the table, card or detail that is loading | skeleton | Every page | P0 | Building |
| `error-state` | Error state | Says something went wrong, in plain words, with a way to retry | alert, empty, button | Every page | P0 | Planned |
| `not-found` | Not-found page | Says no page lives at this address and links home | empty, button | Error pages | P0 | Done |
| `permission-denied` | Permission denied | Says this role cannot see the screen | empty | Error pages | P0 | Done |
| `not-built` | Not-built placeholder | Holds a screen's place in the navigation before it exists | empty | Any page | P0 | Done |
| `toasts` | Toasts | Short confirmations that appear and leave on their own | button, toast | Every page | P0 | Done |
| `callout` | Callout | A boxed note inside a page: information, warning or error | alert | Every page | P0 | Done |
| `page-banner` | Page banner | A notice across the top of a page, with an action | alert, button | Every page | P1 | Planned |
| `partner-down` | Partner-down notice | Says a connected system is slow or unavailable and what still works | alert, badge | List, Record detail | P1 | Planned |
| `progress-indicator` | Progress indicator | Shows a long task is running and how far it has got | card, progress, spinner | Wizard, Media library | P2 | Planned |
| `success-panel` | Success panel | Confirms a finished task and offers what to do next | card, button | Wizard | P2 | Planned |

### Settings & admin

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `settings-section` | Settings section | One group of settings in a card, with its own save | card, field, button | Settings | P1 | Planned |
| `users-table` | Users table | People, their roles and status, with a role selector | table, select, badge, avatar | Users and roles | P1 | Planned |
| `invite-user` | Invite user dialog | Add a person by email and choose their role | dialog, field, input, select | Users and roles | P2 | Planned |
| `permissions-matrix` | Permissions matrix | Roles across the top, areas down the side, access in each cell | table, badge | Users and roles | P1 | Planned |
| `appearance-settings` | Appearance settings | Choose light, dark or system theme | card, label, radio-group | Settings | P2 | Planned |
| `connections-list` | Connections list | Connected systems with their state and an on/off control | card, badge, button, switch | Connections | P1 | Planned |
| `access-keys` | Access keys table | Keys with when they were made and last used, and a revoke action | table, button, badge, alert-dialog | Settings | P2 | Planned |
| `danger-zone` | Danger zone | Destructive actions set apart, each behind a confirmation | card, button, alert-dialog | Settings | P2 | Planned |
| `usage-summary` | Usage summary | What has been used against a limit | card, badge, progress | Settings | P2 | Planned |
| `notification-prefs` | Notification preferences | Which notices a person gets, and where | table, label, switch | Settings, Profile | P2 | Planned |

### Content & media

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `content-card` | Content card | A piece of content with its picture, title, status and date | card, badge, aspect-ratio | Card index, Media library | P1 | Planned |
| `media-grid` | Media grid | Pictures and files as thumbnails, selectable | card, checkbox, aspect-ratio | Media library | P2 | Planned |
| `image-viewer` | Image viewer | One picture enlarged, with next and previous | dialog, button | Media library | P2 | Planned |
| `reading-layout` | Reading layout | Long-form text at a comfortable width with clear headings | separator | Record detail | P2 | Planned |
| `editor-preview` | Editor with preview | A form on one side and a live preview on the other | field, tabs, card, resizable | Content editor | P1 | Planned |
| `attachment-list` | Attachment list | Files on a record, with size, type and a remove action | button, badge, item | Record detail, Form | P2 | Planned |
| `carousel` | Carousel | A row of cards or pictures that scrolls sideways | card, button, carousel | Home, Record detail | P2 | Planned |
| `code-sample` | Code sample | A block of code or data with a copy button | button, code-block | Record detail, Connections | P2 | Planned |

### AI & assistants

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `chat-thread` | Chat thread | A conversation of messages from a person and an assistant | avatar, message, message-scroller, bubble | Assistant | P1 | Planned |
| `prompt-composer` | Prompt composer | Where a person types a request, with send and attach | textarea, button, input-group, attachment | Assistant | P1 | Planned |
| `suggested-prompts` | Suggested prompts | Example requests a person can pick to start | button, badge | Assistant, Home | P1 | Done |
| `answer-card` | Answer card | A generated answer with the sources it drew on | card, badge, collapsible | Assistant, Search results | P1 | Planned |
| `chat-canvas` | Chat and canvas | Conversation on one side and the thing being made on the other | card, tabs, resizable | Assistant | P1 | Planned |
| `working-indicator` | Working indicator | Shows the assistant is working, and on what | skeleton, spinner | Assistant | P2 | Planned |
| `answer-feedback` | Answer feedback | Rate an answer and say why | button, textarea, toggle-group | Assistant | P2 | Planned |
| `run-trace` | Run trace | The steps an agent took, each one expandable | collapsible, badge, trace | Assistant, Audit | P2 | Planned |
| `clarifying-questions` | Clarifying questions | A few choices the assistant asks before it starts | card, button, questionnaire | Assistant | P2 | Planned |

### Onboarding & help

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `getting-started` | Getting-started checklist | First tasks for a new user, with progress | card, checkbox, button, progress | Getting started, Home | P1 | Planned |
| `feature-callout` | Feature callout | Points at one control and explains it once | button, popover | Any page | P2 | Planned |
| `first-run` | First-run starter | What an empty workspace shows: create, import or load samples | empty, button, card | Home, List | P1 | Planned |
| `help-panel` | Help panel | Questions and answers in a side panel | sheet, input, accordion | Every page | P2 | Planned |
| `shortcut-list` | Shortcut list | The keyboard shortcuts, in a dialog | dialog, table, kbd | Every page | P2 | Planned |
| `whats-new` | What's new list | Recent changes to the product, dated | badge, separator, item | Home | P2 | Planned |

### Public pages (optional)

| ID | Module | What it does | Built from | Used in pages | Priority | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `hero` | Hero | The opening statement of a public page, with one main action | button, badge | Landing | P2 | Planned |
| `feature-grid` | Feature grid | What the product does, as a grid of short points | card | Landing | P2 | Planned |
| `plan-comparison` | Plan comparison | Plans side by side with what each includes | card, badge, button | Landing | P2 | Planned |
| `public-faq` | Questions and answers | Common questions that open to show the answer | separator, accordion | Landing | P2 | Planned |
| `cta-band` | Call-to-action band | A closing strip with one sentence and one button | button | Landing | P2 | Planned |
| `site-chrome` | Site header and footer | Top navigation and closing links for public pages | button, separator, navigation-menu | Landing | P2 | Planned |
| `quote-block` | Quote block | A short quotation with who said it | card, avatar | Landing | P2 | Planned |
| `contact-form` | Contact form | Name, email and message, with a confirmation | field, input, textarea, button | Landing | P2 | Planned |

## Pages

Each page is an arrangement of modules for one job. Copy a `Done` or `Building` one before starting from nothing.

| ID | Page | What it is for | Modules it is built from | Status |
| --- | --- | --- | --- | --- |
| `sign-in` | Sign-in | Where a person signs in | Sign-in form, Single sign-on buttons, One-time code | Done |
| `home` | Home | The first screen after sign-in: who you are, the headline numbers and what you can reach | Page header, Callout, Stat row, Card grid, Activity feed, First-run starter, Suggested prompts | Building |
| `list` | List | Find and act on many records | Page header, Table toolbar, Data table, Sortable column header, Row selection, Row actions menu, Bulk action bar, Card grid, Pagination bar, Table states, Detail drawer | Building |
| `card-index` | Card index | Browse records by how they look | Page header, Search bar, Filter chips, Sort menu, Card grid, Content card, Pagination bar, No-results state | Planned |
| `record-detail` | Record detail | Everything about one record | Record header, Insight toggles, Stat row, Ranked list, Description list, Section tabs, Properties panel, Related records, Activity feed, Comment thread, Record footer | Building |
| `list-detail` | List and detail | A list on one side and the chosen record on the other | Item list, Search bar, Record header, Description list | Planned |
| `form` | Form | Create or edit one record | Page header, Form section, Validation summary, Form actions bar, Confirm dialog | Planned |
| `wizard-page` | Wizard | A long task in steps | Step indicator, Wizard, Option cards, Validation summary, Success panel | Planned |
| `dashboard` | Dashboard | The numbers at a glance, with insights that switch on and off | Page header, Dashboard filter bar, Insight toggles, Stat row, Dashboard grid, Line chart card, Bar chart card, Ranked list | Building |
| `report` | Report | One question answered with charts and the rows behind them | Page header, Suggested prompts, Dashboard filter bar, Model filters, Query statement, Stat row, Line chart card, Bar chart card, Data table, Date range field, Comparison table | Building |
| `board-page` | Board | Work moving through stages | Page header, Filter chips, Board, Detail drawer, Avatar stack | Planned |
| `schedule` | Schedule | What happens when | Page header, Month calendar, Upcoming list, Detail drawer | Planned |
| `review` | Review and approval | Check a change and decide on it | Change summary card, Diff view, Preview pane, Approval panel, Comment thread, Status stepper | Planned |
| `settings` | Settings | Preferences, in sections | Secondary nav, Settings section, Setting toggle row, Appearance settings, Danger zone | Planned |
| `users-roles` | Users and roles | Who has access and what they can do | Users table, Invite user dialog, Permissions matrix | Planned |
| `audit` | Audit | Who changed what, and when | Page header, Table toolbar, Audit log, Expandable row, Version history | Planned |
| `search-results-page` | Search results | Everything that matches, across kinds of record | Search bar, Facet panel, Search results list, Answer card, Pagination bar, No-results state | Planned |
| `content-editor` | Content editor | Write content and see it as it will appear | Record header, Editor with preview, Rich text field, Preview pane, Form actions bar, Version history | Planned |
| `media-library` | Media library | Pictures and files in one place | Page header, Search bar, Media grid, File upload, Image viewer | Planned |
| `assistant` | Assistant | Ask in plain words and get an answer or a draft | Chat thread, Prompt composer, Suggested prompts, Answer card, Chat and canvas, Working indicator | Planned |
| `getting-started-page` | Getting started | First steps for a new user | Getting-started checklist, Progress card, Option cards, First-run starter | Planned |
| `connections` | Connections | The systems this app talks to, and their state | Page header, Connections list, Partner-down notice, Code sample | Planned |
| `profile` | Profile | The signed-in person's own details | Profile form, Notification preferences, Description list | Planned |
| `error-pages` | Error pages | Not found, not allowed, and something went wrong | Not-found page, Permission denied, Error state | Building |
| `account-recovery` | Sign-up and password reset | Create an account, or get back into one | Sign-up form, Password reset, Signed-out notice | Planned |
| `landing` | Landing (optional) | A public page that explains the product | Site header and footer, Hero, Feature grid, Plan comparison, Questions and answers, Call-to-action band | Planned |

Pages in the repo to copy, all under `apps/web/src/app/(app)/app/(shell)/`:

| Template | Example | What it shows |
| --- | --- | --- |
| `list` | `items/page.tsx` | The plain list: search, filters, sorting, pages, rows per page. It has no place in the sidebar: open it at `/app/items` |
| `list` | `members/(list)/page.tsx` | The full list: all of the above, plus row selection, a bulk action, row actions, and a table or cards view |
| `dashboard` | `insights/page.tsx` | Filters, insight switches, a stat row, two bar charts, a line chart and a ranked list |
| `dashboard` | `activity/page.tsx` | A period and a segment, switches for the kinds of event, a stat row, two charts, and a paged activity feed |
| `report` | `explore/page.tsx` | A query workbench over a large set of rows: suggested questions, a builder, model filters, the query written out, the answer as a chart and a table, and sample rows |
| `record-detail` | `members/[id]/page.tsx` | A record header, switches for its parts, a stat row, a ranked list and a description list |
| `home` | `page.tsx` | A callout, a stat row and a card for each screen the role can reach |

shadcn's open-source blocks are a fair starting arrangement for `sign-in` (login-03, login-04).
