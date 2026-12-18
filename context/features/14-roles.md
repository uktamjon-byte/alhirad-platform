# 14. Roles Management

## Purpose

Staff view the platform's roles, and create, edit, and delete custom ones, on a new Roles page ([product-overview.md](../../product-overview.md) §B.2). This phase builds the frontend against an in-memory mock, with no backend and **no permissions**: a role is a named record, and creating one grants nothing until the Permissions module exists. **Written and built 2026-12-16. The user accepted every recommendation (D1–D8) the same day; see [Dependencies](#dependencies).**

## Scope and requirements

### What's already decided

- §B.2: five roles, Admin, Main admin, Administrator, Teacher, and Student, are predefined and seeded at deployment. Access control is role-based **and** permission-based.
- Until 2026-12-16, §B.2 tagged adding and editing roles as Future and deleting them as a TODO. Both changed with this feature (D1, D4).
- §A: staff and students sign in separately, and the authenticated role decides where a user lands.
- No authentication or authorization code exists: no login, session, `HttpClient`, interceptor, guard, or permission check. The signed-in user is `mockUser` in `admin-shell.mock.ts`, whose `role` is only a label.

### System and custom roles

| | System role | Custom role |
|---|---|---|
| Source | Seeded at deployment | Created by staff on this page |
| Which | The five §B.2 roles | Any number |
| Name | Translated, through `roles.*` keys | Data: shown as entered in every language |
| View | Yes | Yes |
| Edit, delete | No (D2) | Edit always; delete only when no user has it (D4) |
| Used for | Every kind of account | Staff accounts only (D5) |

### Data model (interim view model, not an API contract)

**`Role`**

| Field | Rules | Status |
|---|---|---|
| `id` | Set by the service | — |
| `systemKey` | Set on the five system roles, `null` on custom ones. It alone decides "system". Its values are the frontend's own; the backend's identifiers are unknown | Interim |
| `name` | Required, trimmed, at most 60 characters, unique among stored names ignoring case | D3 |
| `description` | Optional, trimmed, at most 300 characters, shown as entered | D3 |
| `userCount` | Number of users with the role. Read-only, from the service | Interim (D6) |
| `updatedAt` | Set by the service on create and save | Interim |

- System roles have **no description** for now. How Admin, Main admin, and Administrator differ is an open question, and the page must not invent an answer.
- `Role` has no `permissions` field. The Permissions module adds its own data.

### Navigation

- Add **Roles** to `admin-navigation.ts`, in **Management** directly after the Users group: `admin.nav.roles`, `ti-shield-lock`, `/roles` (D7). The sidebar and breadcrumb both come from that entry.
- The entry ships together with the working page, never ahead of it.

### Page: `/roles` (list)

- **Page header:** **Roles**, breadcrumb Dashboard › Roles, one primary action, **Create role** (`ti-plus`).
- **One card** holds the toolbar and the table.
- **Toolbar:** search on the displayed name (300 ms debounce), and a type filter (`p-select`, "All types": System, Custom). Three buttons didn't fit at 320px in Russian, Tajik, or Uzbek.
- **Table** (`p-table`, rows tracked by id). Never scrolls sideways (B8).

  | Column | Content | Align | Shown from |
  |---|---|---|---|
  | Role | The name, as a link to the details page. Below `md`, the type badge and "3 users" under it | Start | Always |
  | Type | Badge: System (`bg-label-primary`) or Custom (`bg-label-secondary`) | Start | `md` |
  | Description | Muted, clamped to two lines, full text in `title`; "—" when empty | Start | `lg` |
  | Users | `userCount`, tabular | End | `md` |
  | Updated | Localized date, date and time in `title` | Start | `xl` |
  | Actions | `ti-key` Edit permissions, on every role that can have permissions (all but Student), then `ti-pencil` Edit and `ti-trash` Delete, custom roles only. All with tooltips. The key icon came with [15-permissions.md](./15-permissions.md) | End | Always |

- **Order:** system roles first, in the §B.2 order, then custom roles by name. No sortable headers and no paginator, because the list is short (D8).
- **URL state:** `q` and `type`, through `shared/list/list-params.ts`.

### Details: `/roles/:id`

A page rather than a modal, so a role has a link and the Permissions module has a place to land.

- **Header:** the role's name, breadcrumb Dashboard › Roles › Role. For custom roles: **Delete** (`btn-label-danger`) and **Edit** (primary).
- **Body** (restyled 2026-12-16 to match the group page):
  1. **Summary card,** three stat tiles: Type (`ti-shield-lock`, the badge), Users (`ti-users`, the count), and Updated (`ti-calendar-check`, the date).
  2. **About card:** the description with its line breaks, or "No description".
