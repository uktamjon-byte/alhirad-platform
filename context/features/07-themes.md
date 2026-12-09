# 07. Themes

## Purpose

Teachers create educational themes, each with a title, a description, and an explanation, written by hand or generated with AI. Every theme is reviewed and approved or rejected before it can be attached to a student ([product-overview.md](../../product-overview.md) §5). This phase builds the frontend against an in-memory mock, with no backend and no real AI. It is the third list page, built on the [Levels](./06-levels.md) and [Library](./05-library.md) patterns and [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards). **Revised 2026-12-04 with the user's answers. The user accepted the remaining defaults, and slice 1 is built (2026-12-05).** Slices 2 and 3 are not built yet.

## Scope and requirements

### Data model (interim)

An **interim view model**, not an API contract. Themes have **no level** (user decision, 2026-12-04): they are independent and can be attached to students of any level.

| Field | Rules | Status |
|---|---|---|
| `title` | Required, at most 150 characters | Required decided; limit chosen for now, to revisit once in use |
| `category` | Required: `topic` (an area of life, such as cooking, exercise, or festivals) or `grammar` (an English grammar point, such as the present simple). No default on create | Interim (user, 2026-12-04): the core of the module, but not final |
| `description` | Required, at most 1,000 characters, plain multi-line text | Field confirmed; rules interim. How it differs from `explanation` is open |
| `explanation` | Optional, at most 10,000 characters, plain multi-line text | Field confirmed; rules interim |
| `status` | `pending` (Pending review), `approved`, or `rejected`. New themes start `pending` | Approval and the Rejected status decided; the full status set is open |
| `updatedAt` | Set by the service | Interim |

- **Rejected** themes can't be attached to a student (decided). Attaching is out of scope here, but the status must make the difference visible.
- **Editing a reviewed theme** isn't decided. *Interim:* saving changes to an approved or rejected theme sets it back to Pending review, so unreviewed text is never shown as approved.

### Page: `/themes` (list)

Mirrors `/levels`; only the differences are listed.

- **Page header:** **Themes**, with one primary action, **Create theme** (`ti-plus`), reusing `admin.actions.createTheme` and replacing the stub in `admin-shell.mock.ts`.
- **Toolbar:** search on title (300 ms debounce), a category filter (`p-select`: Topic, Grammar), and a status filter (`p-select`: Pending review, Approved, Rejected). Each filter is cleared with its clear button, which shows "All categories" or "All statuses".
- **Table** (`p-table`, lazy, rows tracked by id):

  | Column | Content | Sortable |
  |---|---|---|
  | Theme | The title as a link to the theme's page, in heading color, weight 500 | By title (default, ascending) |
  | Description | Muted text clamped to two lines, with the full text in `title`. Its own column, not under the title (user, 2026-12-07); shown from `xxl` only, and in full on the theme's page | — |
  | Category | Topic or Grammar, as text; from `lg`, and under the title below that | — |
  | Status | Soft badge: `bg-label-warning` Pending review, `bg-label-success` Approved, `bg-label-danger` Rejected; from `md`, and under the title below that | — |
  | Updated | Localized date, with date and time in `title`; from `xl` | Yes |
  | Actions | `ti-pencil` Edit and `ti-trash` Delete icon buttons with tooltips (B8). No overflow menu | — |

  No sideways scroll (B8, user 2026-12-09): columns appear by breakpoint as listed. Below `xl` the Updated header hides, and Themes has no Sort select, so sorting by Updated needs a wider screen.

- **Paginator:** rows per page 10, 25, 50. **URL state** (`q`, `category`, `status`, sort, page, page size) through `shared/list/list-params.ts`, as in Levels.

### Create and edit: full-page routes

Full pages, as [B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page) requires for AI generation and long text (confirmed by the user, 2026-12-04). This is **the first full-page form**, so it builds B10's feature-level `canDeactivate`.

- **Routes:** `themes/new` and `themes/:id/edit`, with title keys and breadcrumbs Dashboard › Themes › Create or Edit. No header actions.
- **Body:** a centered `col-xl-8` column with three cards:
  1. **Details:** Title, then Category (a `form-select` starting at "Choose a category", with help text explaining the two).
  2. **Generate with AI** (slice 2): a Prompt textarea, with the hint "Write the prompt in English", and a **Generate** button (`btn-label-primary`, `ti-sparkles`).
  3. **Content:** Description (5-row textarea), then Explanation (12-row textarea), each with a character count.
- **The form's status:** on edit, the current status badge shows in the Details card, with a note that saving sends the theme back for review (interim rule above).
- **Validation, saving, and leaving:** B6 and B3 as in Levels. A dirty form asks "Discard changes?" on Cancel, the breadcrumb, Back, and any other navigation, through the `canDeactivate` guard. Cancel goes to the theme's page when editing and to the list when creating. On success: go to the theme's page and toast "Theme “*title*” created" or "… saved".
- **Edit loading:** B7 states inside the page body. An unknown id shows the error state with a link back to Themes.

### AI generation (slice 2, interim)

The inputs aren't decided yet (user, 2026-12-04: title, level, and perhaps description, to be settled later). *Interim:* the English prompt and the title go in, and Description and Explanation come out.

- **Model** (user, 2026-12-09): a select in the AI card listing the AI models. It starts at theme generation's default from the [AI Dashboard](./10-ai-dashboard.md), and a change applies to this generation only.
- Title or prompt empty: both are marked required, and the first empty one is focused.
- A content field already has text: confirm first, "Replace the current text?", through `ConfirmDialog`.
- While it runs: busy button, the content textareas read-only, Save disabled.
- On failure: an inline alert in the AI card with **Try again**. Existing text is kept.
- Generated text stays fully editable, and the theme goes to review like any other.
- The prompt is not saved with the theme.

