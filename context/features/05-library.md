# 05. Library

## Purpose

A central library of books and other educational materials (PDFs, presentations, documents) that staff upload from their own devices, then find, open, download, organize, and remove ([product-overview.md](../../product-overview.md) §B.4, Confirmed). This phase builds the complete frontend against an in-memory mock, with no backend storage and no AI content extraction. **Approved 2026-12-02. All three slices are implemented: page and views, upload, and actions.** Library is the first consumer of [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards).

## Scope and requirements

### Page: `/library`

The page header shows **Library** and its breadcrumb, with one primary action, **Upload**. That replaces the stub in `admin-shell.mock.ts`.

One card holds the toolbar, the results in grid or list view, and the footer (B8).

**Toolbar**, which wraps on narrow screens:

- Search on title and file name, as you type with a 300 ms debounce.
- A **Category** and a **Format** `p-select`, each with an "All" placeholder and a clear button. The search is `pInputText` in `p-iconfield`.
- **Sort:** Newest first (default), Oldest first, Title A–Z, Title Z–A, Largest, Smallest. In list view the sortable column headers set the same sort, so the two always agree.
- **View toggle:** Grid / List, a `p-selectbutton` with `ti-layout-grid` and `ti-list`, with `aria-pressed` and visually hidden labels.

**List view** (B8: `p-table` in lazy mode, rows tracked by id):

| Column | Content | Align |
|---|---|---|
| Title | Format icon tile, the title (opens the file when one exists), and the original file name in muted text | Start |
| Category | Soft `bg-label-secondary` badge | Start |
| Format | Upper-case extension, such as `PDF` | Start |
| Size | Localized, such as `2,4 MB` | End |
| Uploaded | Localized date, with date and time in `title` | Start |
| Actions | `ti-download` icon button, then an overflow menu: Open, Edit details, Download, divider, Delete | End |

No sideways scroll (B8, user 2026-12-09). Title and Actions always show; Size and Uploaded from `md`, Category from `lg`, Format from `xl` (the format tile and file name already show it). Below `lg` the category badge sits under the file name, and below `md` the size and date join it.

**Grid view:**

- Responsive cards: 1 column at `xs`, 2 at `sm`, 3 at `lg`, and 4 at `xxl`.
- Each card has a large format icon tile, a two-line-clamped title, the category badge, "size · date" in muted text, and the same download button and overflow menu.
- The title opens the file. The whole card isn't a link, so the checkbox and menu stay separate targets.

**Format tiles:** one soft color and icon per format family, always shown with the extension text, never by color alone:

| Family | Extensions | Icon | Color |
|---|---|---|---|
| PDF | `pdf` | `ti-file-type-pdf` | danger |
| Document | `doc`, `docx`, `odt`, `rtf`, `txt` | `ti-file-type-doc` | primary |
| Presentation | `ppt`, `pptx`, `odp` | `ti-file-type-ppt` | warning |
| Spreadsheet | `xls`, `xlsx`, `ods` | `ti-file-type-xls` | success |
| E-book | `epub` | `ti-book` | info |

**Footer:**

- `p-paginator` under both views (B9), with "Showing *1–12* of *57*" in its left slot and rows per page of **12, 24, or 48**.
- Library uses 12/24/48 instead of B9's 10/25/50, because those fill 2-, 3-, and 4-column grids evenly. The size stays the same when switching views.

**Page state in the URL:** search, category, format, sort, view, page, and page size live in query parameters, so a reload, a shared link, or Back restores the same view. Defaults are left out of the URL. Search, filter, and sort changes go back to page 1 and use `replaceUrl`, so typing doesn't fill the history.

### Upload

The decision under [B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page) is **a modal**, `size: 'lg'`. Each queued file has only a title and a category, and the dialog never links anywhere.