- **System role:** the About card's footer says "This is a built-in role. Its name can't be changed, and it can't be deleted." (`role="note"`), and there are no header actions.
- The count is not a link, and users aren't listed, until Users/Agents exists (D6).

### Create and edit

- **A modal** under [B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page): two fields, one section. One dialog for both, following Levels, titled "Create role" or "Edit role", with **Create** or **Save**.
- **Fields:** Name, then Description (a 3-row textarea). Nothing about permissions or users.
- **Opened from** the list header, the row, the empty state, and the details page.
- **Validation** (B6): errors after blur or a submit attempt, Save always enabled, first invalid field focused.
  - A name of only spaces counts as missing.
  - A duplicate, including a system role's stored name, shows on Name: "A role with this name already exists".
- **Saving and closing** follow B3 and B4: busy state, other failures in an alert at the top of the form, and `confirmDiscard()` when closing a dirty form.
- **Success:** the modal closes, the list or details page reloads, and a toast says "Role “*name*” created" or "… saved".

### Delete

Permanent, and for custom roles only (D4).

- **No users:** `ConfirmDialog` in the danger tone, "Delete “*name*”?" with "This role will be removed permanently."
- **In use:** `ConfirmDialog.alert()`, "Can't delete “*name*”" with "*N* users have this role. Give them another role first." Plural keys. Nothing changes.
- The service also refuses system roles and roles in use, because the count on screen can be out of date. A refusal for use shows the same alert and reloads.
- **Success:** a toast. From the list, focus moves to the results card. From the details page, back to the list.

### Role assignment

Assigning a role is part of managing a user, so it **belongs to Users/Agents** (§B.3), which is still a placeholder with no user record, list, or form. This feature builds no assignment UI (D6). The workflow the Users/Agents spec should start from:

1. The user form has a required **Role** field, a `p-select` listing roles by displayed name.
2. A user has exactly one role (D5).
3. It offers the staff roles: Admin, Main admin, Administrator, and custom roles. **Teacher and Student are never offered**, because the Teachers and Students pages already create those records.
4. Changing the role is an ordinary edit of the user, saved with the form.
5. Once it exists, the role's user count links to Users/Agents filtered by that role.

Who may give which role, and whether users may change their own, are for that spec to decide.

### States

| Where | State | What shows |
|---|---|---|
| List | First load, refresh, error | B7: spinner; dimmed table; error with **Try again** |
| List | No custom roles (Custom filter, no search) | `ti-shield-lock`, "No custom roles yet", and **Create role** |
| List | No roles at all | The same, with "No roles yet". Not expected, because system roles are seeded |
| List | No results | `ti-search`, and **Clear filters** |
| Details | Loading, error | B7 inside the page body, header shown |
| Details | Unknown id | The error state with a link back to Roles |
| Dialog | Saving, duplicate name, failure | Busy button; error on the field; alert in the form |
| Any | Confirmation | Delete, the delete-blocked alert, and discard changes |
| Any | Success | Toast (B5) |

A visually hidden live region announces the result count after each search or filter change, with plural keys.

### Authorization

