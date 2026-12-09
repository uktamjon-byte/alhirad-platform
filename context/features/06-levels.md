# 06. Levels

## Purpose

Staff manage the language levels that themes, tasks, and groups will later be organized by: view, create, edit, and delete them ([product-overview.md](../../product-overview.md) §B.7, Confirmed: "full CRUD", with initial levels possibly seeded at deployment). This phase builds the complete frontend against an in-memory mock, with no backend. It is the second list page, built on the [Library](./05-library.md) patterns and [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards). **Written and implemented 2026-12-04; awaiting review.** The data model below is interim until the user confirms it.

## Scope and requirements

### Data model (interim)

The fields are not defined in the product documents; these are an **interim view model**, not an API contract (see Dependencies).

| Field | Rules | Example |
|---|---|---|
| `code` | Required, at most 10 characters, unique (ignoring case and surrounding spaces) | `A1` |
| `name` | Required, at most 100 characters. **Never translated** (user decision, 2026-12-04): one English name, shown as entered in every interface language | Beginner |
| `description` | Optional, at most 500 characters. **Translated** into the interface languages (user decision, 2026-12-04); how is still open, see Dependencies. *For now:* a single text, shown as entered | Can understand and use familiar everyday expressions… |
| `order` | Required whole number from 1 to 999; the level's place in the progression. Not unique | `1` |
| `updatedAt` | Set by the service on create and save | — |

### Page: `/levels`

- **Page header:** **Levels** with its breadcrumb, and one primary action, **Add level** (`ti-plus`), replacing the stub in `admin-shell.mock.ts`.
- **One card** (B8) holds the toolbar, the table, and the paginator.
- **Toolbar:** search only, on code and name, as you type with a 300 ms debounce. No filters and no sort select: there is nothing to filter by, and the column headers sort.
- **Table** (`p-table`, lazy, rows tracked by id):

  | Column | Content | Align | Sortable |
  |---|---|---|---|
  | Order | The number, tabular; hidden below `sm`, where the code badge already shows the order | End | Yes (default, ascending) |
  | Level | Code in a `bg-label-primary` badge, then the name (heading color, weight 500) | Start | By name |
  | Description | Muted text clamped to two lines, with the full text in `title`; "—" when empty. Its own column, not under the name (user, 2026-12-07); hidden below `md`, where it would be squeezed (no sideways scroll, B8, user 2026-12-09) | Start | — |
  | Updated | Localized date, with date and time in `title`; hidden below `md` | Start | Yes |
  | Actions | Two icon buttons with tooltips: `ti-pencil` Edit, then `ti-trash` Delete (`.btn-icon-danger`). No overflow menu (B8, decided 2026-12-04) | End | — |

- **Paginator:** `p-paginator` with the range text, rows per page **10, 25, 50** (B9).
- **URL state:** search (`q`), sort, page, and page size, through `shared/list/list-params.ts`. Defaults are left out. Search, sort, and page size go back to page 1 and replace the history entry; page changes push one.

### Create and edit

- **A modal** under [B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page): four fields in one section, no rich content, no URL needed. Default size, `centered`, `backdrop: 'static'`.
- **One dialog for both:** titled "Add level" or "Edit level"; primary button **Create** or **Save**.
- **Fields,** in order: Code and Order side by side (`col-md-6`), Name, Description (a 3-row textarea). New levels start with Order set to one past the highest existing order.
- **Validation** follows B6: errors after blur or a submit attempt, Save always enabled, the first invalid field focused.
- **Duplicate code:** the service rejects it, and the dialog shows "A level with this code already exists" on the Code field.
- **Saving** follows B3: busy button, footer and close disabled, other failures in an alert at the top of the form.
- **Closing a dirty form** by Cancel, the close button, or `Esc` asks `confirmDiscard()`.
- **Success:** the modal closes, the list reloads, and a toast says "Level “*A1 · Beginner*” created" or "… saved".

### Delete

- From the row's Delete button, through `ConfirmDialog`, danger tone: "Delete “*A1 · Beginner*”?", with "This level will be removed permanently."
- The delete runs as the dialog's `action` (busy and inline error from B4). Success shows a toast, moves focus to the results card, and steps back a page if the current one is now empty.

### States