### View: `/themes/:id`

A read-only page where reviewers read the full text, which the table can't show (default accepted by the user, 2026-12-04).

- **Header:** the theme title, breadcrumb Dashboard › Themes › Theme, and actions **Delete** (`btn-label-danger`) and **Edit** (primary).
- **Body:** in the same centered column as the form, one card with the status badge, category, and updated date, then Description and Explanation as text with line breaks kept. A rejected theme also says it can't be attached to students.
- **Review actions (slice 3):** **Approve** and **Reject** on Pending review themes. Each asks through `ConfirmDialog`, updates the status, and shows a toast. Whether Reject needs a reason is open.

### Delete

Delete requires a staff permission (user decision, 2026-12-04; the permission key is open). From the row or the view page, through `ConfirmDialog` in the danger tone, "Delete “*title*”?" with "This theme will be removed permanently." Success shows a toast and either keeps focus on the results card (list) or goes back to the list (view page). *Interim:* the mock user has the permission.

### States

| Where | State | What shows |
|---|---|---|
| List | First load, refresh, error | B7, as in Levels |
| List | Empty | `ti-category`, "No themes yet", and **Create theme** |
| List | No results | `ti-search`, and **Clear filters** |
| Form and view | Loading, error, not found | B7 inside the page body, header shown |
| Form | Saving, generating, generation failed | As above |
| Any | Confirmation | Discard changes, replace text, delete, approve, reject: all `ConfirmDialog` |

### Mock and the service boundary

- `ThemesService`, provided on the feature route, is the only code that touches data: `list(query)`, `get(id)`, `create(changes)`, `update(id, changes)`, `remove(id)`, `generate(input)`, and `setStatus(id, status)` (slice 3). Moving to HTTP changes only this file.
- 300–600 ms latency; `generate` takes 1.5–3 s and returns fixed English sample text. For review only, a search for `error` fails `list`, and a prompt containing `error` fails `generate`.
- Seed: 21 English sample themes, 15 topics and 6 grammar points, across all three statuses, so paging and the filters are visible. Entered data isn't translated.

## Technical constraints

- **Folders:** `admin/features/themes/`, mirroring Levels: `themes.routes.ts` (lazy, claimed in `featureRoutes`, with child routes for `new`, `:id`, and `:id/edit` under one parent that provides `ThemesService`), `pages/` (list, form, view), `components/`, `data/`, and `guards/` for the `canDeactivate`.
- **Forms:** typed Reactive Forms with `app-form-field`. **State:** signals, with the URL as the source of list state.
- **Icons:** `ti-plus`, `ti-pencil`, `ti-trash`, `ti-search`, `ti-refresh`, `ti-category`, and `ti-sparkles`, all in the subset. No new icons.
- **Text:** a `themes` key group in all four languages.
- **Bundle:** everything in the lazy `themes` chunk. No new dependencies, no rich-text editor, and no new PrimeNG components (`p-select` is already themed).

## Out of scope

- Attaching themes to students, lessons, or tasks, usage counts, and blocking delete when in use.
- Any link between themes and levels.
- Translating theme content.
- A real AI provider, AI usage tracking, bulk actions, and permission-based hiding of actions.
- Rich text, images, or attachments in theme content.

## Acceptance criteria

- `/themes` passes the same list checks as Levels: search, the category and status filters, sort, paging, URL state, Back, every list state, four languages, light and dark, 320–1280px with no overflow.
- Create and Edit work as full pages: validation, busy state, toast, navigation after save, and "Discard changes?" on every way of leaving a dirty form, including Back. New themes are Pending review.
- Delete confirms, shows the busy state, and toasts.
- Slice 2: generation requires a title and prompt, fills both content fields, asks before replacing text, shows busy and failure states, and the result stays editable.
- Slice 3: Approve and Reject change the status, and the list and badges reflect it.
- `npm run build` passes under budget, with `icons:check` and `i18n:check`; `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B and the Levels list patterns.
- **Slices:** (1) list with status, full-page create and edit, view, delete; (2) mock AI generation; (3) Approve and Reject. Who approves is open, so slice 3 is built for the mock user only.
- **Open questions**, each with an interim:
  1. **Description versus explanation:** what each holds, and which is required. *Interim:* description required, explanation optional, limits as above.
  2. **Approval:** which roles approve, whether there are more statuses (such as Draft), whether Reject needs a reason, and what editing a reviewed theme does. *Interim:* three statuses, and saving returns a theme to Pending review.
  3. **Categories:** *Interim (user, 2026-12-04):* Topic and Grammar, to be settled later. Open: whether there are more categories, who manages them, and whether a theme can have more than one.
  4. **AI generation inputs** (title, level, description, prompt) and the output language. *Interim:* English prompt and title in, both content fields out, English mock text.
  5. **Content language:** are themes written once, or translated like level descriptions? *Interim:* one text, shown as entered.
  6. **Permissions:** teachers create (decided); delete needs a permission (decided). The keys, and who reviews and generates, are open. *Interim:* the mock user sees every action.
  7. **The backend and AI contract,** including any further theme–level questions (user, 2026-12-04). `ThemesService` is the only integration point.
- **Unblocks:** a theme picker for Tasks and for attaching themes to students.