- *For now* the mock user sees and can do everything, as in every other feature.
- Once Authentication exists, the route gets a guard, and the menu entry and actions are hidden without access, following [architecture.md → Routing and interfaces](../architecture.md#routing-and-interfaces). Permission keys come from the backend contract only.
- Roles control access for everyone, so the backend must enforce every rule here: who may manage roles, system roles being fixed, unique names, and the in-use check. Hiding UI is never access control.
- No app code may branch on a role's name or on `systemKey` to decide access. `systemKey` is only for labels and for locking the five rows.

### Compatibility with the Permissions module

- Permissions become a new card on `/roles/:id`, or a child route of it. The dialog, list, and `Role` fields don't change.
- Locking a system role covers its name, description, and existence. Whether its *permissions* can be edited is for that module.
- If Permissions needs its own page, the Roles link becomes a menu group holding both, and `/roles` stays the same.
- Built 2026-12-16 as a card on `/roles/:id` and the child route `/roles/:id/permissions`, for system roles too. See [15-permissions.md](./15-permissions.md).

### Mock and the service boundary

- **`RolesService`**, provided on the feature's parent route, is the only code that touches data: `list(search)`, `get(id)`, `create(changes)`, `update(id, changes)`, `remove(id)`. The duplicate, system-role, and in-use checks happen there. Moving to HTTP changes only this file.
- `list(search)` returns every role; `search` only triggers the review error below. The page filters and orders them, because system names are translated in the browser and a server search wouldn't match what the user sees (D8).
- **Latency** 300–600 ms. For review only, a search for `error` shows the error state.
- **Seed, sample only:** the five system roles, and two custom ones, one with users and one without, so both delete paths can be seen. User counts are sample numbers, with no user records behind them.

## Technical constraints

- **Folders:** `admin/features/roles/`, mirroring Levels: `roles.routes.ts` (lazy, claimed in `featureRoutes` at `roles`; one parent providing `RolesService`, with `''` and `:id` children), `pages/` (list, details), `components/` (toolbar, table, row actions, role dialog), `data/`.
- **Reuse:** `ConfirmDialog` (including `alert()`), `app-form-field`, `app-empty-state`, `Toasts`, `AdminPageHeader`, `list-params.ts`, `intl-format.ts`. Modals are `NgbModal` (B4), not PrimeNG's dialog, and pass `injector: inject(Injector)`.
- **PrimeNG:** `p-table`, `p-iconfield`, `pInputText`, and `p-select`, all already themed. No new dependencies, token modules, or shared components.
- **Icon:** `ti-shield-lock` is the one addition to `src/styles/icons.txt`. Regenerate the subset.
- **Text:** a `rolesPage` key group, `admin.nav.roles`, and `admin.actions.createRole`, in all four languages. The existing top-level `roles` group keeps role names only and gains the four missing ones. Map each `systemKey` to its key written in full, so `i18n:check` sees it.
- **Bundle:** everything in the lazy `roles` chunk.

## Out of scope

- **Permissions:** keys, the permission list, assigning them to roles, guards, and hiding UI by permission.
- **Assigning roles to users,** and listing a role's users (D6).
- **Authentication,** and replacing the mock user or their role label.
- **Defining the system roles:** what each may do, and where "top management" fits.
- **Translating custom role names or descriptions,** and copying, archiving, ranking, or inheriting roles.
- **Bulk actions, export, and change history.**

## Acceptance criteria

- **Roles** is in the sidebar under Management, highlighted on `/roles` and `/roles/:id`, in the expanded, rail, and off-canvas sidebars.
- `/roles` lists the five system roles first, then custom ones. Search matches the displayed name in each language. Search and type filter combine, survive a reload, and work with Back.
- System roles show no Edit or Delete on the list or details page, and the service refuses both.
- Create and edit work from every entry point, validate as above, reject a duplicate name on the field, show busy states, ask before discarding, and toast.
- Delete confirms for an unused role and is blocked with the alert for a role in use. Focus and navigation behave as above.
- Every state in the table above can be seen, except the two empty ones: the sample data always has system roles and one custom role in use.
- No permission UI, key, or check exists in the code.
- Four languages, light and dark, 320, 768, and 1280px, no overflow, no console errors.
- `npm run build` passes under budget, including `icons:check` and `i18n:check`. `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B and the Levels patterns (done). Built in one slice.
- **Decided** (user, 2026-12-16, every recommendation accepted; recorded in `product-overview.md` §B.2):
  - **D1 — Scope:** bring viewing, creating, and editing roles into the current phase. Permissions stay out.
  - **D2 — System roles:** the five seeded roles are view-only here.
  - **D3 — Fields:** name (required, unique, 60 characters) and description (optional, 300 characters), neither translated for custom roles.
  - **D4 — Delete:** permanent, custom roles only, blocked while any user has the role. Whether permissions can be deleted stays open.
  - **D5 — Role rules:** one role per user, and custom roles are for staff accounts only.
  - **D6 — Assignment:** built with Users/Agents, not here. Until then this page shows sample user counts.
  - **D7 — Menu:** a top-level **Roles** link at `/roles`, in Management after Users.
  - **D8 — Short list:** load all roles at once, in a fixed order, with no paginator or sortable headers. This departs from B8 and B9 and from the lazy-table rule in `code-standards.md`, for this page only. Permissions followed D8 until 2026-12-17, when the user asked for its list to be paginated ([15-permissions.md](./15-permissions.md)).
- **Still open, not blocking:** who may manage roles, and the permission keys; how Admin, Main admin, and Administrator differ, and whether "top management" is a role; whether a user changing role must sign in again (§A); the backend contract, including how it identifies system roles. `RolesService` is the only integration point.
- **Unblocks:** the Role field in Users/Agents, and the Permissions module.
