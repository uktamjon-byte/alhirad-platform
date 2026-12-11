# 09. Student Groups

## Purpose

Staff organize students into groups: view, create, edit, and delete groups, and add or remove the students in each ([product-overview.md](../../product-overview.md) §B.6). Each group has one teacher and belongs to one level. This phase builds the frontend against an in-memory mock, with no backend. It is the fifth list page, built on the [Levels](./06-levels.md) and [Themes](./07-themes.md) patterns and [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards). **Written 2026-12-07, revised the same day with the user's decisions; the remaining defaults are approved. Slices 1 and 2 are built (2026-12-07 and 2026-12-08).**

## Scope and requirements

### Data model (interim)

An **interim view model**, not an API contract. Decided by the user (2026-12-07): a group has a name and a description, **exactly one teacher** (required), and **one level** (required) from the Levels module. **A student may be in several groups at once.** Subject, schedule dates, and status may be added later.

**`Group`**

| Field | Rules | Status |
|---|---|---|
| `id` | Set by the service | — |
| `name` | Required, at most 100 characters, unique ignoring case and surrounding spaces | Field decided; rules interim, approved |
| `description` | Optional, at most 500 characters, plain multi-line text | Field decided; required or not, and the limit, interim |
| `teacher` | Required, exactly one: `{ id, name }` | Decided |
| `level` | Required, exactly one: `{ id, code, name, order }` | Decided |
| `students` | The members, each `{ id, name }`. May be empty. No size limit | Decided: several groups per student |
| `updatedAt` | Set by the service on create and save, including membership changes | Interim |

The list shows `studentCount`, which the service computes, as a backend would.

**Where teachers, levels, and students come from:** Teacher and Student management don't exist yet, so `GroupsService` serves its own mock teachers and students (`id` and `name` only). Its mock levels copy the six-level [Levels](./06-levels.md) seed, with the same ids, codes, and names. The feature doesn't import the Levels feature's service, which is provided only on that feature's route; once a backend exists, both features read the same levels from it.

### Page: `/groups` (list)

Replaces the placeholder. Mirrors `/themes`; only the differences are listed.

- **Page header:** **Groups**, breadcrumb Dashboard › Groups, and one primary action, **Create group** (`ti-plus`), reusing `admin.actions.createGroup`.
- **Toolbar:** search on group name (300 ms debounce), a **level filter** (`p-select`, "All levels", options "A1 · Beginner" in level order), and a **teacher filter** (`p-select`, "All teachers", by name). Filter options come from the service.
- **Table** (`p-table`, lazy, rows tracked by id). **It never scrolls sideways** (user, 2026-12-09):
  - No column has a fixed width or a forced single line, except dates, numbers, and teacher names.
  - Columns appear as the width allows.
  - Checked with zero overflow from 320 to 1920px in all four languages.

  | Column | Content | Align | Sortable | Shown from |
  |---|---|---|---|---|
  | Group | The name as a link to the group's page, heading color, weight 500. Below it, in muted text, what the hidden columns would show: the level badge, teacher, and "14 students" below `md`, and the teacher alone from `md` to `lg` | Start | By name (default, ascending) | Always |
  | Description | Muted text clamped to two lines, full text in `title`; "—" when empty (B8) | Start | — | `xxl` |
  | Level | Code in a `bg-label-primary` badge, with the name below it in small muted text | Start | By level order | `md` |
  | Teacher | Initials avatar and the name, on one line | Start | — | `lg` |
  | Students | The member count, tabular | End | Yes | `md` |
  | Updated | Localized date, with date and time in `title` | Start | Yes | `xxl` |
  | Actions | `ti-pencil` Edit and `ti-trash` Delete icon buttons with tooltips (B8). No overflow menu | End | — | Always |

  Where the Updated column is hidden, sorting by it still works from the URL, but has no header to click.

- **Paginator:** 10, 25, 50. **URL state** (`q`, `level`, `teacher`, sort, page, page size) through `shared/list/list-params.ts`. An unknown level or teacher id in the URL simply matches nothing, with **Clear filters**.

### View: `/groups/:id`

- **Header:** the group name, breadcrumb Dashboard › Groups › Group, and actions **Delete** (`btn-label-danger`) and **Edit** (primary), as on the Themes view page.
- **Body** (redesigned 2026-12-09, user: the first version looked plain), full width:
  1. **Summary card:** three stat tiles, side by side with vertical rules from `md` and stacked below it. Each has a soft circle, then a label above a value:
     - **Level:** `ti-stairs-up` in `bg-label-primary`, with the code badge and the name.
     - **Teacher:** initials in `bg-label-info`, with the name.
     - **Students:** `ti-users` in `bg-label-success`, with the count.
  2. **About** (`col-lg-4`, natural height): the description with its line breaks kept, or muted "No description", and the updated date in the card footer.
  3. **Students** (`col-lg-8`):
     - The heading, with the count in a soft pill. Screen readers hear the full "12 students".
     - The members sorted by name, as bordered chips in as many columns as fit. Each is an initials avatar and the name as a link to the student's profile (since 2026-12-09, D4 in [11-students.md](./11-students.md)). The two mocks are separate, so a student deleted on the Students page still shows here until a backend exists, and its link opens "Student not found".
     - Each student's avatar keeps one soft tone: primary, success, info, or warning, never danger. The edit form uses the same tones.
     - No toolbar, paging, or URL state.