- **Opening it:** the Upload button, or dropping files anywhere on the Library page. The card shows a dashed drop overlay while files are dragged over it.
- **Drop zone:** a dashed area with `ti-cloud-upload`, "Drag files here or **choose files**", and the accepted formats and size limit. "Choose files" is a real `<input type="file" multiple accept="…">`, reachable by keyboard, which is the only path on phones.
- **Queue:** one row per file, with a format tile, an editable **Title** (the file name without its extension, by default), a **Category** select (a "Category for all" select fills them), the size, and a remove button.
- **Client checks**, shown on the row, which is then left out of the upload:
  - the extension isn't in the table above
  - the file is empty
  - the file is over **100 MB**
  - the batch is over **20 files**; extra files are rejected with a message

  These limits are interim; see Dependencies.
- **Uploading:**
  - **Upload *N* files** starts the batch. Each row shows a Bootstrap progress bar and moves through queued, uploading, done, and failed.
  - While it runs, the footer and the title and category fields lock, as in B3.
  - Cancel turns into **Stop**, which stops files that haven't started and keeps those already uploaded.
- **Results:**
  - If every file succeeds, the modal closes and a toast says "*N* files uploaded", using plural keys.
  - If any file fails, the modal stays open, with the failed rows marked, a **Retry failed** button, and **Close**.
  - Closing a dirty queue asks `confirmDiscard()`.

### Other actions

- **Open:** opens the file in a new tab (`window.open` on an object URL, with `noopener`), for files uploaded in this session. Sample items carry no file, so Open and Download are disabled on them, with a tooltip: "Sample item, no file attached".
- **Download:** saves the file under its original name, through an `<a download>` on the object URL.
- **Edit details:** a modal with Title (required, at most 200 characters) and Category. Save follows B3, then shows a success toast.
- **Delete:**
  - Single: `ConfirmDialog`, danger, "Delete “*Title*”?".
  - The delete runs as the dialog's `action`. Success shows a toast and steps back a page if the current one is now empty.

### States

