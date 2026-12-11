# 11. Students

## Purpose

Staff manage the center's students on the Students page: list, view a profile, create, edit, and delete student records, and put students into groups ([product-overview.md](../../product-overview.md) §B.3, §B.6). This phase builds the frontend against an in-memory mock, with no backend. It is the next list page, built on the [Groups](./09-groups.md) and [Themes](./07-themes.md) patterns and [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards). **Written 2026-12-09. The user accepted every recommendation (D1–D6) and the two slices the same day; see [Dependencies](#dependencies). Slices 1 and 2 are built (2026-12-09).**

## Scope and requirements

### What's already decided

- §B.3: Students has its own management page with CRUD and individual profiles. Different roles may edit different fields.
- §B.6: a group has exactly one teacher and one level, and a student can be in several groups.
- §A: how students sign in, and whether they register themselves, are **TODO**. This module manages the **student record only**. It has no login account, password, or activation (see Out of scope).
- Teachers and levels reach a student **only through groups**. No direct student–teacher or student–level relation is documented (D3).

### Data model (interim view model, not an API contract)

**`Student`**

| Field | Rules | Status |
|---|---|---|
| `id` | Set by the service | — |
| `name` | Required, trimmed, at most 100 characters. Not unique, because two students may share a name | Decided (D1) |
| `email` | Optional, valid format, at most 254 characters, unique ignoring case when given | Decided (D1). It may become required once §A settles sign-in |
| `groups` | The groups the student is in: `{ id, name, level: { id, code, name, order }, teacher: { id, name } }[]`. May be empty | Decided (§B.6, D4) |
| `createdAt`, `updatedAt` | Set by the service. `updatedAt` also changes when the student's groups change | Interim |

The service derives two fields, as a backend would:
- `levels`: the distinct levels of the student's groups, in level order.
- `teachers`: the distinct teachers of the student's groups, by name.

There is no status field (D2). Any other field, such as phone, date of birth, a guardian contact, or notes, is added only when the user decides on it.

### Page: `/users/students` (list)

Replaces the placeholder. Mirrors `/groups`, and only the differences are listed here.

- **Page header:** **Students**, breadcrumb Dashboard › Users › Students, and one primary action, **Add student** (`ti-plus`), reusing `admin.actions.addStudent`.
- **Toolbar:**
  - Search on name and email, with a 300 ms debounce.
  - A **group filter** (`p-select`, "All groups"). Its first option is "Not in a group", to find students who still need a group.
  - A **level filter** ("All levels", in level order) and a **teacher filter** ("All teachers"). Each one matches students in *any* group with that level or teacher (D3).
- **Table** (`p-table`, lazy, rows tracked by id). It never scrolls sideways (B8).

  | Column | Content | Align | Sortable | Shown from |
  |---|---|---|---|---|
  | Student | Initials avatar, and the name as a link to the profile (heading color, weight 500). Below it in muted text: the email, then below `md` the level badges and "2 groups" | Start | By name (default, ascending) | Always |
  | Levels | Code badges (`bg-label-primary`), or "—" | Start | — | `md` |
  | Groups | The count, tabular. "—" with "Not in a group" for assistive technology when there are none | End | Yes | `md` |
  | Teachers | Up to two names, then "+*N*" with the full list in `title` | Start | — | `xl` |
  | Added | `createdAt` as a localized date, with date and time in `title` | Start | Yes | `xxl` |
  | Actions | `ti-pencil` Edit and `ti-trash` Delete icon buttons with tooltips (B8) | End | — | Always |

- **Paginator:** 10, 25, 50. **URL state** (`q`, `group`, `level`, `teacher`, sort, page, page size) goes through `shared/list/list-params.ts`. An unknown id in the URL matches nothing, and the page offers **Clear filters**.

### Profile: `/users/students/:id`

Read-only, in the style of the redesigned group page.

- **Header:** the student's name, breadcrumb Dashboard › Users › Students › Student. Actions: **Delete** (`btn-label-danger`) and **Edit** (primary).
- **Body:**
  1. **Summary card:** three stat tiles, in the same layout as the group page.
     - **Groups:** `ti-users-group` with the count.
     - **Levels:** `ti-stairs-up` with the code badges.
     - **Teachers:** `ti-users` with the count.
  2. **Details** (`col-lg-4`): the email, or muted "No email". The Added and Updated dates go in the card footer.
  3. **Groups** (`col-lg-8`): the heading has the count in a soft pill. Each group, sorted by name, shows:
     - its name as a link to `/groups/:id`;
     - its level badge;
     - its teacher, with an initials avatar.

     No toolbar, paging, or URL state.
- **No groups:** `ti-users-group`, "Not in any group", and an **Add to groups** action that goes to the edit page. The action arrives with slice 2.

### Create and edit: full-page routes

These are full pages, because the form holds its own list of groups ([B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page)). The pattern is the same as the group form.