- **No members:** `ti-users`, "No students in this group", and an **Add students** action that goes to the edit page.

### Create and edit: full-page routes (slice 2)

Full pages, because the form **contains its own list** of members ([B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page)).

- **Routes:** `groups/new` and `groups/:id/edit`, titled "Create group" and "Edit group", breadcrumbs Dashboard › Groups › Create or Edit. No header actions.
- **Body:** a centered `col-xl-8` column with two cards:
  1. **Details:** Name; Level and Teacher side by side (`col-md-6`, `form-select`, starting at "Choose a level" and "Choose a teacher"); Description (3-row textarea).
  2. **Students** (with the count in the heading): an **Add students** button (`btn-label-primary`, `ti-plus`), then the selected students sorted by name, each with a `ti-x` icon button labelled "Remove *Name*". Removing here takes effect only on Save, so it asks no confirmation. With no students: muted "No students added yet". A group may be saved with no students.
- **Membership is managed here and in the student form** ([11-students.md](./11-students.md), user decision 2026-12-09, which replaced "only here"). The view page stays read-only, and each form has one Save, with the existing discard protection.
- **Validation, saving, and leaving:** B6 and B3, as in Themes. A duplicate name is shown on the Name field: "A group with this name already exists". A dirty form, including a changed member list, asks "Discard changes?" on Cancel, the breadcrumb, Back, and any other navigation. On success: go to the group's page and toast "Group “*name*” created" or "… saved".
- **Edit loading:** B7 inside the page body; an unknown id shows the error state with a link back to Groups. If the level or teacher options fail to load, the form shows the error state with **Try again**.

### Student picker (modal, slice 2)