Every state follows [B7](./01-design-system.md#b7-common-ui-states), in both views:

| State | What shows |
|---|---|
| First load | Spinner |
| Refresh | Dimmed results, `aria-busy` |
| Empty library | `ti-books`, "No materials yet", and an **Upload** action |
| No results | `ti-search`, and **Clear filters** |
| Error | Error variant with **Try again** |

The mock service waits 300–600 ms per call, so these states are visible.

### Mock data and the service boundary

- `LibraryService`, in the feature folder and provided on the feature route, is the only code that touches the data. Its method shapes mirror a paged backend, so moving to HTTP changes only this file:

  ```ts
  list(query): Promise<{ items; total }>
  upload(file, details, onProgress): Promise<Material>
  update(id, changes): Promise<Material>
  setCategory(ids, category): Promise<void>
  remove(ids): Promise<void>
  ```

  It is marked **not an API contract**; see Dependencies.
- **Seed data:** about 40 invented but realistic items across every format and category. Titles are in English, Russian, Tajik, and Uzbek, sizes run from 80 KB to 95 MB, and upload dates fall across the last 18 months.
- **Uploads** stay in memory as object URLs until reload, and the progress is simulated.
- For review only, a file whose name contains `fail` fails its upload, so the failure path can be seen. This rule lives in the mock file and leaves with it.
- **Categories** are a fixed mock list of translation keys: Textbooks, Workbooks, Readers, Presentations, Reference, and Other.

## Technical constraints

- **Folders**, following [code-standards.md](../code-standards.md#project-file-and-folder-organization):
  - `admin/features/library/library.routes.ts`, lazy, claimed in `featureRoutes`
  - `pages/library-page/`, which owns the query state
  - `components/` for the toolbar, table, grid, format tile, material actions, upload dialog, and edit dialog
  - `data/` for the service, the view-model types, the mock seed, and the format table
- **State:** signals in `LibraryPage`, with the URL as the source of the query state. Nothing goes to a global service.
- **Feature modals** pass `injector: inject(Injector)` ([code-standards.md](../code-standards.md#angular-specific-development-conventions)). Forms are typed Reactive Forms with `app-form-field`.
- **Dates, sizes, counts, and plurals** go through a new shared `Intl` helper in `core/i18n/`, following the [localization rules](../code-standards.md#localization). Sizes use `Intl.NumberFormat` units (`byte`, `kilobyte`, `megabyte`, `gigabyte`).
- **Icons** (all verified): `ti-cloud-upload`, `ti-file-type-pdf`, `ti-file-type-doc`, `ti-file-type-ppt`, `ti-file-type-xls`, `ti-book`, `ti-layout-grid`, `ti-list`, `ti-download`, `ti-external-link`, `ti-pencil`, `ti-trash`, `ti-dots-vertical`, `ti-arrow-up`, `ti-arrow-down`, `ti-selector`, `ti-search`, `ti-chevron-left`, `ti-refresh`.
- **Text** goes in a `library` key group, plus the `common` keys this first use needs (save, loading, tryAgain, clearFilters, pagination range), in all four languages.
- **Clean-up:** remove the `library` entry from `mockPageActions`. `admin.actions.uploadFile` is reused or replaced, so no key is left unused.
- **Bundle:** everything in the lazy `library` chunk. No new dependencies.

## Out of scope

- Selecting several items and bulk actions (bulk delete, bulk category change). Removed on 2026-12-02 by user decision as overengineered: every action works on one item, from its own menu.

- Backend storage, real upload endpoints, virus scanning, and persistence across reloads.
- AI content extraction, summaries, and full-text search inside files.
- An in-app viewer such as PDF.js. Open uses the browser's own viewer.
- Managing categories (create, rename, delete), and linking materials to levels, themes, or groups.
- Folders, collections, favorites, tags, versions, and sharing links.
- Student read-only access (§C.5, future), and permission-based hiding of actions.
- A detail page per material.

## Acceptance criteria

- `/library` renders the toolbar, both views, and the footer in light and dark, at 320, 768, and 1280px or wider, with no page overflow, in all four languages.
- Search, both filters, all six sorts, both views, page, and page size combine correctly, survive a reload through the URL, and work with Back.
- List-view column headers sort by keyboard, with correct `aria-sort`, and stay in step with the Sort select.
- Upload works by drag-and-drop on the page and in the modal, and by file picker. Bad type, empty, oversize, and over-20 files are rejected with reasons. Progress, Stop, partial failure, and Retry behave as specified, and closing a dirty queue asks first.
- A file uploaded in the session appears first under Newest, opens in a new tab, and downloads under its original name. On sample items, Open and Download are disabled with a tooltip.
- Edit details and Delete follow B3, B4, and B5: busy states, confirmation, toasts, and the page handled afterwards. Focus returns to the item's menu after Edit, and to the results card after a Delete.
- Loading, refresh, empty, no-results, and error states show in both views.
- Russian plurals are correct for 1, 2, 5, 11, 21, and 22 files. English and Uzbek read naturally, and Tajik falls back to `Other`.
- `npm run build` passes under budget. The headless Chrome check runs in both modes and all four languages, with no console errors.
- `progress-tracker.md` is updated, and the open questions below are indexed there.

## Dependencies

- **Needs:** [01-design-system.md](./01-design-system.md) Part B (done) and the `Intl` decision (done).
- **Open questions:** each has an interim, so none blocks the build. Index them in `progress-tracker.md`.
  - **Categories:** the real list, who manages it, and whether a category relates to levels, themes, or subjects. *Interim:* the fixed mock list.
  - **Accepted formats and limits:** *Interim:* the table above, 100 MB per file, 20 files per batch.
  - **Who may upload, edit, and delete:** *Interim:* the mock user sees every action.
  - **Duplicate files** (same name or same content). *Interim:* allowed.
  - **The backend contract:** storage, IDs, upload protocol (single request, chunked, or presigned URL), download and open URLs, and server-side search, filter, sort, and paging. `LibraryService` is the only integration point.
- **Unblocks:** the future read-only student library (§C.5), and the first real reference for every other list page.
