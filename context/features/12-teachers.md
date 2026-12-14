# 12. Teachers

## Purpose

Staff manage the center's teachers on the Teachers page: list, view a profile, create, edit, and delete teacher records, assign teachers to groups, and see each teacher's groups, levels, and rating summary ([product-overview.md](../../product-overview.md) §B.3, §B.6, §B.12). This phase builds the frontend against an in-memory mock, with no backend. It is the next list page, built on the [Students](./11-students.md) and [Groups](./09-groups.md) patterns and [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards). **Written 2026-12-11. The user accepted every recommendation (D1–D8) and both slices the same day; see [Dependencies](#dependencies). Slices 1 and 2 are built (2026-12-11).**

## Scope and requirements

### What's already decided

- §B.3: Teachers has its own management page with CRUD and individual profiles. Different roles may edit different fields.
- §B.6: every group has **exactly one** teacher, which is required. A teacher may lead any number of groups.
- §B.12: students rate teachers 1–5. Teachers see no ratings; admin staff see them. The ratings pages are [08-teacher-ratings.md](./08-teacher-ratings.md), which lists "a Ratings section on teacher profiles" as something it unblocks.
- §A: staff sign in with email and password and need email activation. Accounts, passwords, and activation are §A's, not this module's (see Out of scope). This module manages the **teacher record only**.

### Data model (interim view model, not an API contract)

**`Teacher`**

| Field | Rules | Status |
|---|---|---|
| `id` | Set by the service. Mock ids keep the existing `teacher-N` ids from Groups and Teacher Ratings | — |
| `name` | Required, trimmed, at most 100 characters. Not unique | Decided (D1) |
| `email` | Required, valid format, at most 254 characters, unique ignoring case | Decided (D1) |
| `groups` | The groups this teacher leads: `{ id, name, level: { id, code, name, order }, studentCount }[]`. May be empty | Follows from §B.6 |
| `createdAt`, `updatedAt` | Set by the service. `updatedAt` changes when groups are assigned | Interim |

The service derives, as a backend would:

- `levels`: the distinct levels of the teacher's groups, in level order (D3).
- `studentCount`: distinct students across the teacher's groups. A student in two of the teacher's groups counts once.
- `rating`: `{ averageScore, ratingCount }` from Teacher Ratings' data, `averageScore` null when there are none (D5).

No status, phone, photo, bio, subject, or specialization field until the user decides on one (D1–D3).

**Relationships**

```
Teacher 1 ── * Group * ── * Student
              Group * ── 1 Level
Teacher 1 ── * TeacherRating (read-only here; owned by Teacher Ratings)
```

A teacher has no direct level or student relation. Both come through groups, as for students (11-students D3).

### Page: `/users/teachers` (list)

Replaces the placeholder. Mirrors `/users/students`; only the differences are listed.

- **Page header:** **Teachers**, breadcrumb Dashboard › Users › Teachers, one primary action, **Add teacher** (`ti-plus`), reusing `admin.actions.addTeacher`.
- **Toolbar:**
  - Search on name and email, with a 300 ms debounce.
  - A **level filter** (`p-select`, "All levels", in level order): teachers with any group at that level.
  - A **groups filter** (`p-selectbutton`: All, Without groups), to find teachers free for a new group.
- **Table** (`p-table`, lazy, rows tracked by id). Never scrolls sideways (B8).

  | Column | Content | Align | Sortable | Shown from |
  |---|---|---|---|---|
  | Teacher | Initials avatar (`avatarTone()`), the name as a link to the profile (heading color, weight 500). Below it, muted: the email; below `md` also the level badges and "3 groups" | Start | By name (default, ascending) | Always |
  | Levels | Code badges (`bg-label-primary`), or "—" | Start | — | `md` |
  | Groups | Count, tabular; "—" with "No groups" for assistive technology | End | Yes | `md` |
  | Students | Distinct student count, tabular | End | Yes | `lg` |
  | Rating | `ti-star` and "4.6 / 5", as in Teacher Ratings; "—" with "No ratings yet" for assistive technology. Unrated sort last both ways | End | Yes | `xl` |
  | Added | `createdAt` as a localized date, date and time in `title` | Start | Yes | `xxl` |
  | Actions | `ti-pencil` Edit and `ti-trash` Delete icon buttons with tooltips (B8) | End | — | Always |

- **Paginator:** 10, 25, 50. **URL state** (`q`, `level`, `groups`, sort, page, page size) through `shared/list/list-params.ts`. An unknown level id matches nothing, with **Clear filters**.

### Profile: `/users/teachers/:id`

Read-only, in the style of the student profile and group page.

- **Header:** the teacher's name, breadcrumb Dashboard › Users › Teachers › Teacher. Actions: **Delete** (`btn-label-danger`) and **Edit** (primary).
- **Body:**
  1. **Summary card,** four stat tiles in the existing layout:
     - **Groups:** `ti-users-group`, the count.
     - **Students:** `ti-users`, the distinct count.
     - **Levels:** `ti-stairs-up`, the code badges.
     - **Rating:** `ti-star`, "4.6 / 5" and "Based on 23 ratings" (plural keys), with a **View feedback** link to `/teacher-ratings/:id`. "No ratings yet" when there are none.
  2. **Details** (`col-lg-4`): the email. Added and Updated dates in the card footer.
  3. **Groups** (`col-lg-8`): the heading with the count in a soft pill. Each group, sorted by name: its name as a link to `/groups/:id`, its level badge, and "14 students". No toolbar, paging, or URL state.
- **No groups:** `ti-users-group`, "Not teaching any group", and an **Assign groups** action to the edit page (slice 2).
- Ratings detail (distribution, comments, who rated) stays on Teacher Ratings, which owns it. This page shows the summary and links there.

### Create and edit: full-page routes

Full pages, because the form holds its own list of groups ([B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page)), as in the student form.

- **Routes:** `users/teachers/new` and `users/teachers/:id/edit`, titled "Add teacher" and "Edit teacher". Breadcrumbs Dashboard › Users › Teachers › Add or Edit. No header actions.
- **Body:** a centered `col-xl-8` column with two cards:
  1. **Details:** Name, then Email (D1).
  2. **Groups** (D4), with the count in the heading:
     - An **Assign groups** button (`btn-label-primary`, `ti-plus`).
     - The teacher's groups, sorted by name, each with its level badge and student count.
     - Groups **newly assigned in this form** show their current teacher in muted text, "Moves from *Benjamin Cole*", and a `ti-x` button labelled "Don't assign *Group*". Groups the teacher already had have **no** remove button: a group can't be left without a teacher, so it changes teacher only from the group form or by assigning it to another teacher.
     - With no groups: muted "No groups assigned yet". A teacher may be saved with no groups.
- **Validation, saving, and leaving:** B6 and B3, as in Students.
  - Errors after blur or a submit attempt. Save is always enabled. An invalid submit focuses the first invalid field.
  - A duplicate email shows on the Email field: "A teacher with this email already exists".
  - When groups move from other teachers, Save first asks `ConfirmDialog` (primary tone): "Reassign *N* groups?" with "They will move to *name* from their current teachers." and **Reassign and save**. Plural keys. Cancel keeps the form as it is.
  - A dirty form, including a changed group list, asks "Discard changes?" on every way of leaving, through `unsavedChangesGuard`.
  - On success: go to the profile and toast "Teacher “*name*” added" or "… saved".
- **Edit loading:** B7 inside the page body. An unknown id shows the error state with a link back to Teachers. If the group options fail to load, the error state with **Try again**.

### Group picker (modal, D4)

A sibling of Students' group picker.

- **Title:** "Assign groups". Search on group name (300 ms debounce), up to 20 matches sorted by name, each a `form-check` checkbox with the group name, level badge, and current teacher.
- Groups already in the form don't appear. Above 20 matches: "Showing 20 of *N*. Refine your search."
- Selection survives searching. The footer shows "*N* selected", **Assign** (disabled with nothing selected), and Cancel.
- **States:** loading, no results, error with **Try again**. Closing with a selection asks `confirmDiscard()`.

### Delete

- Hard delete, the same as every other feature (D2). From the row or the profile.
- **A teacher who leads groups can't be deleted** (D2), because a group needs exactly one teacher. Delete opens `ConfirmDialog.alert()`: "Can't delete “*name*”" with "They teach *N* groups. Assign those groups to another teacher first." Nothing changes.
- **A teacher with no groups:** `ConfirmDialog` in the danger tone, "Delete “*name*”?" with "The teacher will be removed permanently." Their ratings are not deleted here; what happens to them is the backend's (D2).
- On success, a toast. From the list, focus stays on the results card and the page steps back if it emptied. From the profile, back to the list.

### States

| Where | State | What shows |
|---|---|---|
| List | First load, refresh, error | B7, as in Students |
| List | Empty | `ti-users`, "No teachers yet", and **Add teacher** |
| List | No results | `ti-search`, and **Clear filters** |
| Profile and form | Loading, error, not found | B7 inside the page body, header shown |
| Profile | No groups; no ratings | As above |
| Form | Saving, duplicate email | Busy Save (B3); the error on the field |
| Form | Disabled | Native `disabled` only while saving (B2) |
| Picker | Loading, no results, error | As above |
| Any | Success | Toast (B5) |
| Any | Confirmation | Delete, the delete-blocked alert, reassign on Save, and discard changes (form and picker), all through `ConfirmDialog` |

A visually hidden live region announces the result count after each search or filter change, on the list and in the picker, with plural keys.

### Access

- No permission pattern exists in code yet ([architecture.md](../architecture.md#storage-model-authentication-and-access-control)). *For now* the mock user sees and can do everything.
- Once Authentication exists: a permission guard on the route, actions hidden by permission, and keys from the backend contract only. §B.3's per-field edit rights need per-field read-only in the form; nothing is built for that now.
- **Ratings visibility follows §B.12:** the Rating column and tile must be hidden from anyone who can't see Teacher Ratings, and teachers can't. If teachers ever reach this page, they see no ratings, their own included. The backend must not return ratings to them.
- Hiding UI is never access control.

### Mock and the service boundary

- **`TeachersService`**, provided on the feature's parent route, is the only code that touches data: `list(query)`, `get(id)`, `options()` (levels for the filter), `create(changes)`, `update(id, changes)`, `remove(id)`, and `searchGroups({ q, excludeIds, limit })`. `create` and `update` take the D1 fields and the full list of group ids. Filtering, paging, sorting, derived fields, the duplicate-email check, and the delete-blocked check happen in the service. Moving to HTTP changes only this file.
- **Latency** 300–600 ms. For review only, a search for `error` fails `list` and `searchGroups`.
- **Seed** (D6): Groups' `createMockData()` for teachers, groups, levels, and students, and Teacher Ratings' seed for each teacher's average and count, both read-only. Ids already match (`teacher-1` … `teacher-15`). Sample emails are added in the Teachers mock. The seeds already give two teachers with no groups and no ratings (Felix Turner, Nora Sullivan), so the deletable and unrated states can be seen; Amelia Hart leads two groups.

## Technical constraints

- **Folders:** `admin/features/teachers/`, mirroring Students: `teachers.routes.ts` (lazy, claimed in `featureRoutes` at `users/teachers` with `breadcrumbFor('admin.nav.teachers', 'admin.nav.users')`; one parent providing `TeachersService`, with `''`, `new`, `:id`, `:id/edit` children, each with its own `title` and `data.breadcrumb`), `pages/` (list, profile, form), `components/` (toolbar, table, row actions, group picker), `data/`.
- **Ownership:** the feature owns its table, filters, picker, and data. No shared grid or shared picker (B1, B8). The group picker is a sibling of Students', not an extraction, because assignment here moves a group's single teacher, which Students' picker doesn't do.
- **Reuse:** `initials()` and `avatarTone()` from `shared/ui/avatar/`, `unsavedChangesGuard` from `shared/guards/`, `ConfirmDialog` (including `alert()`), `app-form-field`, `app-empty-state`, `Toasts`, `shared/list/list-params.ts`, `core/i18n/intl-format.ts` (`formatDecimal` for averages).
- **State and forms:** signals, the URL as the source of list state, ids read as a signal from `paramMap` (the 2026-12-11 stale-id rule). Typed Reactive Forms; the group list is a form control so dirty state covers it. Modals pass `injector: inject(Injector)`.
- **Icons:** `ti-plus`, `ti-pencil`, `ti-trash`, `ti-x`, `ti-search`, `ti-refresh`, `ti-users`, `ti-users-group`, `ti-stairs-up`, `ti-star`, all in the subset. No new icons.
- **PrimeNG:** `p-table`, `p-paginator`, `p-iconfield`, `p-select`, `p-selectbutton`, already themed. No new dependencies or token modules.
- **Text:** a `teachers` key group in all four languages. Names and emails are data and aren't translated.
- **Clean-up:** `users/teachers` was removed from `mockPageActions`. Slice 1 removed `admin.actions.addTeacher` while nothing used it, and slice 2 added it back.
- **Bundle:** everything in the lazy `teachers` chunk.

## Out of scope

- **Login accounts:** credentials, passwords, activation emails, invitations (§A).
- **Undecided fields:** status, deactivation, archiving (D2), photo, phone, bio, subjects, and teaching specializations (D3).
- **Rating detail and moderation:** distribution, comments, and who rated stay on Teacher Ratings. Staff can't change ratings (§B.12).
- **Removing a teacher from a group without a replacement.** Not possible: a group needs one teacher.
- **Schedules, workload limits, lessons, attendance, performance tracking** (§B.13, §B.14, §B.17).
- **Bulk actions,** import, export, and assignment history.
- **A teacher's own view** of their profile or groups, and field-level permissions.
- **Linking Teacher Ratings and Groups teacher names to this profile.** A follow-up once this is built, not part of it.

## Acceptance criteria

- `/users/teachers` passes the same list checks as Students: search on name and email; the level and groups filters; sort on Teacher, Groups, Students, Rating (unrated last), and Added by mouse and keyboard with `aria-sort`; paging, URL state, and Back; every list state, including Empty.
- The profile shows details, groups, levels, student count, and the rating summary, matching the list. Group names link to their group pages and **View feedback** to the teacher's ratings page. No groups, no ratings, and an unknown id each show their state.
- Create and edit: create works with and without groups; edit changes every field and assigns groups; a duplicate email and a missing name show on their fields; moving groups from other teachers asks to confirm; busy state, toast, and redirect to the profile; "Discard changes?" on every way of leaving a dirty form, including a group-only change and Back. Already-held groups have no remove button.
- The picker searches, keeps selections, hides groups already in the form, shows each group's current teacher, the "Refine your search" line, and its states.
- Delete is blocked with the alert while the teacher leads groups; otherwise it confirms, shows the busy state, toasts, and handles focus as above.
- Four languages, light and dark, 320, 768, and 1280px, no overflow, no console errors.
- `npm run build` passes under budget, including `icons:check` and `i18n:check`. `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B, the Students and Groups patterns, `unsavedChangesGuard` in `shared/guards/`, and the avatar helpers in `shared/` (all done). Groups' and Teacher Ratings' seed functions.
- **Slices** (approved 2026-12-11):
  1. List with filters, profile, and delete. Add teacher, Edit, and Assign groups arrive in slice 2, so no button leads to a missing page.
  2. Create and edit, with the group picker and reassignment.
- **Decided** (user, 2026-12-11, every recommendation accepted; recorded in `product-overview.md` §B.3):
  - **D1 — Fields:** name (required) and email (required, unique), because §A says staff sign in by email. Nothing else until decided.
  - **D2 — Delete:** permanent, with no status or deactivation, and blocked while the teacher leads any group. The backend decides what happens to their ratings.
  - **D3 — Levels:** only from the teacher's groups, read-only. No specializations until the user defines them.
  - **D4 — Group assignment:** from the teacher form, assigning a group moves it from its current teacher, confirmed on Save. Groups the teacher already has can't be removed there.
  - **D5 — Ratings:** a Rating column on the list and a summary tile with **View feedback** on the profile. Detail stays on Teacher Ratings.
  - **D6 — Sample data:** Teachers reads Groups' and Teacher Ratings' seeds read-only. Changes on one page don't show on the others until a backend exists.
  - **D7 — List:** the level filter, the Without groups filter, and the Students column, as above.
  - **D8 — Slices:** as above.
- **Still open, not blocking:** which roles view, create, edit, and delete teachers, the permission keys, and field-level edit rights (§B.3); whether creating a teacher sends an activation email (§A); whether Users/Agents, Teachers, and Students share one `User` model (§B.3); what happens to a deleted teacher's ratings (§B.12); the backend contract. `TeachersService` is the only integration point.
- **Unblocks:** linking teacher names in Groups, Students, and Teacher Ratings to this profile; replacing the teacher mocks in Groups and Teacher Ratings with real records once a backend exists.