Opened by **Add students**. A modal fits: one search and one list, no URL needed ([B4](./01-design-system.md#b4-modal-system-ngbmodal)).

- **Title:** "Add students". A search input on student name (300 ms debounce), then up to 20 matching students sorted by name, each a Bootstrap `form-check` checkbox with avatar and name. Students already in the form's list don't appear. When more than 20 match, a muted line says "Showing 20 of *N*. Refine your search."
- **Selection survives searching.** The footer shows "*N* selected" and **Add** (disabled with nothing selected) beside Cancel. Add closes the modal and adds the selected students to the form's list; nothing is saved yet.
- **States:** a spinner while loading, `ti-search` "No students match" for no results, and the error variant with **Try again**. Closing with a selection asks `confirmDiscard()`.
- Students in other groups are listed like any other, since a student may be in several groups.

### Delete

Requires a permission ("subject to permissions", §B.6; the key is open). From the row or the view page, through `ConfirmDialog` in the danger tone: "Delete “*name*”?" with "The group will be removed permanently.", plus "Its *N* students stay in the system." when it has members. Deleting removes only the memberships, never the students. Success shows a toast and either keeps focus on the results card, stepping back from an emptied page (list), or returns to the list (view page). *Interim:* the mock user has the permission, and delete always succeeds.

### States

| Where | State | What shows |
|---|---|---|
| List | First load, refresh, error | B7, as in Levels |
| List | Empty | `ti-users-group`, "No groups yet", and **Create group** |
| List | No results | `ti-search`, and **Clear filters** |
| View and form | Loading, error, not found | B7 inside the page body, header shown |
| View | No members | As above |
| Form | Saving, duplicate name | As above |
| Picker | Loading, no results, error | As above |
| Any | Confirmation | Delete, discard changes (form and picker): all `ConfirmDialog` |

A visually hidden live region announces the result count after each search or filter on the list and in the picker, with plural keys.

### Access

There is no permission pattern in code yet ([architecture.md](../architecture.md#storage-model-authentication-and-access-control)). *For now* the mock user sees and can do everything. Once Authentication exists, the route gets a permission guard and actions are hidden by permission, with keys from the backend contract only. Hiding is never the access control.

### Mock and the service boundary

- `GroupsService`, provided on the feature's parent route, is the only code that touches data: `list(query)`, `get(id)`, `options()` (levels and teachers, for the filters and the form), `create(changes)`, `update(id, changes)`, `remove(id)`, and `searchStudents({ q, excludeIds, limit })`. `create` and `update` take the name, description, level id, teacher id, and the full list of student ids. Moving to HTTP changes only this file. Filtering, paging, sorting, counts, and the duplicate-name check happen in the service.
- 300–600 ms latency. For review only, a search for `error` fails `list` and `searchStudents`.
- Seed: about 14 groups across the six levels and 15 teachers, and 60 students with English sample names; groups of 0 to about 20 students, at least one empty group, some groups without a description, and some students in more than one group. Generated from a fixed seed, so reloads match.

## Technical constraints

- **Folders:** `admin/features/groups/`, mirroring Themes: `groups.routes.ts` (lazy, claimed in `featureRoutes`, one parent providing `GroupsService` with `''`, `new`, `:id`, and `:id/edit` children, each with its own `title` and `data.breadcrumb`), `pages/` (list, view, form), `components/` (toolbar, table, row actions, student picker), and `data/`.
- **Unsaved changes:** this is the second feature that needs `unsavedChangesGuard`, so it moved from `admin/features/themes/guards/` to `shared/guards/` in slice 2, as [B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page) and B1 require. Themes imports it from there, with no change in behavior.
- **State:** signals, with the URL as the source of list state. The feature owns its table and picker; no shared grid or shared picker.
- **Forms:** typed Reactive Forms with `app-form-field`. The member list is a form control holding the students, so the form's dirty state covers it.
- **Modals** pass `injector: inject(Injector)`.
- **Dates, counts, and plurals** through `core/i18n/intl-format.ts`.
- **Icons:** `ti-plus`, `ti-pencil`, `ti-trash`, `ti-x`, `ti-search`, `ti-refresh`, `ti-users`, `ti-users-group`, all in the subset. No new icons.
- **PrimeNG:** `p-table`, `p-paginator`, `p-iconfield`, `p-select`, already themed. The picker uses Bootstrap checkboxes, not `p-table` selection or `p-multiselect`, so no new token modules.
- **Text:** a `groups` key group in all four languages. Group, teacher, level, and student names and descriptions are data and aren't translated.
- **Clean-up:** remove the `groups` entry from `mockPageActions`.
- **Bundle:** everything in the lazy `groups` chunk. No new dependencies.

## Out of scope

- Subject, schedule dates, status, archiving, and capacity (may come later).
- Links to lessons and attendance.
- Moving students between groups in one action, bulk actions, and import.
- Membership history, and dates a student joined or left.
- A "Groups" section on teacher or level pages (the student profile has one, [11-students.md](./11-students.md)), and blocking a level or teacher delete while groups use it.
- A teacher's own view of their groups, and permission-based hiding of actions.

## Acceptance criteria

- `/groups` passes the same list checks as Themes: search, the level and teacher filters, sort on Group, Level, Students, and Updated by mouse and keyboard with `aria-sort`, paging, URL state, Back, and every list state, including empty after deleting every group.
- The view page shows the name, description, level, teacher, count, and members, matching the list; an empty group, a group without a description, and an unknown id show their states.
- Delete confirms with the member count, shows the busy state, toasts, and handles focus as above.
- Slice 2: create works with and without students; edit changes every field and adds and removes students; both require a level and a teacher, reject a duplicate name on the field, show the busy state, toast, go to the group's page, and ask "Discard changes?" on every way of leaving a dirty form, including a member-list change and Back. The picker searches, keeps selections across searches, hides students already added, shows the "Refine your search" line above 20 matches, and shows its states. Themes still asks "Discard changes?" after the guard moves.
- Four languages, light and dark, 320, 768, and 1280px with no overflow, and no console errors.
- `npm run build` passes under budget, with `icons:check` and `i18n:check`; `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B and the Themes patterns (done). Levels' seed data, copied into the mock.
- **Slices** (approved 2026-12-07): (1) list with filters, view page, and delete. Create group, Edit, and the empty state's action appear in slice 2, so no button leads to a missing page; (2) create and edit with the student picker, and moving the guard to `shared/`.
- **Decided** (user, 2026-12-07): name and description; exactly one required teacher; one required level from the Levels module; several groups per student; mock students until Student management exists. Approved defaults: unique names, no size limit, membership managed in the edit form, the mock user sees every action, delete always succeeds and removes only memberships.
- **Still open,** none blocking:
  1. **Later fields:** subject, schedule dates, status. Not built until decided.
  2. **Permissions:** which roles view, create, edit, and delete groups, whether teachers see only their own groups, and the permission keys.
  3. **Deleting a level or teacher that groups use,** and deleting a group that lessons or attendance use. *Interim:* deletes always succeed.
  4. **The backend contract,** including where level, teacher, and student data comes from. `GroupsService` is the only integration point.
- **Unblocks:** choosing a group in Attendance and Lessons once those are defined, and a "Groups" section on student and teacher profiles once User Management exists.
