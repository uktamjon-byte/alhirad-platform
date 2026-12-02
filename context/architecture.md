# Architecture

This file documents only what is actually decided or present in the repository today. Backend, database, and authentication implementation have **not** been built — do not infer or invent architecture for them beyond what's stated as confirmed in `product-overview.md` (JWT-based auth, two login tabs, activation flow). Everything else backend-related is an open question.

## Actual technology stack and the role of each technology

| Technology | Version (installed) | Role |
|---|---|---|
| Angular | `20.3.34` | Framework. Standalone components (no NgModules), **zoneless change detection** (`provideZonelessChangeDetection()` in `src/app/app.config.ts`), new control-flow syntax (`@if`/`@for`/`@switch`), Signals for component state. |
| TypeScript | `5.9.x` | Language. Strict mode is on — see Code Standards. |
| SCSS | — | Per-component style language (`@schematics/angular:component` default is `style: scss`; inline component styles also compile as SCSS). |
| Bootstrap | `5.3.8` | Base CSS framework — grid, utilities, forms, buttons, cards. Compiled from Sass source through `src/styles.scss`, with tokens set as Sass variables. See [Styling and build decisions](#styling-and-build-decisions). |
| `@ng-bootstrap/ng-bootstrap` | `19.0.1` | Angular-native interactive primitives that reuse the Bootstrap CSS already loaded (modal, dropdown, offcanvas, tooltip/popover, accordion, nav/tabs, pagination, toast). The lazy shell uses dropdown and offcanvas, which work under zoneless change detection. |
| `@popperjs/core` | `2.11.8` | Peer dependency of `ng-bootstrap` (positioning engine). Not directly used by app code. |
| `@angular/cdk` | `20.2.14` | Peer dependency of PrimeNG. The lazy shell uses `BreakpointObserver`. |
| `primeng` | `20.4.0` | **Installed, not yet configured.** Community build; never use `-lts` builds without a paid licence. No `providePrimeNG(...)` call exists, no theme/passthrough CSS is loaded, and `@angular/animations`/`provideAnimations()` is not wired into `app.config.ts` yet. Intended role (decided in design discussion, not yet implemented): used narrowly for the handful of complex widgets Bootstrap has no equivalent for — primarily the data table (`p-table`) and advanced selects — in **unstyled/passthrough mode**, styled to match Bootstrap rather than PrimeNG's own theme. It is explicitly **not** meant to become a second, parallel design system. |
| `@fontsource/public-sans` | `5.3.0` | Self-hosted Public Sans, matching the Vuexy reference typography. Imported in `src/styles/vendor/_fonts.scss`. |
| `@fontsource/noto-sans` | `5.3.0` | Self-hosted Cyrillic letters for Russian, Tajik, and Uzbek, which Public Sans lacks. Declared in `src/styles/vendor/_fonts.scss`. |
| `@jsverse/transloco` | `8.4.0` | Runtime translation. See [Localization](#localization). |
| `@tabler/icons-webfont` | `3.50.0` | Primary icon system (`ti ti-*` classes), matching the Vuexy reference. Ships as a generated subset from an allowlist, never the full 240.5 kB stylesheet. |
| RxJS | `~7.8.0` | Angular's reactive primitives (HttpClient, Router events, etc.). No app-level RxJS usage yet. |

No state-management library (NgRx, Akita, etc.) is installed. No `HttpClient` provider is configured (`provideHttpClient` is not called in `app.config.ts`). No `environments/` folder exists. **State management and API-integration approach are open questions**, not decisions — see below.

## Application structure and system boundaries

Current structure:

```
scripts/
  icons.mjs           — generates and checks the icon subset
  i18n.mjs            — checks that interface text is localized
src/
  app/
    app.ts            — root standalone component
    app.html          — router outlet only
    app.scss
    app.routes.ts     — one lazy route to core/foundation.routes.ts
    app.config.ts     — zoneless, router, Preferences initializer, PageTitleStrategy
    core/             — the shared foundation: used by every interface, never interface-specific
      foundation.routes.ts — shared parent route: i18n providers, language resolver, title sync, Not Found
      i18n/           — languages, Transloco setup, language resolver and sync, translation files
      preferences/    — theme and language, and where they are saved
      page-title/     — title strategy (root) and title translation (shared route)
      not-found/      — the shared Not Found page
    shared/
      ui/logo/        — the logo mark, used by admin and Not Found
    admin/            — the admin interface: admin.routes.ts, layout, sidebar, topbar, page header,
                        placeholder page, navigation, mock data
  main.ts
  styles.scss         — global style entry point
  styles/             — tokens, vendor, base, components; see code-standards.md
public/
  favicon.ico
  favicon.svg
```

The folder convention is in [code-standards.md](./code-standards.md#project-file-and-folder-organization): `core/` for the shared foundation, one top-level folder per interface (`admin/` now), `shared/ui/` for reusable UI, and `features/` for business features. Routing is described in [Routing and interfaces](#routing-and-interfaces).

There is no backend in this repository. The admin panel is a pure Angular SPA; API integration, auth token storage/refresh, and any backend contract are all undecided (see Open architectural questions).

## Storage model, authentication, and access control

- **Authentication:** `product-overview.md` §A confirms email/password + JWT, two login tabs (staff vs. student), and an email-activation gate for staff accounts. Nothing about **how** the JWT is stored client-side (memory, `localStorage`, cookie), refreshed, or attached to requests has been decided — do not implement a specific approach without raising it first.
- **Access control:** Confirmed roles are Admin, Main admin, Administrator, Teacher, Student, with both role-based and permission-based checks expected, backed by server-seeded defaults (`product-overview.md` §B.2). No frontend guard/interceptor/permission-directive pattern exists yet in code.
- **Hiding UI is never access control.** Hiding a menu item or action is a convenience; access is decided by authenticated identity and server-provided roles/permissions.
- **Storage model (database, file storage for the Library, etc.):** not decided anywhere in the available requirements. Do not assume a specific database or file-storage technology.

## Important architectural invariants

- **Zoneless change detection is enabled.** Do not write code that relies on Zone.js auto-patching (e.g., assuming a `setTimeout`/promise/DOM-event callback will trigger change detection implicitly outside Angular-aware APIs). Prefer Signals and Angular's own APIs (`HttpClient`, `Router`, event bindings) which integrate correctly without Zone.js.
- **Standalone components only** — no `NgModule` should be introduced.
- **Strict TypeScript and strict Angular template type-checking are on** (see `tsconfig.json`: `strict`, `strictTemplates`, `strictInjectionParameters`, `strictInputAccessModifiers`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`). Code must satisfy these, not relax them.
- **Component style budget:** `anyComponentStyle` is capped at 4 kB warning / 8 kB error per `angular.json`. Keep component SCSS lean; shared/common styles belong in global stylesheets, not duplicated per component.
- **Initial bundle budget:** 500 kB warning / 1 MB error. Factor this in before adding further dependencies or large assets. The budget holds only if `ng-bootstrap`, PrimeNG, `@angular/cdk`, and Transloco stay out of the eager root, and the shared foundation route and every interface are lazy-loaded. See [Styling and build decisions](#styling-and-build-decisions).
- **PrimeNG is scoped to complex widgets only**, run unstyled/passthrough — it must not become a second design system alongside Bootstrap.

## Styling and build decisions

Decided 2026-11-04 and implemented 2026-11-05, except PrimeNG configuration. Trial measurements come from production trial builds of a throwaway copy of the repo (Angular 20.3, Sass 1.90).

**Bootstrap from Sass source**

- Why: precompiled Bootstrap hardcodes `#0d6efd` 29 times, plus derived shades, so overriding `--bs-primary` leaves `.btn-primary` blue. Compiling from Sass carries token changes through every generated rule at the same size (230 kB).
- `angular.json`: `styles` holds only `src/styles.scss`.
- `angular.json`: set `stylePreprocessorOptions.sass.silenceDeprecations` to `["import", "global-builtin", "color-functions"]`. Bootstrap 5.3 still uses Sass `@import`, and this set builds without warnings.
- Import Bootstrap's partials individually, leaving out `carousel`, `navbar`, and `placeholders` until a feature needs one. This saves about 15 kB of initial budget.

**`$localize` polyfill**

`polyfills: ["@angular/localize/init"]` is set on `build`. The `ng-bootstrap` templates for alert, carousel, datepicker, pagination, progressbar, timepicker, and toast carry `i18n` markers. It adds under 1 kB.

**Initial bundle**

| Trial build | Initial raw | Transfer | Result |
|---|---|---|---|
| Full Tabler CSS | 684.2 kB | 117.7 kB | Over budget |
| Icon subset, `ng-bootstrap` and CDK eager | 511.3 kB | 101.0 kB | Over budget |
| Icon subset, lazy shell, `$localize` | 443.4 kB | 85.4 kB | Pass; lazy chunk 69.8 kB |
| Actual design-system build (2026-11-05, no shell yet) | 427.2 kB | 80.5 kB | Pass |
| Actual shell build (2026-11-05) | 470.38 kB | 92.54 kB | Pass; lazy chunks 87.9 kB |
| Refined shell build (2026-11-06, search deleted) | 469.93 kB | 92.44 kB | Pass; `admin-layout` chunk 69.00 kB |
| Localization, Transloco in the root | 493.00 kB | 99.11 kB | Rejected: only 7 kB of headroom |
| Localization, Transloco on the lazy route (2026-11-06) | 475.44 kB | 94.31 kB | Pass; `shell-routes` chunk 89.78 kB |
| **Application foundation** (2026-11-12) | 474.09 kB | 93.04 kB | Pass; `admin-routes` 71.94 kB, Transloco 16.52 kB, `foundation-routes` 2.43 kB |

The actual build leaves about 25 kB of initial headroom, so watch the number whenever something is added to the root. That is less than the trial's 56 kB because real shell code still grows the initial bundle indirectly: only 0.5 kB of the initial JavaScript is app code, and the increase is Angular framework code that lazy components use and that would otherwise be tree-shaken, placed in chunks the root imports. `ng-bootstrap`, Popper, and CDK remain in the lazy chunk.

**Icon subset**

A trial with 22 icons produced about 1.6 kB of source and needed 2 of Tabler's font chunks, so the 500 kB single font file is never downloaded. Usage rules are in [ui-context.md](./ui-context.md#icon-system).

**PrimeNG**

- Why not `-lts`: `20.5.1-lts` calls `LicenseManager.check()` from its base component and adds a `<marquee>` banner to `<body>` when the key is invalid, and its licence requires payment. No key exists in this repo.
- Why `20.4.0`: it has no `LicenseManager`, peers on Angular `^20.0.4`, and has the same number of `ptm`/`pBind` hooks in table, multiselect, and autocomplete. As a community build, it won't receive LTS fixes.
- Configure with the first data table, not before: `providePrimeNG({ unstyled: true, pt: ... })`, with `pt` mapped onto Bootstrap classes such as `.table`, and `styles/vendor/_primeng.scss` only for what classes can't cover. Confirm then whether `provideAnimationsAsync()` is needed.
- Start that work with a small spike: the hooks are confirmed in the `20.4.0` source, but `p-table` hasn't been rendered unstyled yet.

## Localization

Decided and implemented 2026-11-06, through [03-localization.md](./features/03-localization.md). The rules for writing components are in [code-standards.md](./code-standards.md#localization).

- **Why Transloco:** it switches language at runtime with no reload. Angular's built-in i18n needs a separate build and URL per language.
- **Setup:** `provideI18n()` in `core/i18n/i18n.config.ts`, provided once on the shared parent route in `core/foundation.routes.ts`, so every interface shares one Transloco instance. Never add it to `app.config.ts` or to an interface's routes: the root would put about 18 kB in the initial bundle, and a second route would create a second instance.
- **`TranslocoService` must stay in that provider list.** It's `providedIn: 'root'`, while its dependencies exist only on the route. Without it the build passes, but every page renders blank with `NG0201`.
- **Loading:** each language is its own chunk, through dynamic imports in `translation-loader.ts`. `activeLanguageResolver` on the shared route loads the saved language before the first render. It always resolves `true`, so a failed download falls back to English and never blocks navigation.
- **Preferences:** `core/preferences/preferences.ts` owns theme and language, and is the only code that touches storage. It's a root service with no Transloco dependency, restored by `provideAppInitializer` before the first render. `provideLanguageSync()` makes Transloco follow its `language`, so `Preferences.setLanguage()` is the only way to change language. Saved in `localStorage` per browser; moving to the user account changes this file only.

## Routing and interfaces

Decided and implemented 2026-11-12, through [04-application-foundation.md](./features/04-application-foundation.md).

```
''                        app.routes.ts → lazy core/foundation.routes.ts
│                         providers: provideI18n(), title sync · resolve: language
├─ (future) login         public, on the shared route
├─ (future) student       its own prefix, layout, guard, and lazy routes
├─ ''                     lazy admin/admin.routes.ts → AdminLayout
│  ├─ '' → dashboard
│  ├─ feature routes      listed first, each claiming its path and everything under it
│  ├─ placeholders        generated from navigation.ts for unclaimed pages, plus profile
│  └─ (no '**')
└─ '**'                   NotFoundPage, outside every layout
```

- **Each interface is its own lazy chunk** under the shared route, so the login page won't download admin code, and the admin chunk carries `ng-bootstrap` and CDK.
- **Setup never runs in guards.** Preferences restore in the app initializer and the language in a resolver, which runs only after every guard passes. Guards decide access only.
- **Not Found** catches what no interface matched. Its link goes to `/`, where the app decides each user's landing page, so it needs no knowledge of roles. An interface that wants Not Found inside its own layout can add its own `'**'` child reusing `NotFoundPage`, once its guard exists.
- **Not Found and Access Denied stay separate.** A missing route is Not Found. A permission guard must redirect to an explicit Access Denied state, never fall through to `'**'`, which would report a forbidden page as missing.
- **Page titles:** routes set a translation key in Angular's `title`. `PageTitleStrategy` (root) records the key, and `provideTranslatedTitle()` (shared route) sets `<Page> · alhirad AI`, again on language change. Pages without a title show `alhirad AI`.
- **Placeholders to features:** add a feature to `featureRoutes` in `admin.routes.ts`, and no placeholder is generated for its pages. When none remain, delete `placeholderRoute`, `PlaceholderPage`, and `shell.mock.ts`, and `navigation.ts` describes only the menu.
- **Breadcrumbs** come from the page's own route `data.breadcrumb`, read by `PageHeader` through `ActivatedRoute`. Angular doesn't pass `data` down to children with a non-empty path, so nested feature routes set it on each leaf. Detail pages such as a student's name will need a resolved last crumb, built with the first detail page.
- **Theme flash:** the initializer applies the saved theme before any lazy chunk loads (measured at 42 ms), but after the first paint (32 ms), so a dark-mode reload can show the light background for a frame. Only an inline script in `index.html` removes that. It's deferred: it duplicates the storage key outside `Preferences`, needs a hash or nonce under a Content-Security-Policy (the builder's experimental `security.autoCsp` can hash it), and can only ever read the device's value, not an account's.

**Future authentication and authorization** (architecture only; nothing is implemented):

- A public `login` route on the shared route, and a guard on each interface's parent route. Role-based landing replaces the `'' → dashboard` redirect with a redirect function.
- A root session service in `core/auth/`, an interceptor that sends 401 to login and 403 to Access Denied, and permission guards on feature routes.
- Sidebar filtering is a pure function over `navigation`, whose types become readonly at the same time. Permission metadata goes on `NavLink` and `NavChild`. Permission and role names come from the backend contract only.

## Open architectural questions (do not resolve silently)

- State-management approach: plain Angular Signals + services (the framework's current idiomatic default) vs. a dedicated store library (e.g., NgRx). No library is installed; nothing has been decided.
- API integration approach: no `HttpClient` provider, no interceptors, no environment files exist. Backend contract is entirely undefined (see `product-overview.md`'s many backend-dependent TODOs).
- JWT storage/refresh strategy: undecided.