Every state follows [B7](./01-design-system.md#b7-common-ui-states):

| State | What shows |
|---|---|
| First load | Spinner |
| Refresh | Dimmed table, `aria-busy` |
| Empty | `ti-stairs-up`, "No levels yet", and an **Add level** action |
| No results | `ti-search`, and **Clear search** |
| Error | Error variant with **Try again** |

A visually hidden live region announces the result count after each search, with plural keys.

### Mock data and the service boundary

- `LevelsService`, in the feature folder and provided on the feature route, is the only code that touches the data. Method shapes mirror a paged backend, so moving to HTTP changes only this file:

  ```ts
  list(query): Promise<{ items; total }>
  create(changes): Promise<Level>
  update(id, changes): Promise<Level>
  remove(id): Promise<void>
  nextOrder(): number
  ```

- Latency of 300–600 ms per call, so the states are visible. For review only, the search text `error` makes `list` fail.
- **Seed data, mock only:** six levels shaped like CEFR (A1 Beginner … C2 Proficiency) with short descriptions in English. Data entered by users isn't translated. The real initial levels are an open question.

## Technical constraints

- **Folders**, following [code-standards.md](../code-standards.md#project-file-and-folder-organization) and mirroring the Library: `admin/features/levels/` with `levels.routes.ts` (lazy, claimed in `featureRoutes`), `pages/levels-page/`, `components/` (toolbar, table, row actions, level dialog), and `data/` (models, URL state, mock, service).
- **State:** signals in `LevelsPage`, with the URL as the source of the query state.
- **Modals** pass `injector: inject(Injector)`; forms are typed Reactive Forms with `app-form-field`.
- **Dates and counts** go through `core/i18n/intl-format.ts`.
- **Icons:** `ti-plus`, `ti-pencil`, `ti-trash`, `ti-dots-vertical`, `ti-search`, `ti-refresh`, `ti-stairs-up`, all already in the subset.
- **Text:** a `levels` key group in all four languages. `admin.actions.addLevel` is reused for the header and empty-state action.
- **Clean-up:** remove the `levels` entry from `mockPageActions`.
- **Bundle:** everything in the lazy `levels` chunk. No new dependencies and no new PrimeNG components.

## Out of scope

- Linking levels to themes, tasks, lessons, groups, or students, and showing usage counts (relationships are a TODO in §B.7).
- Blocking or cascading a delete when a level is in use.
- Drag-and-drop reordering; order is edited as a number.
- Bulk actions, a detail page, and permission-based hiding of actions.

## Acceptance criteria

- `/levels` renders the header, toolbar, table, and paginator in light and dark, at 320, 768, and 1280px, with no page overflow, in all four languages.
- Search, column sort (Order, Level, Updated, by mouse and keyboard with `aria-sort`), page, and page size combine correctly, survive a reload, and work with Back.
- Add level creates a level that appears in the list; Edit saves changes; both validate per the table above, reject a duplicate code on the Code field, show busy states, ask before discarding a dirty form, and toast on success.
- Delete confirms, shows the busy state, toasts, keeps focus on the results card, and steps back from an emptied last page.
- Loading, refresh, empty (reached by deleting all six), no-results, and error states show.
- `npm run build` passes under budget, with `icons:check` and `i18n:check`.
- `progress-tracker.md` is updated, and the open questions below are indexed there.

## Dependencies

- **Needs:** Part B (done) and the Library's list patterns (done).
- **Open questions:** each has an interim, so none blocks the build.
  - **Level fields:** not decided yet (user, 2026-12-04). *Interim:* the data model above.
  - **Initial levels** seeded at deployment, and whether they follow CEFR. *Interim:* the six CEFR-shaped mock levels.
  - **Relationships, and deleting a level in use:** deleting a level that themes, tasks, groups, or other models use needs its own logic, which the backend hasn't decided yet (user, 2026-12-04). *Interim:* delete always succeeds.
  - **Who may create, edit, and delete levels:** permissions not decided yet (user, 2026-12-04). *Interim:* the mock user sees every action.
  - **How descriptions are translated:** decided that they are translated and names are not (2026-12-04). Still open: who writes each language (staff by hand, or AI), which languages are required, and what shows when one is missing. The user deferred this on 2026-12-04. *Interim:* a single description, shown as entered.
  - **The backend contract.** `LevelsService` is the only integration point.
- **Unblocks:** a level picker for Themes, Tasks, and Groups.
