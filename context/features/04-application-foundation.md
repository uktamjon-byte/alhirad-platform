# 04. Application Foundation

## Purpose

Give every interface (admin now; authentication and student later) one shared foundation for preferences, localization, page titles, and the Not Found page, so each interface owns only its own layout, navigation, and routes. Decided in the architecture review of 2026-11-12 (findings W1–W9). **Implemented 2026-11-12.**

## Scope and requirements

- **Preferences** are restored at app start, before the first render, from a root service with no Transloco dependency.
- **Localization** lives on one lazy parent route above every interface, so there is one Transloco instance. A resolver loads the saved language before the first render, and Transloco follows later language changes.
- **Page titles:** each route sets a translation key in Angular's `title`. The tab shows `<Page> · alhirad AI`, updates on navigation and on language change, and falls back to `alhirad AI`.
- **Not Found:** unknown URLs show a shared page outside every layout, localized and themed, with a link to `/`, where the app decides each user's landing page.
- **Admin interface** moves from `core/layout/` to `src/app/admin/`, as its own lazy chunk. URLs don't change. The logo moves to `shared/ui/logo/`.
- **Placeholder migration:** real feature routes are listed first, and placeholders are generated only for pages no feature has claimed.

## Technical constraints

- Routing and folder rules are in [architecture.md](../architecture.md#routing-and-interfaces) and [code-standards.md](../code-standards.md#project-file-and-folder-organization).
- Transloco and admin code stay out of the initial bundle.
- Guards decide access only. Setup runs in the app initializer and the language resolver.
- The language resolver always resolves `true`, so a failed download never blocks navigation.

## Out of scope

- Login, the student interface, guards, sessions, and permissions.
- A 403 Access Denied page. Built later, with [15-permissions.md](./15-permissions.md), as a separate page that shares only presentation with Not Found.
- An inline theme script in `index.html`. See [architecture.md](../architecture.md#routing-and-interfaces).
- Data-driven breadcrumbs and readonly navigation types, which come with detail pages and permission filtering.

## Acceptance criteria

- Every existing admin URL, including deep links such as `/users/agents`, renders as before inside the admin layout.
- `/`, and only `/`, redirects to `/dashboard` (since [15-permissions.md](./15-permissions.md), to the first page in the menu the user may open). Unknown URLs, including `/users`, show Not Found without the admin layout, in the saved language and theme.
- Saved dark mode and language apply on reload, and switching language updates all text and the tab title.
- The tab title follows the format above on every route, including Not Found.
- A failed language download still renders the app, in English.
- `npm run build` passes, with the icon and translation checks, and stays under the initial budget.

## Dependencies

- **Needs:** [02-admin-dashboard-shell.md](./02-admin-dashboard-shell.md) and [03-localization.md](./03-localization.md).
- **Unblocks:** Authentication (a public login route on the shared parent) and every feature route.
