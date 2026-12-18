# 01. Design System

## Purpose

Implement the global design foundation defined in [ui-context.md](../ui-context.md), so the admin shell and every later feature share one consistent system. This is current-phase scope ([product-scope.md](../../product-scope.md) §1).

- **Part A, foundation:** tokens, fonts, icons, and soft primitives. **Implemented 2026-11-05.**
- **Part B, application-wide UI standards:** buttons, action loading, modals, toasts, forms, common states, table conventions, pagination, and create/edit flows. **Approved and implemented 2026-12-02**, ahead of their first consumer at the user's request. Library is the first feature to use them. The conventions in B2–B10 are the reference for every feature. [ui-context.md](../ui-context.md#application-wide-ui-standards) links here instead of repeating them.

## Scope and requirements

### Part A — Foundation (implemented)

1. **Build foundation:** Bootstrap from Sass, the `$localize` polyfill, and PrimeNG `20.4.0`, as set out in [architecture.md](../architecture.md#styling-and-build-decisions).
2. **Tokens** for light and dark modes, **fonts**, the **icon pipeline**, and the **global primitives** `bg-label-*`, `btn-label-*`, `.avatar`, and `.btn-icon`.
3. The temporary reference page was removed on 2026-11-09. Design is reviewed in the shell and feature pages.

### Part B — Application-wide UI standards

#### B1. Ownership: three layers

| Layer | What lives here | Rule |
|---|---|---|
| **Global components and services** (`shared/ui/`) | Confirm dialog, toasts, empty/error state, form field | Presentation only. They take text keys and return user choices. They never fetch data or know any feature. |
| **Shared conventions** (`styles/components/` plus this spec) | Button, table, form, modal, and pagination markup and CSS | Plain Bootstrap or ng-bootstrap markup, plus global CSS where Bootstrap falls short. No Angular wrapper. |
| **Feature implementations** (`features/<name>/`) | Tables, columns, rows, filters, sorting, pagination state, data services, mock data, create/edit modals and pages, business actions | Each feature owns these. No feature state or behavior moves into a global service. |

- Nothing is extracted to `shared/` until at least two features need the *same* presentation, and the extraction contains no feature logic.
- A global service may hold UI state only, such as the visible toasts. It never caches or shares feature data.
- Each global piece is built with its first consumer, as already set out in the [shared component inventory](../ui-context.md#shared-component-inventory).

#### B2. Buttons

| Variant | Class | Use |
|---|---|---|
| Primary | `.btn-primary` | The single main action of a page, modal, or form |
| Secondary | `.btn-label-secondary` | Cancel, Back, and secondary actions |
| Destructive | `.btn-danger` | Only inside a confirmation that asks for a destructive action. In menus, Delete is a `.text-danger-emphasis` menu item. As a row icon button it is `.btn-icon-danger` (B8) |
| Tertiary | `.btn-link` | Low-emphasis inline actions, such as "Clear filters" |
| Icon only | `.btn-icon` (2.5rem), `.btn-icon.btn-icon-sm` (2rem, new) | Toolbars and table rows. Needs an `aria-label` and a tooltip with the same text |

- **Sizes:** default everywhere. `.btn-sm` is used only inside table rows and dense toolbars. `.btn-lg` is not used.
- **Icon and label:** the icon comes first (`me-1`), and labels stay visible at all widths.
- **Disabled:** use the native `disabled` attribute, never only a class. Disable a button only when its action can't run, such as while it is busy or when nothing is selected. Never disable Save to show validation; see B6.
- **No permission:** hide the action. Hiding is a convenience and not access control ([architecture.md](../architecture.md#storage-model-authentication-and-access-control)).

#### B3. Action loading (Create, Save, Delete, Upload, …)

A markup convention, with no directive or component:

- While the request runs, the button is `disabled` and has `aria-busy="true"`. A `spinner-border spinner-border-sm` replaces its icon, and the label stays, so the width doesn't jump.
- Every control that could start a second submission is disabled too: the other buttons in the same modal or form footer, and the modal close button.
- The feature tracks busy state in its own signal (`saving = signal(false)`).
- **Success:** a modal closes, a page navigates back, and a toast confirms (B5).
- **Failure:** the form stays open with its values. Field errors show inline, and other errors show as an alert at the top of the form, not as a toast, so they stay next to what failed.
- **Row actions** such as Delete show the spinner in the confirm dialog's confirm button (B4), not in the row.

#### B4. Modal system (`NgbModal`)

**Global: `ConfirmDialog` service** in `shared/ui/confirm-dialog/`, a thin wrapper over `NgbModal`:

```ts
confirm(options: {
  title: string; message: string; messageParams?: Record<string, unknown>;
  confirmLabel: string; tone?: 'primary' | 'danger';
  action?: () => Promise<void>;   // runs with the busy state from B3; the dialog closes on success, shows the error inline on failure
}): Promise<boolean>
```

- It covers **confirmations** (delete, discard changes) and **alerts**, which have one button: `alert({ title, message })`.
- All text is translation keys. Names in the message, such as a book title, are parameters and are never translated.
- Destructive confirmations use the `danger` tone, the `ti-alert-triangle` icon in a `bg-label-danger` circle, and a title in the form "Delete *Name*?". Focus starts on **Cancel** in every confirmation, and on **OK** in an alert.
- While `action` runs, `Esc`, the backdrop, and every button are blocked. If it fails, the dialog shows `common.errors.actionFailed` inline and stays open.
- `confirmDiscard()` is the ready-made "Discard changes?" confirmation for dirty forms.
- `confirm()` resolves only after the modal is gone and NgbModal has restored focus. A caller whose trigger no longer exists (a deleted row) can then move focus itself, and its move comes last.
- **Injector rule:** `NgbModal` creates content with the root injector, where Transloco doesn't exist, which gives a blank render with `NG0201`. So `ConfirmDialog` is provided on the interface route (`providers` in `admin.routes.ts`) and passes that injector. A feature opening its own modal must pass `injector: inject(Injector)` from its component.

**Convention: form modals.** Each feature writes its own modal component and opens it with `NgbModal.open()` directly. There is no shared form-modal wrapper.

- Markup: `.modal-header` with the `h2.h5` title and a close button, `.modal-body` with the form, and `.modal-footer` with Cancel and then the primary action, aligned to the end.
- Options: `centered: true`. The size is the default (500px) for one column and `size: 'lg'` for two-column fields. Never use `sm`, because translated text doesn't fit.
- `backdrop: 'static'` for forms, so a stray click never loses input. `Esc` and the close button ask "Discard changes?" through `ConfirmDialog` if the form is dirty: pass `beforeDismiss: () => ref.componentInstance.canClose()` to `NgbModal.open()`, and have the modal's own Close and Cancel call `activeModal.dismiss()`, so every path asks. The upload dialog is the reference.
- The modal resolves with the saved entity. The feature then updates its own list and shows the toast.

#### B5. Toasts

**Global: a `Toasts` service** (`providedIn: 'root'`, a signal of the visible toasts) and an **`app-toast-host`** rendered once in `AdminLayout`. Both live in `shared/ui/toasts/`. Each toast is plain Bootstrap `.toast` markup, not `NgbToast`, because `NgbToast` marks every toast `role="alert"` and can't pause its timer.

```ts
success(key, params?)  error(key, params?)  warning(key, params?)  info(key, params?)
```

| Type | Icon | Style | Auto-dismiss | Announced |
|---|---|---|---|---|
| Success | `ti-circle-check` | `bg-label-success` icon on paper | 5 s | Polite, through the host's `aria-live="polite"` |
| Info | `ti-info-circle` | `bg-label-info` | 5 s | Polite |
| Warning | `ti-alert-triangle` | `bg-label-warning` | No | `role="alert"` |
| Error | `ti-alert-circle` | `bg-label-danger` | No | `role="alert"` |

- Placement: bottom end, full width below `sm`, with a `1rem` gutter. At most three are visible, and the oldest goes first. Hovering or focusing a toast pauses its timer, and leaving restarts it in full.
- Every toast has a close button. Toasts don't take focus and don't carry actions such as Undo.
- Toasts are for feedback **after** something finishes, such as saved, deleted, or uploaded. Errors inside a form show inside the form (B3).

#### B6. Forms

- **Technology:** typed Reactive Forms (`FormGroup<…>`, `nonNullable`). Approved 2026-12-02.
- **Global: `app-form-field`** (`shared/ui/form-field/`) wraps one projected input, textarea, or select. It renders the label, the first error, and help text, and wires up `for`/`id` (it keeps an existing `id`), `aria-describedby`, `aria-invalid`, and `.is-invalid`. Built-in messages cover `required`, `email`, `minlength`, `maxlength`, `min`, and `max`, with `forms.errors.invalid` as the fallback. A feature names messages for its own validators through `[errors]="{ uniqueTitle: 'library.errors.titleTaken' }"`. Checkboxes and radios use Bootstrap's `form-check` markup instead.
- **Layout:** one column, label above the control, `mb-3` between fields. A pair of short fields shares a `.row.g-3` with `col-md-6`. Related groups of fields go under an `h3.h6` section heading.
- **Required fields:** `app-form-field` shows a `*` with `aria-hidden` when the control has `Validators.required`. Screen readers get the required state from the control itself, so features also set the `required` attribute.
- **Validation timing:** errors show after a field loses focus or after a submit attempt. **Save is always enabled.** An invalid submit marks every field touched, focuses the first invalid field, and sends nothing.
- **Server errors:** map them to a field when possible, otherwise show an `.alert.alert-danger` at the top of the form with an icon. Never send them to a toast.
- **Actions:** at the bottom, aligned to the end: Cancel (`btn-label-secondary`), then the primary action. `gap-2`, and they wrap on narrow screens.
- **Surfaces:** controls keep Bootstrap's default background until the open item in [ui-context.md → Open items](../ui-context.md#open-items) is decided.

#### B7. Common UI states

Every data view defines all of these. Status is never shown by color alone.

| State | Presentation |
|---|---|
| **Loading (first)** | A centered `spinner-border text-primary` in the card body, with visually hidden "Loading…" text, and `aria-busy="true"` on the region. Bootstrap's `placeholders` (skeletons) stay out of the build until a feature asks. |
| **Loading (refresh)** | Keep the current rows, dim the body (`opacity-50`), set `aria-busy`, and disable pagination. No full spinner. |
| **Empty** | Global **`app-empty-state`**: `bg-label-secondary` icon circle, `h2.h6` title, muted message, and an optional primary action in a slot. |
| **No results** | `app-empty-state` with `ti-search`, "No results match your filters", and a **Clear filters** `btn-link`. It differs from Empty, which offers the create action. |
| **Error** | `app-empty-state` in its error variant: `bg-label-danger` icon, a message, and a **Try again** `btn-label-secondary`. The feature handles the retry. |
| **Success** | A toast (B5). There is no success state inside the page. |
| **Disabled** | Native `disabled`, see B2. |

`app-empty-state` takes `icon`, `title`, and `message` keys, plus a `variant` of `empty` or `error`. It has no feature logic.

#### B8. Tables — shared conventions, feature-owned implementation

**Tables are PrimeNG `p-table`** (decided 2026-12-03, by user decision, superseding the Bootstrap `.table` and hand-written pagination of 2026-12-02). There is still no app-wide grid wrapper. Each feature uses `p-table` in lazy mode and owns its data, columns, row actions, filters, sort, page, and fetching. The theme comes from `shared/primeng/app-preset.ts`, the extra look from `styles/components/_table.scss`, and the URL helpers from `shared/list/list-params.ts`. The coding rules are in [code-standards.md](../code-standards.md#angular-specific-development-conventions).

**Structure:** a card holds three parts:

1. **Toolbar** (`.card-body`, `d-flex flex-wrap gap-3`): search input (`ti-search` start icon, filters as you type with a 300 ms debounce) and filter selects at the start; bulk actions or the view toggle at the end.
2. **Table:** `p-table` with `[rowHover]="true"` and `[scrollable]="true"`. The scroll container is only a safety net: the table is built never to scroll sideways (see Small screens below).
3. **Footer** (`.card-body`, with no border of its own, because the last row's border separates it): the range text and pagination (B9).

**Visual rules** (preset tokens, plus `_table.scss` for what tokens can't express):

- Header: `--bs-heading-color`, `0.8125rem` uppercase, weight 500, letter spacing `0.02em`, top and bottom border. No wrapping from `md` up; below `md`, long headers (Russian, Tajik) wrap.
- Cells: `0.75rem` vertical and `1rem` horizontal padding, with `1.5rem` on the first and last cells to line up with the card. Row borders are `--bs-border-color`, the background is paper, and the hover tint is `--bs-secondary-bg-subtle`.
- Helper classes: `.table-actions` for the narrow, end-aligned actions column, and `.text-tabular` for numbers.
- Alignment: text at the start, numbers and file sizes at the end with `tabular-nums`, status and format badges at the start, actions at the end.
- Primary column: avatar or file-type icon, then the name (`--bs-heading-color`, weight 500, a link if a detail exists), with muted secondary text below it.
- **Descriptions get their own column** (decided 2026-12-07 by the user, on Levels and Themes): a "Description" column after the name, in muted text clamped to two lines, with the full text in `title`. Don't put a description under the name.
- Status: `.badge.bg-label-*` with a text label.
- Dates: `Intl` per the [localization rules](../code-standards.md#localization), with the full date and time in a `title`.

**Sorting:**

- `pSortableColumn` with `p-sortIcon`. PrimeNG sets `aria-sort` and handles Enter and Space. The table reports `(onSort)`, and the feature maps the field and order to its own sort type.
- One column is sorted at a time. A click toggles ascending and descending, and the feature's Sort select can return to the default.
- Changing the sort, search, or filters returns to page 1.

**Row actions:**

- At most two common actions show as `.btn-icon.btn-icon-sm`, each with a tooltip. Everything else goes in an overflow `ngbDropdown`: the trigger is `ti-dots-vertical` with an `aria-label` that names the row ("Actions for *Name*"), and the menu uses `container="body"` so the table's scroll can't clip it.
- **Only Edit and Delete:** show both as icon buttons (`ti-pencil`, then `ti-trash` with `.btn-icon-danger`), with no overflow menu and no action repeated in a menu. Decided 2026-12-04 by the user on the Levels table: a row with two actions has room for both.
- **Exception, Roles:** a row may show three icons, `ti-key` Edit permissions first, then Edit and Delete. Decided 2026-12-17 by the user, because assigning permissions was hard to find behind the role page.
- Delete is the last menu item, after a divider, in `.text-danger-emphasis`. As an icon button it comes last and is `.btn-icon-danger`. Either way it always goes through `ConfirmDialog`.

**Selection (only when a feature's spec asks for bulk actions; the Library decided against it on 2026-12-02 as overengineered):** a first checkbox column. The header checkbox selects the current page and can show a mixed state. The toolbar then swaps its filters for "*N* selected" and the bulk actions.

**Small screens: no sideways scroll** (user, 2026-12-09; first on Groups, then every list page, because horizontal scroll hurt the experience on laptops and phones). Neither the table nor the page scrolls horizontally, from 320px up, in every language:

- No fixed minimum widths on name cells, and no forced single lines on text that can wrap. Long names and file names wrap (`overflow-wrap: anywhere`). A clamped description may keep a readable minimum width, because its column hides before it gets squeezed.
- Columns appear by breakpoint (`d-none d-{bp}-table-cell` on the header and the cell). The primary column and actions always show.
- What a hidden column holds moves under the name in small muted text (`d-{bp}-none`), so nothing is lost on a phone. The exception is a description, which keeps its own column and simply hides (see Descriptions above); the detail page or edit dialog shows it.
- Each feature's spec lists which column appears at which breakpoint.
- A sortable column that hides takes its header sort with it on small screens. Features with a Sort select keep every sort; the others keep sorting by the columns still shown.
- Check with a measurement, not by eye: the table container's `scrollWidth` equals its `clientWidth` at 320–1920px in all four languages.

**States:** B7, shown in one full-width cell (`<td colspan>`) so the header stays in place.

**Toolbar:** `pInputText` in `p-iconfield` for search (with a 300 ms debounce), `p-select` with `showClear` and an "All" placeholder for filters, `p-select` for sort, and `p-selectbutton` for a view switch, with a visually hidden label in its item template, because it passes no `aria-label` to its buttons.

#### B9. Pagination

**Use `p-paginator`** (decided 2026-12-03), with `[first]`, `[rows]`, `[totalRecords]`, and `[rowsPerPageOptions]`, and `(onPageChange)` mapped to the feature's URL state. Each feature keeps `page`, `pageSize`, and `total` itself and does its own fetching. There is no pagination service.

- **Labels:** PrimeNG's paginator labels (first, previous, next, last, page *N*, rows per page) come from `common.pagination.*`, through `providePrimeNgSetup()`. Not `ngb-pagination`, whose labels are compiled English.
- **Range text:** "Showing *1–10* of *57*", in the paginator's `templateLeft`, formatted with `formatNumber`, because PrimeNG's own report template inserts raw numbers.
- The paginator stays visible on a single page, so the range text and rows-per-page stay too.
- **URL state:** list pages keep search, filters, sort, and page in the URL, read with `readOption`, `readPage`, and `readPageSize`, and written through `unlessDefault`, from `shared/list/list-params.ts`. Each feature defines its own state and parameter names; `admin/features/library/data/library-url.ts` is the reference.

#### B10. Create and edit: modal or full page

| Use a **modal** when all of these hold | Use a **full-page route** when any of these holds |
|---|---|
| About 6 fields or fewer, in one section | Several sections, or about 7 fields or more |
| No rich content (editors, previews, AI output) | Rich content, a preview, or AI generation and review |
| No need to link to it or survive a reload | It should have a URL, be bookmarked, or survive a reload |
| Doesn't open other dialogs or lists | Contains its own lists or nested entities |

The deciding feature records its choice in its spec. Delete never gets its own page; it always goes through `ConfirmDialog`.

**Full-page form convention:**

- Routes: `<feature>/new` and `<feature>/:id/edit`, as children of the feature's routes, each with a `title` key and `data.breadcrumb`.
- Header: `app-page-header`, titled "Create *thing*" or "Edit *thing*". The breadcrumb is Dashboard › *Feature* (linked) › Create or Edit. A resolved entity name as the last crumb waits for data-driven breadcrumbs ([architecture.md](../architecture.md#routing-and-interfaces)). The page header has no actions on form pages.
- Body: one card per section (`h2.h5` card title), in a centered column (`col-xl-8`). A single-section form is one card.
- Actions: after the last card, aligned to the end: Cancel (`btn-label-secondary`, back to the list) and the primary action (Create or Save), with the busy state from B3.
- Unsaved changes: leaving a dirty form asks "Discard changes?" through a feature-level `canDeactivate` that calls `ConfirmDialog.confirmDiscard()`. Approved 2026-12-02 as the one exception to "guards decide access only". Built with Themes (2026-12-05): the form page implements `canLeave()`, and `unsavedChangesGuard` calls it. It moved to `shared/guards/` when Groups became the second feature to need it (2026-12-08, B1).
- After saving: navigate to the list (or the detail page, once one exists) and show a success toast.
- Edit loading and errors: B7 inside the page body, with the header still shown.

## Technical constraints

- Part B adds **no dependencies**. It uses Bootstrap, `ng-bootstrap` (`NgbModal`, `NgbDropdown`, `NgbPagination`, `NgbTooltip`), and Angular forms.
- **Bundle:** `shared/ui/` is imported only from lazy routes, so `ng-bootstrap` stays out of the initial bundle. `ConfirmDialog` on the admin route puts `NgbModal` in the `admin-routes` chunk. The global CSS (`_table.scss`, `.btn-icon-sm`, `.avatar-lg`) is in the initial `styles.css`.
- **Tokens** added to `_bootstrap-variables.scss`: `$app-icon-button-size-sm`, `$app-avatar-size-lg`, `$app-table-edge-padding`, `$app-table-th-font-size`, `$app-table-th-letter-spacing`, and `$app-toast-gutter`, plus Bootstrap's own `$table-bg`, `$table-hover-bg`, `$table-cell-padding-y`/`-x`, `$table-th-font-weight`, `$pagination-bg`, and `$pagination-disabled-bg`. The 5-second toast time is a constant in `toast-item.ts`, because it's behavior, not style.
- **Icons:** `ti-alert-circle`, `ti-alert-triangle`, `ti-circle-check`, `ti-inbox`, and `ti-info-circle` were added with the shared pieces. Add the table icons (`ti-dots-vertical`, `ti-arrow-up`, `ti-arrow-down`, `ti-selector`, `ti-search`, `ti-chevron-left`, `ti-refresh`) with the first feature that uses them; all are verified in `@tabler/icons-webfont@3.50.0`.
- **Localization:** shared text is in `common` (`cancel`, `close`, `ok`, `discardChanges.*`, `errors.actionFailed`) and `forms.errors.*`. Add further `common` keys, such as `save`, `loading`, `tryAgain`, `clearFilters`, and pagination text, with their first user, because `i18n:check` rejects unused keys. The existing validation messages avoid plurals ("Minimum length: {{min}} characters."). New counted text follows the `Intl` plural rule in [code-standards.md](../code-standards.md#localization).
- **Accessibility:** modals trap focus and return it to their trigger, confirmations start on Cancel, toasts use live regions, sort state is in `aria-sort`, and icon buttons have labels and tooltips.
- **Zoneless:** toast timers, dialog state, and form-field state are signals. `app-form-field` follows control changes through `AbstractControl.events`.

## Out of scope

- A generic data grid, a table service, a shared filter, sort, or pagination state, a shared base list-page class, and a "CRUD service" base.
- A form builder or schema-driven forms.
- A shared form-modal wrapper component.
- A global loading overlay or HTTP loading interceptor. There's no `HttpClient` yet.
- Skeleton loaders. Bootstrap `placeholders` stay excluded until requested.
- Toast actions such as Undo, and staff notifications.
- The unsaved-changes guard, the sort and overflow-menu icons, and further `common` keys, which ship with their first feature.

## Acceptance criteria

**Part A** (met 2026-11-05): `ng build` with no Sass or budget warnings, `icons:check` passing and catching an unlisted icon, PrimeNG `20.4.0`, and every text pair at 4.5:1 or better in both modes.

**Part B** (met 2026-12-02, checked in headless Chrome against the production build through a temporary page, since deleted):

- `ConfirmDialog`, `Toasts` with `app-toast-host`, `app-empty-state`, and `app-form-field` exist in `shared/ui/` and import nothing from `admin/` or any other interface. `AdminLayout` renders the host, and `admin.routes.ts` provides `ConfirmDialog`.
- Confirm: focus starts on Cancel, the busy action blocks every button and `Esc`, success closes with `true`, failure shows the inline error and stays open, and cancel resolves `false`. The alert has a single OK button.
- Toasts: at most three. Success and info leave after 5 seconds, and warning and error stay with `role="alert"`. They're full width at 320px.
- Form field: the label links to its control, `*` follows `Validators.required`, and errors appear only after touch or submit, with `aria-invalid` and `aria-describedby`. They clear when fixed.
- Tables: header and cell styles match B8 in both modes, with no page overflow at 320px.
- Russian at 320px fits in dialogs and toasts. There were no console errors.
- `npm run build` passes, including `icons:check` and `i18n:check`. Initial bundle 476.05 kB (+1.96 kB), `admin-routes` 95.32 kB (+23.4 kB, mostly `NgbModal`).
- Still to check with Library: a full feature table (sorting by keyboard, row menus, pagination) and the B3 busy-button pattern in a real form.

## Dependencies

- **Decisions approved 2026-12-02:** typed Reactive Forms (B6) and `canDeactivate` for unsaved changes (B10). Bootstrap `.table` by default (B8) was replaced on 2026-12-03 by PrimeNG as the list-page standard.
- **Also decided 2026-12-02:** numbers and plurals, for "Showing 1–10 of 57" and "*N* selected" (B8, B9), use `Intl` only. See [code-standards.md → Localization](../code-standards.md#localization). The helper ships with Library.
- **Unblocks:** Library, then User Management and every later list or form page.
