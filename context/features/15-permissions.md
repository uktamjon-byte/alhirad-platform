# 15. Permissions Management

## Purpose

Staff view, create, edit, and delete permissions, and give them to roles. Permissions decide which sidebar links, pages, and buttons a user gets ([product-overview.md](../../product-overview.md) §B.2). This phase builds the frontend against an in-memory mock. **Written and approved 2026-12-16 (D1–D10). All four slices are built. See [Build order](#technical-constraints).**

## Scope and requirements

### What exists today

- **No authentication or authorization code:** no login, session, `HttpClient`, guard, or permission check. The signed-in user is `mockUser`, whose role is only a label.
- **The sidebar is fixed in code.** `admin-navigation.ts` holds a constant with 13 pages in four sections and one group (Users). `AdminSidebar` renders it, and `admin.routes.ts` builds placeholder routes from it. Labels are translation keys. Nesting stops at one level.
- **Routes and icons are fixed at build time.** An address with no Angular route shows Not Found, and an icon missing from `icons.txt` renders blank.
- **Buttons have no identity.** Each one is plain markup in its feature.
- Until 2026-12-16, §B.2 tagged this feature as Future, and deleting permissions as a TODO (D1, D7).

So a permission created in the browser can only control something the code already knows about. The rest of this spec follows from that.

### Targets: what a permission can control

A **target** is a page or action registered in code under a stable id. The list of targets is the **catalogue**. A permission always controls exactly one target, and a target has at most one permission (D2).

| | Page access | Action |
|---|---|---|
| Question it answers | Can the user open this page? | Can the user do this on the page? |
| Controls | The sidebar link **and** the page's route, including its details pages (D3) | Every button or link for that action, and its form route, such as `/groups/new` |
| Id | `<module>:view`, such as `library:view` | `<module>:<action>`, such as `library:delete` |
| Badge | `bg-label-info` "Page access" | `bg-label-secondary` "Action" |

- A **module** is an admin page, such as Library or Groups. Modules come from the catalogue and aren't edited here.
- One action has one target wherever it appears. Create group on the Dashboard, the Groups header, and the empty state are all `groups:create`.
- Opening a link and opening its page are never separate permissions. A hidden link with an open page would only look protected.
- **Not targets:** Cancel, Try again, filters, theme, language, and log out.

**Initial catalogue**, taken from the buttons that exist:

| Module | Page | Actions |
|---|---|---|
| Teachers, Students, Groups, Themes, Levels, Roles | Yes | `create`, `edit`, `delete` |
| Library | Yes | `upload`, `edit`, `download` (with open), `delete` |
| AI Dashboard | Yes | `changeDefaults` |
| Permissions | Yes | `create`, `edit`, `delete`, `assign` |
| Dashboard, Teacher Ratings | Yes | — |
| Users/Agents, Attendance, Tasks | Yes (placeholders) | Added when each feature is built |
| My Profile | Yes, with no menu entry | — |

Theme approval isn't listed, because that action doesn't exist yet. **These ids are the frontend's own.** The real keys come from the backend contract. They use a colon because `i18n:check` would read `library.delete` as a translation key.

### Data model (interim view models, not an API contract)

**`Permission`**

| Field | Rules |
|---|---|
| `id` | Set by the service |
| `key` | The target's id. Unique, and never changes after creation |
| `system` | `true` when seeded at deployment, `false` when created here |
| `name` | Required, trimmed, at most 60 characters. System names are translated; custom names are shown as entered |
| `description` | Optional, trimmed, at most 300 characters |
| `menuEntry` | Only when the permission added a sidebar link; otherwise `null` |
| `updatedAt` | Set by the service |

Type, module, and action aren't stored. They come from the target.

**`MenuEntry`** (a sidebar link added with a permission)

| Field | Rules |
|---|---|
| `route` | The target page's route, read-only |
| `labels` | English required; Russian, Tajik, and Uzbek optional, falling back to English (D5). At most 40 characters each |
| `parent` | A sidebar section, or an existing group such as Users |
| `icon` | Required directly under a section. Not used inside a group, because nested links show a bullet |

**`RolePermission`** is a pair of `roleId` and `permissionId`.

**Relationships:** user → one role → many permissions → one target each. There are no per-user permissions. `Role` gets no new field, as [14-roles.md](./14-roles.md#compatibility-with-the-permissions-module) planned.

### Menu and routes for this feature

- The **Roles** link becomes a group, **Roles & permissions** (`ti-shield-lock`), holding Roles (`/roles`) and Permissions (`/permissions`). Addresses don't change. Breadcrumbs gain the group name as plain text, as under Users.
- **Routes:** `/permissions`, `/permissions/new`, `/permissions/:id`, `/permissions/:id/edit`, and `/roles/:id/permissions`.

### List: `/permissions`

- **Header:** Permissions, with one primary action, **Create permission** (`ti-plus`).
- **Toolbar:** search on name and key (300 ms debounce), and two `p-select` filters: Module, and Action (Page access first, then Create, Edit, and so on). State is kept in the URL as `q`, `module`, `action`, `page`, and `size`.
- **Table:** `p-table` grouped under module subheadings, in sidebar order, with page access first in each group. It loads whole and has no sorting, for the same reasons as Roles (14-roles.md, D8), but it is **paginated** in the browser (user, 2026-12-17, because the list can grow; this reverses D8 for Permissions). A `p-paginator` sits under the table, with 10, 25, or 50 rows and the range text (B9). Search and filters return to page 1, and a page past the end goes to the last one. A module split across pages repeats its heading.

  | Column | Content | Shown from |
  |---|---|---|
  | Permission | Name as a link (system names read "Library: Delete"), the key in muted text under it. Below `md`, also the type badge and role count | Always |
  | Type | Page access or Action | `md` |
  | Description | Muted, two lines | `xl` |
  | Source | System or Custom, as on Roles | `lg` |
  | Roles | Number of roles that have it | `md` |
  | Actions | Edit and Delete, custom permissions only | Always |

### Details: `/permissions/:id`

- **Summary card:** type, module, source, and updated date.
- **About card:** the description, the key, and what it controls: the page, and its sidebar link if it has one.
- **Roles card:** the roles that have it, each linking to that role's permissions. Assignment is changed there, not here.
- Custom permissions have Edit and Delete in the header. A system one has the note "This is a built-in permission. It can't be edited or deleted."

### Create and edit

A full page, because it has several sections ([B10](./01-design-system.md#b10-create-and-edit-modal-or-full-page)).

1. **What it controls.** Choose Page access or Action, then a module, then the target. Only targets with no permission yet are offered, with a help line saying so. The key is shown read-only.
2. **Sidebar link,** for Page access only:
   - The page is already in the sidebar: its entry is shown read-only, with "This permission will control the existing link." No entry is created.
   - The page isn't in the sidebar: an **Add to the sidebar** checkbox reveals the label, parent, and icon fields, with the route read-only.
3. **Details.** Name, prefilled from the target until the user changes it, and description.
4. **Roles.** Optional checkboxes. If none is chosen, a warning says "Until a role has this permission, nobody will see *target*." Creating a permission hides its target from every role without it, so the choice belongs here.

**Edit** changes the name, description, and sidebar link fields, and can add or remove the added link. The target and key are fixed: to control something else, create another permission. Roles are changed on the role.

### Assigning permissions to a role

- **`/roles/:id`** gains a **Permissions** card: how many the role has, by module, and an **Edit permissions** button. It shows for system roles too (D6).
- **The editor is also reachable** from an **Edit permissions** button in the role page's header, and a `ti-key` icon on each row of the Roles list (user, 2026-12-17, because the card alone was hard to find). Both are hidden for a role that can have no permission and for a user without `permissions:assign`.
- **`/roles/:id/permissions`** is a full page with one block per module. Each block has the module name, a Page access checkbox, its action checkboxes, and a select-all checkbox that can show a mixed state. A search box keeps or hides whole modules, without clearing choices.
- **Actions need their page (D8).** Ticking an action also ticks Page access for that module, if that permission exists. Clearing Page access clears the module's actions. The change is visible and announced. The create form applies the same rule to the roles chosen there.
- Nothing is saved until **Save**, which sends the whole set. Success returns to the role with a toast. Leaving with changes asks "Discard changes?".
- Removing a permission from the signed-in user's own role asks for confirmation first, and lists what they will lose.

### Sidebar integration

The sidebar stays one component with one source.

- `admin-navigation.ts` still defines every built-in entry. Each section and group has a stable `id`, which an added link names as its parent. Links match their page target by route.
- One pure function builds the menu: built-in entries, plus added ones at the end of their parent, minus those the user can't open. Empty groups and sections disappear. `AdminSidebar` renders its result, so the expanded, rail, and off-canvas sidebars all follow.
- Placeholder routes and breadcrumbs keep using the built-in constant only. An added link never creates a route.
- **No duplicates:** a route has at most one entry, built-in or added. The form only offers a new link for a page without one, and the service refuses a second.
- **Built-in entries can't be edited, moved, or deleted here.** There is no reordering, and no creating of groups or sections.
- **Only existing pages can be linked (D4).** Today the only page without a menu entry is My Profile. Adding a link becomes useful as new pages ship. A page that doesn't exist can't be linked, because the link would open Not Found, and [the workflow rules](../ai-workflow-rules.md#feature-scoping-rules) forbid links to unbuilt areas.

### Button and action checks

- Features ask one question: `access.can('library:delete')`, a signal-based check used directly in `@if`. They pass the target id, never a role or a permission name. No directive or wrapper component.
- Without access the action is **hidden**, not disabled ([B2](./01-design-system.md)). An actions column with nothing in it is left out.
- **Links follow the same rule.** A Dashboard widget shows only with access to the module it summarizes (§B.1). A name that links to a page the user can't open becomes plain text.
- **A target with no permission is open to everyone in the admin panel (D9),** as everything is today. Creating its first permission closes it.

### Route guards and Access Denied

- A guard on each page route checks page access. `new` and `:id/edit` routes check their action instead, and `/roles/:id/permissions` checks `permissions:assign`.
- A refused route goes to an **Access Denied** page, never to Not Found ([architecture.md](../architecture.md#routing-and-interfaces)). It shares Not Found's presentation.
- `/` opens the first page in the menu the user may open, so a user without Dashboard access isn't stuck. With no page at all, Access Denied shows without a home link.
- Access is loaded before the first guard decides. If loading fails, an error with **Try again** shows. It never falls back to full access. **Comes with Authentication:** the mock is in memory, so there is nothing to load or fail yet.

### Validation and restrictions

| Rule | Result |
|---|---|
| No target, name, English label, parent, or required icon | Error on the field (B6) |
| The target got a permission in the meantime | On the target field: "This already has a permission" |
| The route got a menu entry in the meantime | On the sidebar section: "This page is already in the sidebar" |
| Editing or deleting a system permission | Not offered, and refused by the service |
| Deleting a permission that roles have (D7) | `ConfirmDialog.alert()`: "Can't delete “*name*”", "*N* roles have this permission. Remove it from them first." |
| Deleting an unused custom permission | Danger confirmation. It says that everyone will be able to open or use *target* again, and that the added sidebar link, if any, is removed |
| Taking `permissions:view` or `permissions:assign` from the last role that has both. A role that no user has doesn't count, because then nobody could manage permissions | Refused, with a message above the list |
| Giving Teacher Ratings to Teacher, or any admin permission to Student (D10) | Checkbox disabled with a reason, and refused by the service. Student has no editor at all, only a note |

Deletion is permanent.

### States

| Where | State | What shows |
|---|---|---|
| Lists, details, forms | Loading, refresh, error | B7 |
| List | Empty | `ti-key`, "No permissions yet", and Create permission. Not expected, because system ones are seeded |
| List, role editor | No results | `ti-search` and **Clear filters** |
| Create | Every target has a permission | "Everything already has a permission", with a link back to the list |
| Details, edit, role editor | Unknown id | Error state with a link back |
| Details | No role has it | "No role has this permission yet" |
| Role page | Only the Permissions card failed | The error inside that card, with Try again |
| Forms | Saving, failure | Busy button; alert at the top of the form |
| Any | Confirmation | Delete, delete blocked, own-role change, discard changes |
| Any | Success | Toast |

### Who enforces what

| Frontend | Backend |
|---|---|
| Hides links, buttons, and widgets | Checks every request itself, whatever the interface shows |
| Guards routes and shows Access Denied | Returns 401 or 403, and leaves out data the user may not see |
| Shows the rules above early, for convenience | Enforces every rule above: unique keys, system items, in-use, last manager, D10 |
| Reads the user's permissions | Owns seeded permissions, real keys, and the user's role and permissions |

**A permission created here protects data only if the backend checks the same target.** The catalogue must therefore be agreed with the backend, and a new target needs a change on both sides. Until then permissions only change what the interface shows, and must not be presented as security.

### Mock and the service boundary

- **`PermissionsService`** is the only code that touches permissions, assignments, and added menu entries. Moving to HTTP changes only this file. Latency is 300–600 ms, and a search for `error` shows the error state, as in Roles.
- **Seed, sample only:** system permissions for every page with a menu entry and most actions, leaving a few targets free so that creating can be tried, and two custom ones, one in use and one not. Admin, Main admin, and Administrator have everything except the unused one. Other roles get small sample sets that are **not** a proposed role matrix.
- The mock user has the Administrator role's permissions, so changing that role updates the menu and buttons at once. Nothing survives a reload.

## Technical constraints

- **Folders:** pages in `admin/features/permissions/`. The catalogue, `PermissionsService`, access check, and guard go in `admin/access/`, because the sidebar, Roles, and every feature use them. They are provided on the admin route, and so is `RolesService`, which permissions need for the list of roles. When Authentication arrives, only the source of the user's permissions moves to the session service in `core/auth/`.
- **Nobody branches on a role's name or `systemKey`** (14-roles.md). For D10, the service tells the page which checkboxes are locked.
- **Reuse:** `p-table` with its built-in row grouping, `p-select`, `p-iconfield`, Bootstrap `form-check` checkboxes, `app-form-field`, `ConfirmDialog`, `app-empty-state`, `Toasts`, `AdminPageHeader`, `unsavedChangesGuard`, and `list-params.ts`. No new dependency, PrimeNG token module, or shared component.
- **Icons:** add `ti-key`. The icon choices are a short fixed list from `icons.txt`, written in full so `icons:check` sees them.
- **Text:** a `permissions` key group, the new menu and Access Denied keys, and catalogue labels, in all four languages. An added link's label is data, so the sidebar picks it by language instead of using the pipe.
- **Bundle:** pages stay in lazy chunks. `admin/access/` joins the admin chunk, not the initial one.

**Build order,** each slice checked and reviewed on its own:

1. **Built 2026-12-16:** catalogue, service, and the permission list, details, create, edit, and delete, with added links shown in the sidebar. Nothing was hidden or blocked yet.
2. **Built 2026-12-16:** role assignment, on both role pages.
3. **Built 2026-12-16:** sidebar filtering, guards, and Access Denied, at `/access-denied`, and at `/no-access` for a user who can open no page.
4. **Built 2026-12-17:** button and link checks across the existing features and Dashboard widgets.
   - Every create, edit, delete, upload, and download control asks `access.can()`. An actions column with nothing left is left out, in Library's grid too, and Library ignores dropped files without upload.
   - Names that link into another module, breadcrumbs, and the topbar's My Profile become plain text or disappear without page access. Breadcrumbs, built from data, use `Access.canOpen(route)`.
   - The Dashboard shows a widget, slide, tile, or quick action only with access to its module or action, and doesn't load hidden widgets. A widget whose partner is hidden takes the whole row.
   - The AI Dashboard shows the default model as text without `aiDashboard:changeDefaults`, and its link to the theme form needs `themes:create`.
   - **Open:** the group, student, and teacher forms' pickers list students or groups to anyone who may edit, even without access to those pages. Whether that needs its own rule is undecided.

## Out of scope

- **Login, sessions, and JWT handling,** and any backend API.
- **The role matrix:** which real role gets which permission.
- **Per-user permissions, role inheritance, and record-level rules,** such as "only their own groups", and field-level edit rights (§B.3).
- **Creating pages, buttons, modules, groups, or sections** from the interface, external links, and reordering the menu.
- **Bulk actions, copying a role's permissions, export, and change history.**
- **The student interface.**

## Acceptance criteria

- Every catalogue target appears either in the permission list or in the create form, never in both.
- Search and both filters combine, survive a reload, and work with Back. Groups follow the sidebar order.
- Creating for a page already in the sidebar adds no second link. Creating for a page without a link, with the box ticked, adds one in the chosen place, with the right label in each language.
- Every restriction in the validation table holds in the page and in the service.
- Saving a role's permissions changes the signed-in role's sidebar in all three forms, its buttons, and its routes without a reload. Empty groups and sections disappear.
- Opening a forbidden address shows Access Denied, and an unknown one still shows Not Found.
- Existing Roles behavior is unchanged except for its menu position and breadcrumb. Placeholder pages still work.
- No feature checks a role name, and no text claims that hiding something protects it.
- Every state above can be seen, except the empty list.
- Four languages, light and dark, 320, 768, and 1280px, keyboard use, no overflow, no console errors.
- `npm run build` passes under budget. `progress-tracker.md` and the affected context files are updated.

## Dependencies

- **Needs:** Roles (built). Real enforcement also needs Authentication and the backend.
- **Decided** (user, 2026-12-16, every recommendation accepted; recorded in `product-overview.md` §B.2):
  - **D1 — Scope:** move creating permissions, editing them, and assigning them to roles from Future into the current phase.
  - **D2 — Targets:** a permission always controls one page or action registered in code, with at most one permission per target and the key taken from it. The alternative, free-text keys, allows permissions that control nothing.
  - **D3 — Page access:** one permission covers both the sidebar link and the page itself.
  - **D4 — New links:** only to pages that exist. A developer adds the page first.
  - **D5 — Link labels:** English required, the other three languages optional.
  - **D6 — System roles:** their permissions can be edited, though their names can't. Locking them would hide every newly controlled item from all five.
  - **D7 — Delete:** custom permissions only, permanent, and blocked while any role has one.
  - **D8 — Actions need their page:** ticking an action also gives page access, and removing page access removes the actions.
  - **D9 — No permission yet:** the target stays open to everyone. The alternative, hidden by default, is stricter but empties the panel until everything is set up.
  - **D10 — Fixed limits:** Teacher can never get Teacher Ratings (§B.12), and Student gets no admin permissions.
- **Still open, not blocking the mock:**
  - The backend contract: real keys, how the catalogue is shared, and how 403 is returned.
  - What the backend does with a request that no permission covers.
  - Which roles may manage permissions, and whether someone may give a permission they don't have.
  - When a change reaches users who are already signed in.
  - The real role matrix, including how Admin, Main admin, and Administrator differ.
- **Unblocks:** action visibility in every built feature, Dashboard widgets by role, and guards for Authentication.