- **Routes:** `users/students/new` and `users/students/:id/edit`, titled "Add student" and "Edit student". Breadcrumbs: Dashboard › Users › Students › Add or Edit. The header has no actions.
- **Body:** a centered `col-xl-8` column with two cards.
  1. **Details:** Name, then Email (the D1 fields).
  2. **Groups** (D4), with the count in the heading:
     - An **Add to groups** button (`btn-label-primary`, `ti-plus`).
     - The chosen groups, sorted by name. Each shows its level badge and teacher, and a `ti-x` button labelled "Remove from *Group*". Removing takes effect only on Save, so it asks no confirmation.
     - With no groups: muted "Not in any group yet". A student may be saved with no groups.
- **Validation, saving, and leaving:** B6 and B3, as in Groups.
  - Errors show after blur or after a submit attempt. Save is always enabled. An invalid submit focuses the first invalid field.
  - A duplicate email shows on the Email field: "A student with this email already exists".
  - A dirty form asks "Discard changes?" on every way of leaving, through the shared `unsavedChangesGuard`. A changed group list counts as dirty.
  - On success, go to the profile and toast "Student “*name*” added" or "… saved".
- **Edit loading:** B7 inside the page body. An unknown id shows the error state with a link back to Students. If the group options fail to load, the form shows the error state with **Try again**.

### Group picker (modal, D4)

This mirrors the student picker in Groups, the other way round.

- **Title:** "Add to groups".
- A search on group name, with a 300 ms debounce, then up to 20 matching groups sorted by name. Each is a `form-check` checkbox with the group name, level badge, and teacher.
- Groups already in the form don't appear. Above 20 matches, a muted line says "Showing 20 of *N*. Refine your search."
- Selection survives searching. The footer shows "*N* selected", with **Add** (disabled with nothing selected) and Cancel.
- **States:** loading, no results, and error with **Try again**. Closing with a selection asks `confirmDiscard()`.

### Delete

- Delete is a hard delete, the same as every other feature (D2).
- Start it from the row or the profile. It goes through `ConfirmDialog` in the danger tone: "Delete “*name*”?" with "The student will be removed permanently."
- When the student has groups, the message adds "They will be removed from *N* groups.", with plural keys. Deleting removes the memberships and never the groups.
- On success, show a toast. From the list, focus stays on the results card and the page steps back if it emptied. From the profile, go back to the list.
- *Interim:* the mock user has the permission, and delete always succeeds (D6).

### States

| Where | State | What shows |
|---|---|---|
| List | First load, refresh, error | B7, as in Groups |
| List | Empty | `ti-users`, "No students yet", and **Add student** |
| List | No results | `ti-search`, and **Clear filters** |
| Profile and form | Loading, error, not found | B7 inside the page body, with the header shown |
| Profile | No groups | As above |
| Form | Saving, duplicate email | Busy Save (B3); the error on the field |
| Form | Disabled | Native `disabled` only while saving (B2). Save is never disabled to show validation |
| Picker | Loading, no results, error | As above |
| Any | Success | Toast (B5) |
| Any | Confirmation | Delete, and discard changes (form and picker), all through `ConfirmDialog` |

A visually hidden live region announces the result count after each search or filter change, on the list and in the picker, with plural keys.

### Access

