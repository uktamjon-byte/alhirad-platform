# 01. Design System

## Purpose

Implement the global design foundation defined in [ui-context.md](../ui-context.md), so the admin shell and every later feature share one consistent system. This is current-phase scope ([product-scope.md](../../product-scope.md) §1). **Implemented 2026-11-05.**

## Scope and requirements

1. **Build foundation:** compile Bootstrap from Sass, add the `$localize` polyfill, and replace PrimeNG with `20.4.0`, all as set out in [architecture.md](../architecture.md#styling-and-build-decisions). Remove the CLI scaffold from `app.html` and `app.scss`, leaving `<router-outlet />`.
2. **Tokens:** implement every token in `ui-context.md` for light and dark modes, including typography, radius, shadows, the container width, and the paper surface.
3. **Fonts:** load Public Sans.
4. **Icons:** build the [icon pipeline](../ui-context.md#icon-system), seeded with the [initial allowlist](../ui-context.md#initial-allowlist).
5. **Global primitives:** add `bg-label-*`, `btn-label-*`, and avatar styles.
6. **Reference page:** add a temporary page showing every token and primitive in both modes. Removed on 2026-11-09: the platform needs no design reference page, so design is now reviewed in the shell and feature pages.

## Technical constraints

- Use the global style structure in [code-standards.md](../code-standards.md).
- Some Bootstrap variables feed Sass color functions and can't accept `var()`. Check each paper mapping when compiling; the trial builds didn't cover them.
- Keep `ng-bootstrap`, PrimeNG, and CDK out of the eager root, including the reference page, which must be a lazy route.
- The changes to `package.json`, `package-lock.json`, and `angular.json` are approved by the decisions in `architecture.md`. Make no others.

## Out of scope

- Shell layout, navigation, and page header ([shell spec](./02-admin-dashboard-shell.md)).
- Theme switcher UI and preference persistence.
- PrimeNG configuration, which comes with the first data table.
- Shared Angular UI components, which are built with their [first consumers](../ui-context.md#shared-component-inventory).
- Translation and RTL.

## Acceptance criteria

- `ng build` passes with no Sass warnings and no budget warning.
- `ng test` passes, with the scaffold spec updated, since it currently asserts the placeholder content.
- `npm run icons:check` passes, and fails on a deliberately unlisted icon.
- `primeng` resolves to `20.4.0`, with no `-lts` suffix.
- The reference page renders correctly in light and dark at 320px and at 1200px or wider, with real icon glyphs. Rendering hasn't been checked yet: the trial builds confirmed compiled CSS only.
- All text pairs in `ui-context.md` reach 4.5:1, checked against the compiled CSS.
- `ui-context.md` no longer says the tokens are unimplemented, and `progress-tracker.md` is updated.

## Dependencies

- **Needs:** nothing further. All decisions are made.
- **Unblocks:** the [shell spec](./02-admin-dashboard-shell.md), which builds after this one and must be lazy-loaded.
