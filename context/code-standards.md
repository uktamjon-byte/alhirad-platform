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
- Keep component-level SCSS under the enforced budget (4 kB warning / 8 kB error per `angular.json`). Shared styles belong in a global partial, not duplicated per component.

## Styling rules

- Bootstrap utility classes first; component SCSS is for structure/layout, not re-implementing something Bootstrap/the semantic token layer (see `ui-context.md`) already provides.
- No inline `<style>` blocks in templates (the current `app.html` placeholder violates this — it's leftover scaffold content to be removed, not a pattern to follow).
- Once the Bootstrap-theming decision in `architecture.md` is made, all custom color/radius/spacing values go through that token system — no ad hoc hex values or magic numbers in component SCSS.
- PrimeNG components (once configured) are used unstyled/passthrough and restyled to match Bootstrap — never import PrimeNG's own default theme CSS.

## API integration conventions

**Not yet applicable.** No `HttpClient` provider, interceptor, or environment file exists. When backend integration begins: register `provideHttpClient()` in `app.config.ts`, centralize the API base URL in an `environments/` setup, and put HTTP calls behind injectable services (not directly in components) — this is a standard Angular convention, not yet something this project has implemented or formally adopted.

## Data and storage conventions

**Not yet applicable / open question.** No state-management library is installed. No decision has been made between plain Signals+services vs. a store library (see `architecture.md`). Do not introduce one without confirming first.

## Project file and folder organization

**Current actual state:** flat — everything lives directly in `src/app/` (`app.ts`, `app.html`, `app.scss`, `app.routes.ts`, `app.config.ts`, `app.spec.ts`). No feature folders exist.

**Proposed convention (not yet implemented or approved — confirm before applying broadly):**
```
src/app/
  core/          — singleton services, guards, interceptors (once they exist)
  shared/        — reusable components/pipes/directives used by 2+ features
  features/
    <feature-name>/        — e.g. auth, user-management, themes, groups
      pages/                — route-level components
      components/           — feature-local components
      <feature>.routes.ts    — lazy-loaded route definitions
```
Each `features/<feature-name>/` should correspond to a spec in `context/features/` (see [context/features/README.md](../context/features/README.md)). Introduce this structure incrementally as features are built — don't restructure the existing scaffold preemptively without a reason tied to an actual feature being implemented.
