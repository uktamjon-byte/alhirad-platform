# Progress Tracker

## Current phase and goal

**Phase 0 — Foundation.** Goal: establish product documentation, the persistent `context/` structure, and the frontend dependency stack before any feature UI is built. The design system and admin shell are built; no business feature pages exist yet.

## Completed

- Analyzed two reference admin templates (TailwindAdmin, and primarily **Vuexy**, a Bootstrap 5 admin template) to define the target design system — see `ui-context.md`.
- Wrote root `product-overview.md` and `product-scope.md`: full functional requirements captured with Confirmed/Partially defined/TODO/Future tags; current phase (admin panel only) fenced off from future scope.
- Decided and installed the frontend dependency stack: `bootstrap@5.3.8` (already present), `@ng-bootstrap/ng-bootstrap@19.0.1`, `@popperjs/core@2.11.8`, `@angular/cdk@20.2.14`, `primeng@20.5.1-lts`, `@fontsource/public-sans@5.3.0`, `@tabler/icons-webfont@3.50.0` — all pinned to versions compatible with the installed Angular `20.3.34`. Verified with `npm audit` (0 vulnerabilities from these packages) and a clean `ng build` (443.72 kB initial bundle, under the 500 kB budget).
- Established this `context/` documentation structure (`CLAUDE.md`, the six context files, `context/features/README.md`).
- Wrote the first feature spec, [02-admin-dashboard-shell.md](./features/02-admin-dashboard-shell.md) (draft, not yet reviewed), from a direct inspection of the Vuexy page's HTML, CSS, and JS.
- Decided the design-system foundations (2026-11-04), recorded in `ui-context.md`: Bootstrap from Sass source, a Vuexy-based palette adjusted for WCAG AA, PrimeNG moving to community `20.4.0`, and a curated Tabler icon subset under the existing 500 kB budget.
- Wrote [01-design-system.md](./features/01-design-system.md). No code or config has changed yet.
- Implemented [01-design-system.md](./features/01-design-system.md) (2026-11-05): Bootstrap from Sass, tokens in both modes, Public Sans, the 23-icon subset with `scripts/icons.mjs`, the soft layer, avatar, and a temporary reference page at `/design-system`. PrimeNG is now community `20.4.0`. Initial bundle: 427.2 kB. `ng build`, `ng test`, and `icons:check` pass, and the page was checked in headless Chrome at 320, 768, and 1280px, with no overflow and no text below 4.5:1 in either mode.
- Implemented [02-admin-dashboard-shell.md](./features/02-admin-dashboard-shell.md) (2026-11-05): lazy admin layout, sidebar with rail and off-canvas modes, topbar with page search, language, theme, and user menu, page header, and a placeholder page on every route. Initial bundle: 470.38 kB, with `ng-bootstrap` and CDK in the lazy chunk. `npm run build`, `ng test` (43 specs), and `icons:check` pass. The production build was driven in headless Chrome with real mouse, keyboard, and touch input at 320 to 1500px in both modes: no overflow, no text below 4.5:1, no console errors.
- Added the supplied logo (2026-11-05) to the sidebar, rail, small-screen topbar, and favicon, as a vector trace with a separate dark-mode color. See [ui-context.md → Branding](./ui-context.md#branding).
- Refined the shell (2026-11-06): one-click theme toggle, a shared dropdown style and animation, animated sidebar groups, and stronger surface separation through the light page and border tokens. Topbar search was removed.
- Moved the breadcrumb into the topbar, deleted the search dialog, and deleted all spec files (2026-11-06). This project no longer has automated tests or test tooling; see [ai-workflow-rules.md](./ai-workflow-rules.md#verification-requirements-before-completing-a-task).
- Moved the light neutrals to the 230° slate hue of dark mode (2026-11-06): shadows use `$border-color-dark`, and the page and border are `#f2f3f7` and `#cfd5e1`. The earlier values leaned purple and read as reddish. Dark shadows stay near-black.
- Implemented [03-localization.md](./features/03-localization.md) (2026-11-06): English, Russian, Tajik, and Uzbek (Cyrillic) through Transloco, Noto Sans for Cyrillic, language and theme saved per browser, and `npm run i18n:check` in `prebuild`. Initial bundle: 475.44 kB. Checked in headless Chrome in all four languages at 320, 768, and 1280px.
- Removed the temporary design reference page at `/design-system` (2026-11-09), by user decision: the platform needs no reference page or route for it. `/design-system` now redirects to the dashboard like any unknown URL, and design is reviewed in the shell and feature pages. The `i18n.mjs` exclusion for it was removed too.
- Reviewed the routing, initialization, and i18n architecture (2026-11-12, findings W1–W9), and implemented [04-application-foundation.md](./features/04-application-foundation.md): a lazy shared route above every interface for i18n, language loading, and titles; `Preferences` in the root, restored by an app initializer instead of a `canActivate` guard; translated tab titles; a shared Not Found page replacing the unknown-URL redirect; the admin interface moved from `core/layout/` to `admin/` as its own lazy chunk; and a feature-first, placeholder-second route pattern. Initial bundle: 474.09 kB (+1.73 kB). `npm run build` passes, and 17 of 18 checks pass in headless Chrome against the production build. The one failure is a known limit: the theme applies before any lazy chunk, but about 10 ms after the first paint. See [architecture.md → Routing and interfaces](./architecture.md#routing-and-interfaces).
- Reworked the topbar (2026-11-17): the breadcrumb moved back below the page title, the topbar logo was removed below `xl`, and a time-of-day greeting with the date fills the topbar from `xl`, with a one-time entrance animation. The new Russian, Tajik, and Uzbek greetings need a native speaker's check. Restyled the greeting icon the same day as one colored scene per time of day, and fixed its animation, which had never run: Angular scoped the keyframe names but not references inside `@media` (see `code-standards.md`). Removed a stray duplicate of `admin/navigation.ts` from `core/layout/`.
- Adopted a concise feature-spec format (2026-11-05): six sections, with permanent rules and evidence kept in the global context files. See [features/README.md](./features/README.md). Both current specs follow it.

## In progress

Nothing in progress. The design system and the admin shell (`/dashboard`) are ready for review, and their changes are uncommitted.

## Next steps

1. Review the shell and confirm the assumptions listed below.
2. Have native speakers review `tg.json` and `uz-Cyrl.json`.
3. Configure PrimeNG when the first data table needs it (the shell doesn't), per [architecture.md](./architecture.md#styling-and-build-decisions).

## Open questions

Carried from `product-overview.md` (not re-resolved here, just indexed):
- Student authentication method; student self-registration vs. admin-created.
- Password reset flow for all user types.
- Activation-code workflow/expiration rules.
- Whether role/permission deletion is supported.
- Whether Users/Agents, Teachers, Students share one underlying `User` model.
- Theme/task approval workflow and responsible roles; task-uniqueness definition.
- Preference (language/theme) account-vs-device scoping. Interim: saved per browser.
- AI Dashboard model-provider configuration/permissions/content.
- Teacher-rating scale/criteria/reporting format.
- Attendance workflow/statuses.
- Whether Progress/Teacher-Performance tracking ships at all.
- Accounting and full Lessons workflow — blocked on the missing `functional_requirement_education_platform.pdf`.

New, from this phase's work:
- State-management approach (plain Signals+services vs. a store library) — unresolved, nothing installed.
- Formal success criteria for the product (see `project-overview.md`) have not been defined.

New, from the admin dashboard shell. An interim keeps the build moving and isn't a decision. "System" theme is in [ui-context.md → Open items](./ui-context.md#open-items).

| Question | Why it matters | Interim |
|---|---|---|
| Should topbar search return, and what should it cover? | Removed and deleted on 2026-11-06. Entity search would need a backend and permission filtering. | No search |
| Do list pages keep actions in the page header, or in the table toolbar as Vuexy does? | Decides the pattern for every list page. | Page header |
| Which roles see which menu items and actions, and what are the permission keys? | Only the §B.3, §B.6, §B.9, and §B.12 constraints are defined. | Mock user sees everything |
| Should Lessons have a menu entry? | Attendance (§B.13) happens "after a lesson starts", but Lessons is blocked on the missing PDF. | No Lessons entry; Attendance is a placeholder |
| Should Roles & Permissions have a read-only page this phase? | Only enforcement is current-phase. | No menu item |
| Do we want a footer, and what goes in it? | Vuexy's holds only vendor links; ours has no defined content. | No footer |
| What are "top management" in the role model, and how do Admin, Main admin, and Administrator differ? | §A, §B.3, and §B.12 use the term, but the §B.2 role list doesn't. Role labels and menu filtering depend on it. | Mock role "Administrator" |
| How should dates and numbers be formatted per language? | Nothing shows them yet. Transloco has a locale plugin, or `Intl` can be used directly. | Decide with the first feature that needs it |
| How should plurals work? | Russian has several plural forms, and Transloco needs a plugin for them. | Decide with the first text that needs it |
| Should sidebar collapse persist across reloads? | It isn't listed under Preferences. Vuexy saves it to `localStorage`, on desktop only. | Not persisted |

Shell assumptions to confirm:
- Sidebar sections, order, labels, and route paths are as in the shell spec.
- The shell is reachable without login until Authentication exists.
- Log out is a stub that does nothing visible.
- Page action buttons are enabled for styling review, with stub handlers.
- The page header is wanted despite having no Vuexy counterpart.
- When an overlay closes because of navigation (a sidebar item), focus goes to the page's `h1`, not back to the trigger. The shell spec asks for both; every other close returns focus to the trigger.

New, from the design system work:
- Design items, with interims, in [ui-context.md → Open items](./ui-context.md#open-items): control-border contrast (WCAG 1.4.11), form control and table surfaces, "System" theme, product name spelling, logo versus `primary` color.

## Important architecture decisions (already made)

- Zoneless change detection (`provideZonelessChangeDetection()`) — stays on; no Zone.js-dependent patterns.
- Standalone components + new control-flow syntax only.
- PrimeNG is scoped narrowly to complex widgets (data table, advanced selects), run unstyled — not a parallel design system to Bootstrap.
- `@ng-bootstrap/ng-bootstrap` covers ordinary interactive primitives (modals, dropdowns, tooltips, etc.) instead of PrimeNG, to avoid double-theming cost.
- Bootstrap is compiled from Sass source, with tokens as Sass variables.
- The 500 kB initial budget stays, which requires an icon subset and a lazy-loaded shell.
- Folders: `core/` for the shared foundation, one folder per interface (`admin/` now), `shared/ui/` for reusable UI, `features/` for business features. See [code-standards.md](./code-standards.md#project-file-and-folder-organization).
- Every interface sits under one lazy shared route that owns i18n, language loading, and titles. Guards decide access only; Not Found and Access Denied are separate pages. See [architecture.md](./architecture.md#routing-and-interfaces).
- The product name is "alhirad AI" for now, with the logo mark in the sidebar. See [ui-context.md → Branding](./ui-context.md#branding).
- Staff notifications are out of scope for the MVP shell.
- Interface languages are English, Russian, Tajik, and Uzbek in Cyrillic, through Transloco, with every component localized. See [code-standards.md](./code-standards.md#localization).

## Session notes to resume work

The design system and admin shell are in place. Every admin route renders `admin/placeholder-page/` until its feature replaces it, through `featureRoutes` in `admin/admin.routes.ts`. Before writing any UI code, re-check this file plus `architecture.md` and `ui-context.md` for whether the open questions above have since been answered. No spec exists yet for the next feature.
