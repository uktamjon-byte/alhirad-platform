# Code Standards

Adapted for this Angular 20 project. Where a convention below is **proposed** rather than already enforced by tooling, it's labeled as such — treat it as a recommendation to confirm with the user, not an existing rule to cite as settled.

## General coding principles

- No speculative abstraction: don't build for features that aren't in `product-overview.md`/a feature spec yet.
- Prefer the simplest implementation that satisfies the current feature spec; this is an admin panel under active early development, not a library — avoid premature generalization.
- Don't invent backend/API shapes. If a feature needs a backend contract that isn't decided (see `architecture.md` → Open architectural questions), implement the UI against a clearly-marked placeholder/mock and flag the gap rather than guessing a contract.

## TypeScript conventions

Already enforced by `tsconfig.json` — write code that satisfies these, don't relax them:
- `strict: true`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`.
- `strictTemplates`, `strictInjectionParameters`, `strictInputAccessModifiers`, `typeCheckHostBindings` (Angular compiler options) — template bindings and DI must be fully typed; no implicit `any` leaking through templates.
- Target `ES2022`, `module: preserve`.

## Angular-specific development conventions

- **Standalone components only.** No `NgModule`.
- **Zoneless change detection is active** (`provideZonelessChangeDetection()`). Don't write code that assumes Zone.js will pick up an async callback automatically — use Angular's own reactive primitives (Signals, `HttpClient`, `Router`, Angular event bindings) which are zoneless-safe.
- **Use Signals for component/local state** (`signal()`, `computed()`) — this is the idiomatic default for new Angular in a zoneless app. Whether a shared/global state solution (plain services with signals vs. a store library) is needed is an open question in `architecture.md` — don't introduce a store library without raising it first.
- **Use the new control-flow syntax** (`@if`, `@for` with `track`, `@switch`) — not `*ngIf`/`*ngFor`/`*ngSwitch`.
- Component style files are SCSS (`inlineStyleLanguage: scss`, schematics default `style: scss`).
- **Forms are typed Reactive Forms** (`FormGroup<…>`, `nonNullable: true`), with `app-form-field` for labels and errors. Conventions are in [01-design-system.md → B6](./features/01-design-system.md#b6-forms).
- **Features own their list behavior.** A feature's table, data, filtering, sorting, pagination state, and business actions live in its own `<interface>/features/<name>/` folder. Global services hold UI state only, such as visible toasts, never feature data. Something moves to `shared/ui/` only when two or more features need the same presentation, without feature logic.
- **List pages are built on PrimeNG** (decided 2026-12-03):
  - `p-table` with `[lazy]="true"`, `[lazyLoadOnInit]="false"`, and `[rowTrackBy]` by id, sorting through `pSortableColumn`/`p-sortIcon` and `(onSort)`.
  - One `p-paginator`, with the range text in its `templateLeft` using `formatNumber`.
  - `p-select` for filters and sort, `pInputText` in `p-iconfield` for search, and `p-selectbutton` for view switches.
  - The feature owns the data, filters, sort, and page, keeps them in the URL through `shared/list/list-params.ts`, and never hand-writes pagination, sort headers, or toolbar inputs.
  - Option labels are translated in TypeScript (as in `library-toolbar.ts`), so PrimeNG's type-ahead and screen readers get real words.
  - `admin/features/library/` is the reference.
  - Exception: Roles loads its short list whole, with no paginator or sorting ([14-roles.md](./features/14-roles.md), D8). Permissions also loads whole and has no sorting, but pages in the browser ([15-permissions.md](./features/15-permissions.md)).
- **A new PrimeNG component needs its theme tokens:** add `@primeuix/themes/aura/<name>` to `shared/primeng/app-preset.ts`, or it renders unstyled.
- **Modals:** pass `injector: inject(Injector)` to `NgbModal.open()`. `NgbModal` creates content with the root injector, where Transloco doesn't exist, so a modal using the `transloco` pipe would render blank with `NG0201`. `ConfirmDialog` does this for you, because it's provided on the interface route.
- **Opening a modal from a dropdown item:** close the dropdown and focus its toggle first, then open the modal. A dropdown left open keeps its `Esc` handling, which steals `Esc` from the modal. Focusing the toggle gives NgbModal a live element to return focus to; the menu item it would otherwise use is already gone. `admin/features/library/components/material-actions/` is the reference.
- Keep component-level SCSS under the enforced budget (4 kB warning / 8 kB error per `angular.json`). Shared styles belong in a global partial, not duplicated per component.

## Styling rules

- Bootstrap utility classes first; component SCSS is for structure/layout, not re-implementing something Bootstrap/the semantic token layer (see `ui-context.md`) already provides.
- No inline `<style>` blocks in templates (the current `app.html` placeholder violates this — it's leftover scaffold content to be removed, not a pattern to follow).
- All custom color/radius/spacing values go through the token system in `ui-context.md` — no ad hoc hex values or magic numbers in component SCSS.
- PrimeNG components are styled only through the shared preset (`shared/primeng/app-preset.ts`), whose tokens point at our CSS variables. Never load a stock PrimeNG theme, and override a PrimeNG part in global CSS only when no token covers it (`_table.scss` is the example).
- **Keyframe animations in component styles:** Angular renames a component's `@keyframes` and updates only the references it can see, so name the keyframes in the `animation` shorthand, outside any media query. A reference inside `@media` or in `animation-name` keeps the old name and silently never runs. Turn animations off with `animation: none` in `@media (prefers-reduced-motion: reduce)`, and check the built CSS or `document.getAnimations()` to confirm they run.
- When styling a new element, look in this order: a Bootstrap class or utility, then an existing global primitive or shared component, then component SCSS that uses tokens only. A value with no token is a design decision: raise it, then add it to `ui-context.md` and the token files.

**Style layers:**

| Layer | Contains | Rule |
|---|---|---|
| 1. Tokens | Sass variables, `--app-*` | The only place raw values appear |
| 2. Bootstrap | Compiled framework | Never edited; customized only through tokens |
| 3. Global primitives | Soft layer, avatar | CSS only, used when no behavior is needed |
| 4. Angular UI components | Empty state, dialogs, and similar | Only when behavior, inputs, or accessibility logic justify a component |
| 5. Feature components | Pages and feature UI | Compose the layers above; no new tokens |

## Localization

**Every component is localized from the start, in all four languages: English (`en`), Russian (`ru`), Tajik (`tg`), and Uzbek in Cyrillic (`uz-Cyrl`).** Setup is in [architecture.md](./architecture.md#localization).

**Enforced:** `npm run i18n:check` runs in `prebuild` and fails the build on hard-coded template text, a key missing from a language, an empty value, or an unknown or unused key. A missing translation is otherwise silent: it just shows English.

- **No hard-coded text.** This covers everything a user sees or hears: visible text, `aria-label`, `placeholder`, `title`, `alt`, and messages from TypeScript such as toasts and validation errors.
- **Add every new key to all four files in the same change,** in `src/app/core/i18n/translations/`. `en.json` is the source of truth.
- **Templates use the pipe:** import `TranslocoPipe`, then `{{ 'groups.title' | transloco }}` or `[attr.aria-label]="'groups.close' | transloco"`.
- **TypeScript uses `TranslocoService`:** `translate()` for a one-off message. Text that stays on screen must update when the language changes, so prefer passing a key to the template.
- **Data holds keys, not text.** Route data, menus, and mock data store the key, and the template translates it.
- **Key names:** `feature.camelCaseName`, with one top-level group per feature. Text that belongs to one interface's shell sits under that interface: `admin.nav`, `admin.shell`, and `admin.actions` now, and `student.*` later (decided 2026-12-03). Text shared across features, such as Cancel and Close, is under `common`, and validation messages under `forms.errors`.
- **Bind keys passed to inputs named like HTML text attributes.** `i18n:check` reads a static `title="…"`, `placeholder="…"`, `alt="…"`, or `aria-label="…"` as hard-coded text, even on a component input. Write `[title]="'library.states.emptyTitle'"`, not `title="library.states.emptyTitle"`.
- **Write keys in full.** Don't build them (`'admin.nav.' + name`), because the checker can't see them. To choose between two, choose whole keys: `(open ? 'admin.shell.close' : 'admin.shell.open') | transloco`.
- **Never join translated pieces into a sentence.** Word order differs between languages. Use one key with parameters: `"welcome": "Hello, {{name}}"`.
- **Not translated:** the brand name "alhirad AI", people's names, data entered by users, and language names in the language menu.
- **Dates use `Intl`** with `Preferences.language()`, not Angular's `DatePipe`, which would need locale data registered for each language. Check `Intl.DateTimeFormat.supportedLocalesOf()` first: Chrome and Edge have no Tajik date data and silently switch to the browser's own language. Fall back to a numeric date, as the topbar greeting does.
- **Numbers and plurals use `Intl` only** (decided 2026-12-02): no Transloco locale or messageformat plugin. Build one small shared helper with Library, its first consumer.
  - **Numbers, file sizes, and ranges** use `Intl.NumberFormat` with `Preferences.language()`, then go into a message as parameters: `"range": "Showing {{from}}–{{to}} of {{total}}"`. If `supportedLocalesOf()` has no data for the language (Tajik in Chrome and Edge), format with `ru`. CLDR gives Tajik the same separators, `12 345,6`.
  - **Plurals** use `Intl.PluralRules` to pick one of four keys that end in `One`, `Few`, `Many`, and `Other`, such as `library.resultCountOne` … `library.resultCountOther`. Write the four keys in full in the helper's call, never build them, so `i18n:check` sees them.
  - **Every language defines all four keys**, because the checker needs the same keys everywhere. English copies `Other` into `Few` and `Many`. Tajik and Uzbek keep the noun singular after a number, so all four hold the same text there.
  - When `Intl.PluralRules` has no data for the language (Tajik), use `Other`.
  - Prefer wording that needs no plural, such as "Selected: {{count}}", when it reads naturally.
- **Design for longer text.** Russian, Tajik, and Uzbek often run 50% or more longer than English. Let labels wrap, avoid fixed widths, and check the longest language at 320px.
- **Tajik and Uzbek need review.** New text in those languages should be checked by a native speaker.

## API integration conventions

**Not yet applicable.** No `HttpClient` provider, interceptor, or environment file exists. When backend integration begins: register `provideHttpClient()` in `app.config.ts`, centralize the API base URL in an `environments/` setup, and put HTTP calls behind injectable services (not directly in components) — this is a standard Angular convention, not yet something this project has implemented or formally adopted.

## Data and storage conventions

**Not yet applicable / open question.** No state-management library is installed. No decision has been made between plain Signals+services vs. a store library (see `architecture.md`). Do not introduce one without confirming first.

## Project file and folder organization

**Current actual state:** the root files live directly in `src/app/`. `core/` holds the shared foundation (preferences, localization, page titles, Not Found), `admin/` holds the admin interface and its features, and `shared/` holds the logo, the application-wide UI pieces, and the list helpers. `admin/features/library/` is the first feature folder.

**Folder convention (top level decided 2026-11-05, interfaces added 2026-11-12, features moved inside their interface and the interface prefix adopted 2026-12-03):**
```
src/app/
  core/          — shared foundation for every interface: preferences, i18n, page titles,
                   status pages, and later singleton services, guards, interceptors
  shared/        — reusable components/pipes/directives used by 2+ features or interfaces
    ui/          — reusable UI components
  admin/         — the admin interface
    admin.routes.ts
    admin-layout/, admin-sidebar/, admin-topbar/, admin-page-header/, admin-greeting/,
    admin-placeholder-page/, admin-navigation.ts, admin-shell.mock.ts
                 — the admin shell
    features/    — the admin interface's business features
      <feature-name>/        — e.g. library, user-management, groups
        pages/                — route-level components
        components/           — feature-local components
        data/                 — the feature's service, models, and mock data
        <feature>.routes.ts    — lazy-loaded route definitions
  (auth/, student/ — future interfaces, each with the same shape: student.routes.ts,
                    student-layout/ and other student-* shell parts, and student/features/)
