# Progress Tracker

## Current phase and goal

**Phase 0 — Foundation.** Goal: establish product documentation, the persistent `context/` structure, and the frontend dependency stack before any feature UI is built. No admin-panel feature code exists yet.

## Completed

- Analyzed two reference admin templates (TailwindAdmin, and primarily **Vuexy**, a Bootstrap 5 admin template) to define the target design system — see `ui-context.md`.
- Wrote root `product-overview.md` and `product-scope.md`: full functional requirements captured with Confirmed/Partially defined/TODO/Future tags; current phase (admin panel only) fenced off from future scope.
- Decided and installed the frontend dependency stack: `bootstrap@5.3.8` (already present), `@ng-bootstrap/ng-bootstrap@19.0.1`, `@popperjs/core@2.11.8`, `@angular/cdk@20.2.14`, `primeng@20.5.1-lts`, `@fontsource/public-sans@5.3.0`, `@tabler/icons-webfont@3.50.0` — all pinned to versions compatible with the installed Angular `20.3.34`. Verified with `npm audit` (0 vulnerabilities from these packages) and a clean `ng build` (443.72 kB initial bundle, under the 500 kB budget).
- Established this `context/` documentation structure (`CLAUDE.md`, the six context files, `context/features/README.md`).

## In progress

Nothing yet — no feature implementation has started.

## Next steps

1. Decide the Bootstrap-theming approach (CSS-variable overrides vs. importing Bootstrap's Sass source) — see `architecture.md` → Open architectural questions. This blocks implementing any of `ui-context.md`'s color/radius tokens.
2. Wire up global styles: import Public Sans and the Tabler icon webfont into `styles.scss`/`angular.json`, remove the Angular CLI placeholder content in `app.html`/`app.scss`.
3. Configure PrimeNG for actual use: add `provideAnimations()`/`provideAnimationsAsync()` and `providePrimeNG(...)` (unstyled/passthrough) to `app.config.ts`.
4. Write the first feature spec in `context/features/` (design system shell and/or authentication are the natural starting points) before implementing it.
5. Build the admin shell (sidebar + navbar layout, routing) per `ui-context.md`.

## Open questions

Carried from `product-overview.md` (not re-resolved here, just indexed):
- Student authentication method; student self-registration vs. admin-created.
- Password reset flow for all user types.
- Activation-code workflow/expiration rules.
- Whether role/permission deletion is supported.
- Whether Users/Agents, Teachers, Students share one underlying `User` model.
- Theme/task approval workflow and responsible roles; task-uniqueness definition.
- Preference (language/theme) account-vs-device scoping.
- AI Dashboard model-provider configuration/permissions/content.
- Teacher-rating scale/criteria/reporting format.
- Attendance workflow/statuses.
- Whether Progress/Teacher-Performance tracking ships at all.
- Accounting and full Lessons workflow — blocked on the missing `functional_requirement_education_platform.pdf`.

New, from this phase's work:
- Bootstrap theming approach (CSS vars vs. Sass source import) — unresolved.
- State-management approach (plain Signals+services vs. a store library) — unresolved, nothing installed.
- The proposed feature-folder structure in `code-standards.md` has not been confirmed with the user.
- Formal success criteria for the product (see `project-overview.md`) have not been defined.

## Important architecture decisions (already made)

- Zoneless change detection (`provideZonelessChangeDetection()`) — stays on; no Zone.js-dependent patterns.
- Standalone components + new control-flow syntax only.
- PrimeNG is scoped narrowly to complex widgets (data table, advanced selects), run unstyled — not a parallel design system to Bootstrap.
- `@ng-bootstrap/ng-bootstrap` covers ordinary interactive primitives (modals, dropdowns, tooltips, etc.) instead of PrimeNG, to avoid double-theming cost.

## Session notes to resume work

Nothing in `src/app` has been touched yet — it's still the exact `ng new` scaffold (confirmed by direct inspection: `app.html`/`app.scss` are placeholder content, `app.routes.ts` is `[]`, `styles.scss` is empty). Before writing any UI code, re-check this file plus `architecture.md` and `ui-context.md` for whether the open questions above (especially Bootstrap theming) have since been answered — if not, that's still the first real decision to make before the admin shell can be built.
