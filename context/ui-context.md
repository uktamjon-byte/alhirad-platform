# UI Context

**Primary visual reference: the Vuexy Bootstrap 5 admin template** (analyzed from `https://demos.pixinvent.com/vuexy-html-admin-template/.../app-user-list.html` earlier in this project's history). We are **not** copying Vuexy's licensed code — we're building original Angular components that follow the same visual language and component conventions. Nothing below is copied verbatim from Vuexy; it's our interpretation of its conventions, to be implemented in this app's own SCSS.

**Status check performed before writing this file:** `src/styles.scss` is empty, `angular.json` only loads precompiled `bootstrap.min.css` + `styles.scss`, and `app.html`/`app.scss` are still the untouched Angular CLI scaffold. **None of the tokens, fonts, or components described below exist in code yet.** Treat this file as the target design system to implement, not a description of current UI code. Where something is genuinely undecided (not just "not yet built"), it's marked TODO.

## Overall visual direction and theme

A clean, professional Bootstrap-5-based admin dashboard: sidebar + top navbar shell, card-based content areas, pill/soft-background badges and avatars for status and identity, light/dark mode support via Bootstrap 5.3's `data-bs-theme` attribute mechanism.

## Color palette and CSS variable tokens

**Not yet implemented in SCSS.** The *intended* token system, carried over from the Vuexy reference, is a semantic layer on top of Bootstrap's own `--bs-*` variables:

- Semantic brand/status colors: `primary`, `secondary`, `success`, `warning`, `error`/`danger`.
- "Soft"/label background variants for badges, avatar-initials, and stat icons: `bg-label-{color}` (pastel background + solid-color text/icon), as distinct from Bootstrap's native solid `text-bg-{color}`.
- Dark-mode counterparts for each soft variant.
- Neutral/text tokens: a "heading" text color distinct from body text, border colors for both light and dark mode.

**TODO / open decision:** whether these are implemented as Bootstrap 5.3 CSS-variable overrides (`:root { --bs-primary: ... }` etc., no Sass rebuild needed) or via importing Bootstrap's Sass source and defining custom Sass maps/variables (needed for anything not exposed as a CSS variable, e.g. the `bg-label-*` layer itself, which isn't a native Bootstrap concept). See `architecture.md` → "Open architectural questions." No actual hex values have been chosen yet — do not invent a specific palette; get it from the user or from a provided design file before implementing.

## Typography and font conventions

- **Intended font:** Public Sans (`@fontsource/public-sans@5.3.0`, installed, not yet imported into `styles.scss` or `angular.json`'s styles array).
- **Current placeholder:** `app.html`'s inline `<style>` block still sets `font-family: "Inter", ...` — this is leftover Angular CLI scaffold content, not a decision, and should be removed when the real shell is built.
- No type scale (heading sizes, weights, line-heights) has been defined yet beyond what Bootstrap's defaults provide.

## Border-radius and spacing conventions

Not yet defined beyond Bootstrap's stock defaults (currently unmodified since we load the precompiled CSS). Vuexy's reference used both `rounded-full` (pill) and `rounded-md` shape variants on components like badges — whether we adopt Bootstrap's native `rounded-pill`/`rounded-{1-3}` utilities as-is or define custom radius tokens is an open decision tied to the same Bootstrap-theming question in `architecture.md`.

## Component library and its intended role

| Library | Role | Status |
|---|---|---|
| Bootstrap 5 | Foundation — grid, utilities, forms, buttons, cards, the semantic badge/avatar layer once implemented | Active (CSS loaded), unthemed |
| `@ng-bootstrap/ng-bootstrap` | Angular-native interactive primitives that reuse Bootstrap's own CSS: modal, dropdown, offcanvas, tooltip/popover, accordion, nav/tabs, pagination, toast | Installed, not wired up |
| PrimeNG (unstyled/passthrough mode) | **Narrow use only** — complex widgets Bootstrap has no equivalent for, primarily the data table (`p-table`) and advanced multi-select/autocomplete. Must be styled to match Bootstrap, not left on its own theme. | Installed, not configured |
| `@angular/cdk` | Supporting primitives (overlay, a11y) as needed by the above | Installed (as PrimeNG peer dep), unused directly |

**Rule:** do not reach for PrimeNG for anything Bootstrap/`ng-bootstrap` already covers (basic buttons, simple dropdowns, modals, tooltips, pagination, toasts). PrimeNG is for the specific gap, not a general-purpose component kit here.

## Layout patterns and reusable UI conventions

Not yet built. The target shape (from the Vuexy reference) is: a fixed/collapsible left sidebar with a nested, icon-led navigation menu; a top navbar with search, notifications, and a user menu; card-based content panels; and a consistent table pattern (avatar + name, role/status "soft" badges, action menu) for list pages like user/teacher/student management. None of this exists in `src/app` yet — `app.html` is still the CLI placeholder and `app.routes.ts` is empty.

## Icon system

**Intended:** Tabler Icons via `@tabler/icons-webfont@3.50.0` (installed, not yet imported), used via its webfont CSS classes, matching the Vuexy reference's icon usage. No icons are wired into any component yet.