```
- **Interface prefix:** an interface's shell files, folders, classes, and selectors carry its name: `admin-sidebar/admin-sidebar.ts`, class `AdminSidebar`, selector `app-admin-sidebar`. The student interface uses `student-`. Features inside an interface folder don't need the prefix (`admin/features/library/`), because the folder already says which interface they belong to.
- **Admin features may import the admin shell's building blocks**, such as `admin-page-header/` and `breadcrumbFor` from `admin-navigation.ts`, because they render inside the admin layout. Code that a future student interface would also need belongs in `shared/` or `core/`.
- **`core/` is shared, never interface-specific.** It must not import from `admin/` or any other interface, and interfaces must not import from each other. Something two interfaces need moves to `core/` or `shared/`.
- **Every interface and `core/foundation.routes.ts` are reached only through lazy routes.** Being in `core/` doesn't make code eager, and importing an interface from the root would break the [bundle budget](./architecture.md#styling-and-build-decisions).
- **Routing rules** are in [architecture.md](./architecture.md#routing-and-interfaces).

Each `<interface>/features/<feature-name>/` should correspond to a spec in `context/features/` (see [context/features/README.md](../context/features/README.md)). Introduce this structure incrementally as features are built — don't restructure the existing scaffold preemptively without a reason tied to an actual feature being implemented.

**Global styles:**
```
src/
  styles.scss                          entry point: ordered imports, no rules
  styles/
    icons.txt                          icon allowlist, one name per line
    tokens/
      _bootstrap-variables.scss        Sass overrides, loaded before Bootstrap
      _custom-properties.scss          --app-* tokens, light and dark
      _sass-context.scss               Bootstrap functions, tokens, and mixins; emits no CSS
    vendor/
      _bootstrap.scss                  functions, tokens, then selected partials
      _fonts.scss                      Public Sans weights, Noto Sans Cyrillic
      _tabler-icons.generated.scss     generated and committed, never hand-edited
    base/
      _surfaces.scss                   paper mappings for Bootstrap components
    components/
      _soft.scss                       bg-label-*, btn-label-*
      _avatar.scss                     .avatar and sizes
      _btn-icon.scss                   .btn-icon, .btn-icon-sm, .btn-icon-danger
      _dropdown.scss                   dropdown shadow, focus state, and animation
      _offcanvas.scss                  sidebar width for the off-canvas panel
      _table.scss                      table look on top of p-table: uppercase header, edge padding, actions column
scripts/
  icons.mjs                            generates and checks the icon subset
  i18n.mjs                             checks that interface text is localized
```
Import order in `styles.scss`: vendor Bootstrap, custom properties, fonts, icons, base, components. Use relative imports, so no `includePaths` setting is needed. Component SCSS that needs tokens, breakpoints, or Bootstrap mixins imports `tokens/sass-context`, which keeps those styles in the lazy chunk.
