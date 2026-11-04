# Architecture

This file documents only what is actually decided or present in the repository today. Backend, database, and authentication implementation have **not** been built — do not infer or invent architecture for them beyond what's stated as confirmed in `product-overview.md` (JWT-based auth, two login tabs, activation flow). Everything else backend-related is an open question.

## Actual technology stack and the role of each technology

| Technology | Version (installed) | Role |
|---|---|---|
| Angular | `20.3.34` | Framework. Standalone components (no NgModules), **zoneless change detection** (`provideZonelessChangeDetection()` in `src/app/app.config.ts`), new control-flow syntax (`@if`/`@for`/`@switch`), Signals for component state. |
| TypeScript | `5.9.x` | Language. Strict mode is on — see Code Standards. |
| SCSS | — | Per-component style language (`@schematics/angular:component` default is `style: scss`; inline component styles also compile as SCSS). |
| Bootstrap | `5.3.8` | Base CSS framework — grid, utilities, forms, buttons, cards. Loaded globally as the **precompiled** `bootstrap.min.css` via `angular.json`'s `styles` array (both build configurations; the Karma `test` target does not load it). Precompiled means Bootstrap's Sass variables (colors, `$border-radius`, etc.) are **not currently overridable at build time** — only Bootstrap 5.3's runtime CSS variables (`--bs-*`) can be themed without switching to importing Bootstrap's Sass source. This is an open decision — see "Open architectural questions" below. |
| `@ng-bootstrap/ng-bootstrap` | `19.0.1` | **Installed, not yet wired up.** Intended role: Angular-native interactive primitives that reuse the Bootstrap CSS already loaded (modal, dropdown, offcanvas, tooltip/popover, accordion, nav/tabs, pagination, toast) — no component currently imports it. |
| `@popperjs/core` | `2.11.8` | Peer dependency of `ng-bootstrap` (positioning engine). Not directly used by app code. |
| `@angular/cdk` | `20.2.14` | Peer dependency of PrimeNG. Not directly used by app code yet. |
| `primeng` | `20.5.1-lts` | **Installed, not yet configured.** No `providePrimeNG(...)` call exists, no theme/passthrough CSS is loaded, and `@angular/animations`/`provideAnimations()` is not wired into `app.config.ts` yet. Intended role (decided in design discussion, not yet implemented): used narrowly for the handful of complex widgets Bootstrap has no equivalent for — primarily the data table (`p-table`) and advanced selects — in **unstyled/passthrough mode**, styled to match Bootstrap rather than PrimeNG's own theme. It is explicitly **not** meant to become a second, parallel design system. |
| `@fontsource/public-sans` | `5.3.0` | **Installed, not yet imported anywhere.** Intended role: self-hosted Public Sans font to match the Vuexy reference typography. `src/styles.scss` is currently empty and `app.html` still has the Angular CLI scaffold's inline `font-family: "Inter", ...` placeholder. |
| `@tabler/icons-webfont` | `3.50.0` | **Installed, not yet imported anywhere.** Intended role: primary icon system (`ti ti-*` classes), matching the Vuexy reference. |
| RxJS | `~7.8.0` | Angular's reactive primitives (HttpClient, Router events, etc.). No app-level RxJS usage yet. |

No state-management library (NgRx, Akita, etc.) is installed. No `HttpClient` provider is configured (`provideHttpClient` is not called in `app.config.ts`). No `environments/` folder exists. **State management and API-integration approach are open questions**, not decisions — see below.

## Application structure and system boundaries

Current structure is the unmodified Angular CLI scaffold:

```
src/
  app/
    app.ts            — root standalone component (placeholder content from `ng new`)
    app.html           — placeholder template from `ng new`, not yet replaced
    app.scss
    app.routes.ts       — empty routes array
    app.config.ts       — provideBrowserGlobalErrorListeners, provideZonelessChangeDetection, provideRouter
    app.spec.ts
  main.ts
  styles.scss           — empty
public/
  favicon.ico
```

No feature folders, no `core/`/`shared/` separation, and no routing exist yet. A proposed (not yet implemented or approved) convention for feature folders is described in [code-standards.md](./code-standards.md) — treat it as a plan, not an established boundary, until code actually follows it.

There is no backend in this repository. The admin panel is a pure Angular SPA; API integration, auth token storage/refresh, and any backend contract are all undecided (see Open architectural questions).

## Storage model, authentication, and access control

- **Authentication:** `product-overview.md` §A confirms email/password + JWT, two login tabs (staff vs. student), and an email-activation gate for staff accounts. Nothing about **how** the JWT is stored client-side (memory, `localStorage`, cookie), refreshed, or attached to requests has been decided — do not implement a specific approach without raising it first.
- **Access control:** Confirmed roles are Admin, Main admin, Administrator, Teacher, Student, with both role-based and permission-based checks expected, backed by server-seeded defaults (`product-overview.md` §B.2). No frontend guard/interceptor/permission-directive pattern exists yet in code.
- **Storage model (database, file storage for the Library, etc.):** not decided anywhere in the available requirements. Do not assume a specific database or file-storage technology.

## Important architectural invariants

- **Zoneless change detection is enabled.** Do not write code that relies on Zone.js auto-patching (e.g., assuming a `setTimeout`/promise/DOM-event callback will trigger change detection implicitly outside Angular-aware APIs). Prefer Signals and Angular's own APIs (`HttpClient`, `Router`, event bindings) which integrate correctly without Zone.js.
- **Standalone components only** — no `NgModule` should be introduced.
- **Strict TypeScript and strict Angular template type-checking are on** (see `tsconfig.json`: `strict`, `strictTemplates`, `strictInjectionParameters`, `strictInputAccessModifiers`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`). Code must satisfy these, not relax them.
- **Component style budget:** `anyComponentStyle` is capped at 4 kB warning / 8 kB error per `angular.json`. Keep component SCSS lean; shared/common styles belong in global stylesheets, not duplicated per component.
- **Initial bundle budget:** 500 kB warning / 1 MB error. Factor this in before adding further dependencies or large assets (PrimeNG and Tabler webfont are installed but currently tree-shaken out entirely since nothing imports them yet — wiring them up will consume budget).
- **PrimeNG is scoped to complex widgets only**, run unstyled/passthrough — it must not become a second design system alongside Bootstrap.

## Open architectural questions (do not resolve silently)

- Bootstrap theming approach: override Bootstrap 5.3's runtime CSS variables (`--bs-*`) vs. switching the build to import Bootstrap's Sass source so deeper tokens (border-radius scale, component-level Sass variables) can be overridden. Needed before `ui-context.md`'s color/radius tokens can be implemented in code.
- State-management approach: plain Angular Signals + services (the framework's current idiomatic default) vs. a dedicated store library (e.g., NgRx). No library is installed; nothing has been decided.
- API integration approach: no `HttpClient` provider, no interceptors, no environment files exist. Backend contract is entirely undefined (see `product-overview.md`'s many backend-dependent TODOs).
- JWT storage/refresh strategy: undecided.
- Feature folder structure: proposed in `code-standards.md` but not yet approved or applied to any code.
