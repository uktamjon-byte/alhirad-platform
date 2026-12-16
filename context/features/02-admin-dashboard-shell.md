# 02. Admin Dashboard Shell

## Purpose

Build the persistent frame around every admin page: sidebar, topbar, and page header, with routing between placeholder pages and mock data. It gives later features a place to plug in and has no feature content of its own ([product-scope.md](../../product-scope.md) §1). **Implemented 2026-11-05.**

## Scope and requirements

Visual and responsive rules are in [ui-context.md](../ui-context.md#layout-patterns-and-reusable-ui-conventions).

**Routes and sidebar.** One placeholder page is reused by every route, and `/` redirects to `/dashboard`. Unknown URLs redirected there too until 2026-11-12, when the shared Not Found page replaced that ([04-application-foundation.md](./04-application-foundation.md)). Sections, labels, and paths below are proposed.

| Section | Item | Icon | Route | Primary action |
|---|---|---|---|---|
| — | Dashboard | `ti-smart-home` | `/dashboard` | None |
| Management | Users (group, toggle only) | `ti-users` | None | — |
| | ↳ Users / Agents | Bullet | `/users/agents` | Add user |
| | ↳ Teachers | Bullet | `/users/teachers` | Add teacher |
| | ↳ Students | Bullet | `/users/students` | Add student |
| | Groups | `ti-users-group` | `/groups` | Create group |
| | Attendance | `ti-calendar-check` | `/attendance` | None |
| Education | Themes | `ti-category` | `/themes` | Create theme |
| | Levels | `ti-stairs-up` | `/levels` | Add level |
| | Tasks | `ti-checklist` | `/tasks` | Create task; secondary: Generate with AI (`ti-sparkles`) |
| | Library | `ti-books` | `/library` | Upload file (`ti-upload`) |
| Insights | Teacher Ratings | `ti-star` | `/teacher-ratings` | None |
| | AI Dashboard | `ti-sparkles` | `/ai-dashboard` | None |

"Add" and "Create" actions use `ti-plus`. My Profile (`/profile`) has no sidebar entry and no actions.

- Clicking a group header only toggles it, and its chevron rotates. Deep links open the group with the child active.
- At `xl` and above, a toggle in the sidebar header collapses it to a rail and expands it again. Below `xl`, the menu button (`ti-menu-2`) opens it off-canvas with a backdrop and scroll lock. Tapping an item navigates and closes it; the close button (`ti-x`), a backdrop tap, or `Esc` closes it without navigating.
- The brand is the logo mark with the text "alhirad AI" in the sidebar header, linking to `/dashboard`. The collapsed rail shows the mark alone. See [Branding](../ui-context.md#branding).

**Topbar**, left to right:

- **Menu button:** below `xl` only. The topbar has no logo; the brand stays in the sidebar, including off-canvas.
- **Greeting:** `xl` and above only. See [Topbar greeting](../ui-context.md#topbar-greeting).
- **Language (`ti-language`):** see [03-localization.md](./03-localization.md). The selection shows as active with `ti-check`.
- **Theme:** one button that toggles between light and dark on click, with no menu. Shows `ti-sun` in light mode and `ti-moon` in dark mode. Sets `data-bs-theme` on `<html>` immediately.
- **User menu:** soft-initials avatar, name, and role, then My Profile (`ti-user`), a divider, and Log out (`ti-logout`, a stub).

**Page header:** title with the breadcrumb below it, and actions with stub handlers.

**Mock user:** Aziza Karimova (first name Aziza, for the greeting), `aziza.karimova@example.com`, Administrator, initials AK.

## Technical constraints

- Shell components live in `src/app/admin/` (moved from `core/layout/` on 2026-11-12): admin layout, sidebar, topbar, and page header. See the [folder convention](../code-standards.md#project-file-and-folder-organization).
- The shell route is lazy-loaded. See the [bundle budget](../architecture.md#styling-and-build-decisions).
- Use `ngbDropdown` and `NgbOffcanvas`, which renders the same nav component as the desktop sidebar.
- Build the topbar's controls as one end-aligned group, so a notifications control can be added later without restructuring. Add no placeholder for it now.
- Define navigation in one list that feeds the sidebar and breadcrumbs, so permission filtering can later be added in one place.
- Keep sidebar state in `signal()`s on the shell layout component, passed by inputs and outputs. This doesn't settle the state-management question in `architecture.md`.
- Keep preference storage swappable ([product-scope.md](../../product-scope.md) §3).
- Get the breakpoint from CDK `BreakpointObserver` via `toSignal`.
- Title and breadcrumb come from the route: the page header reads the breadcrumb from the page's own route `data`. Each page supplies its own actions, so no shared "current page" state is needed.
- Put mock data in one clearly labelled file, with emails on `example.com`. Its types are UI view models, not API contracts.
- Every icon here is in the [initial allowlist](../ui-context.md#initial-allowlist). Add any new one there first.

## Out of scope

- Topbar search, removed on 2026-11-06.
- Staff notifications: no bell, dropdown, placeholder, or sample notification content.
- Login, JWT handling, guards, real logout, and real permission enforcement.
- Page content: dashboard widgets, tables, and forms.
- Any backend call.
- Menu entries for Lessons and Accounting (blocked on the missing PDF), Progress, Parent Communication, and Permissions. Roles got an entry on 2026-12-16 with [14-roles.md](./14-roles.md). Preferences has no page; Profile lives in the user menu.
- Theme-level "Generate with AI": §B.5 confirms AI generation of descriptions only, so it belongs in the theme editor.
- From Vuexy: template menu content, `Export`, Settings, Billing, Pricing, FAQ, online status, shortcuts grid, accordion menu behavior, and swipe gestures.

## Acceptance criteria

- Every route renders the placeholder with the correct title, breadcrumb, actions, and active sidebar state, including on deep links.
- The sidebar collapses, expands temporarily over content on hover or focus, and restores correctly across `xl`.
- Off-canvas opens and closes in every listed way, and returns focus to the menu button.
- The theme button toggles in both directions, and its icon and label follow.
- Dropdowns and sidebar groups animate open and closed without jumping, and don't animate under `prefers-reduced-motion`.
- Paper surfaces are visibly separated from the page in both modes.
- No notification UI or sample notification content appears anywhere.
- The sidebar shows the logo and "alhirad AI", the rail shows the logo alone, and the logo stays visible in dark mode. The topbar shows no logo at any width.
- From `xl`, the topbar greets the user by first name with the date, in every language, and the entrance plays once and not under `prefers-reduced-motion`.
- Light and dark switch immediately across the whole shell.
- The layout has no horizontal scroll at 320px, and dropdowns fit the viewport.
- The accessibility baseline in `ui-context.md` is met.
- `ng build` stays within the initial budget.

## Dependencies

- **Needs first:** [01-design-system.md](./01-design-system.md).
- **Blocking decisions:** none. Non-blocking questions and assumptions to confirm are in [progress-tracker.md](../progress-tracker.md#open-questions).
- **Unblocks:** Authentication (guards, real user, logout), permission-aware UI, Preferences, and each feature page, which replaces its placeholder and supplies real actions.