- No permission pattern exists in code yet ([architecture.md](../architecture.md#storage-model-authentication-and-access-control)).
- *For now,* the mock user sees and can do everything.
- Once Authentication exists, the route gets a permission guard, and actions are hidden by permission. The permission keys come from the backend contract only.
- §B.3 says roles may edit different fields, so the form must allow per-field read-only once permissions exist. Nothing is built for that now.
- Hiding UI is never access control.

### Mock and the service boundary

- **`StudentsService`** is provided on the feature's parent route and is the only code that touches data.
  - Methods: `list(query)`, `get(id)`, `options()` (groups, levels, and teachers for the filters), `create(changes)`, `update(id, changes)`, `remove(id)`, and `searchGroups({ q, excludeIds, limit })`.
  - `create` and `update` take the D1 fields and the full list of group ids.
  - Filtering, paging, sorting, the derived levels and teachers, and the duplicate-email check all happen in the service. Moving to HTTP changes only this file.
- **Latency** is 300–600 ms. For review only, a search for `error` fails `list` and `searchGroups`.
- **Seed:** the same 60 students, 15 teachers, 6 levels, and 14 groups as the Groups mock, with the same ids and memberships, so both pages agree on load (D5).
  - Sample emails go on most students, and some have none.
  - Some students are in no group, and some are in several.

## Technical constraints

- **Folders:** `admin/features/students/`, mirroring Groups:
  - `students.routes.ts`, lazy and claimed in `featureRoutes` at `users/students`, with `breadcrumbFor('admin.nav.students', 'admin.nav.users')`. One parent provides `StudentsService`, with `''`, `new`, `:id`, and `:id/edit` children, each with its own `title` and `data.breadcrumb`.
  - `pages/` (list, profile, form), `components/` (toolbar, table, row actions, group picker), and `data/`.
- **Ownership:** the feature owns its table, filters, picker, and data. There is no shared grid or shared picker (B1, B8).
  - The group picker is a sibling of Groups' student picker, not an extraction, because the two pick different entities.
  - `initials()` and `avatarTone()` moved to `shared/ui/avatar/avatar.ts` in slice 1, because Students is their third user and gives each student the same tone as Groups does.
- **State and forms:** signals, with the URL as the source of list state. Forms are typed Reactive Forms with `app-form-field`. The group list is a form control, so the form's dirty state covers it. Modals pass `injector: inject(Injector)`.
- **Dates, counts, and plurals** go through `core/i18n/intl-format.ts`.
- **Icons:** `ti-plus`, `ti-pencil`, `ti-trash`, `ti-x`, `ti-search`, `ti-refresh`, `ti-users`, `ti-users-group`, `ti-stairs-up`, all already in the subset. No new icons.
- **PrimeNG:** `p-table`, `p-paginator`, `p-iconfield`, `p-select`, all already themed. No new token modules or dependencies.
- **Text:** a `students` key group in all four languages. Names and emails are data and aren't translated.
- **Clean-up:** remove the `users/students` entry from `mockPageActions`. Slice 1 removed `admin.actions.addStudent` while nothing used it, and slice 2 added it back.
- **Bundle:** everything goes in the lazy `students` chunk.

## Out of scope

- **Login accounts:** credentials, passwords, activation, invitations, and self-registration (§A TODO).
- **Undecided fields and features:** a status, deactivation, or archiving (D2), a photo upload, and any field not approved under D1.
- **Bulk actions,** import, and export.
- **Profile sections for other modules:** attendance, tasks, lessons, progress, ratings given, accounting, and parent contact. They are blocked or Future (§B.13–§B.17).
- **Membership history,** and the dates a student joined or left a group.
- **Teacher and Users/Agents pages,** which get their own specs. A student's view of their own profile is Future (§C.1).
- **Field-level permissions,** and a teacher-only view of their own students.

## Acceptance criteria

- `/users/students` passes the same list checks as Groups:
  - search on name and email;
  - the group (including "Not in a group"), level, and teacher filters;
  - sort on Student, Groups, and Added, by mouse and keyboard, with `aria-sort`;
  - paging, URL state, and Back;
  - every list state, including Empty after deleting every student.
- The profile shows the details, groups, levels, and teachers, matching the list. Group names link to their group pages. A student with no groups, a student with no email, and an unknown id each show their state.
- Create and edit:
  - Create works with and without groups. Edit changes every field and adds and removes groups.
  - The forms reject a missing name and a duplicate email on the field, show the busy state, toast, and go to the profile.
  - They ask "Discard changes?" on every way of leaving a dirty form, including a group-list-only change and Back.
- The picker searches, keeps selections across searches, hides groups already added, and shows the "Refine your search" line and its states.
- Delete confirms with the group count, shows the busy state, toasts, and handles focus as above.
- Four languages, light and dark, and 320, 768, and 1280px, with no overflow and no console errors.
- `npm run build` passes under budget, including `icons:check` and `i18n:check`. `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B and the Groups patterns (done), and `unsavedChangesGuard` in `shared/guards/` (done).
- **Slices** (approved 2026-12-09):
  1. The list with filters, the profile, and delete. Add student and Edit arrive in slice 2, so no button leads to a missing page.
  2. Create and edit, with the group picker.
- **Decided** (user, 2026-12-09, every recommendation accepted; recorded in `product-overview.md` §B.3):
  - **D1 — Fields:** name (required) and email (optional, unique). Nothing else until §A settles sign-in.
  - **D2 — Delete:** students are deleted permanently. There is no status column or deactivation.
  - **D3 — Teachers and levels** come only through groups. They are read-only, and the filters match any of the student's groups.
  - **D4 — Group membership** can be edited from both the group form and the student form, each with one Save. 09's text changed to match, and a group's members link to student profiles.
  - **D5 — Sample data:** Students reads Groups' pure seed function, read-only, so ids and memberships match on load. Changes made on one page don't show on the other until a backend exists.
  - **D6 — Deleting a student** always succeeds and removes only memberships. The backend decides what happens to ratings and attendance.
- **Still open, not blocking:** which roles view, create, edit, and delete students, whether teachers see only their own students, and the permission keys; field-level edit rights (§B.3); the student sign-in method and self-registration (§A); and the backend contract, including whether students share one `User` model (§B.3). `StudentsService` is the only integration point.
- **Unblocks:**
  - Linking student names in Groups and Teacher Ratings to the profile.
  - Picking students in Attendance once it is defined.
  - Replacing the Groups mock's students with real records once a backend exists.
