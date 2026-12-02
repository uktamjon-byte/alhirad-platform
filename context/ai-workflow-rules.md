# AI Workflow Rules

How Claude Code should scope, sequence, and verify work on this project.

## Spec-driven, incremental development

- Before implementing any feature, read its spec in `context/features/`. If none exists yet, create one first (following [context/features/README.md](../context/features/README.md)'s structure) and get it right before writing code against it.
- Keep specs concise. A spec is an implementation guide, not a technical report: permanent rules, decisions, and evidence go in the global context file that owns them, and the spec links to it. The format is in [context/features/README.md](../context/features/README.md).
- Build incrementally: one feature (or one clearly-bounded slice of a feature) at a time, verified end-to-end, before moving to the next. Don't scaffold multiple unrelated features in parallel speculatively.
- Introduce the folder convention in `code-standards.md` as each feature needs it — don't restructure the whole app preemptively.

## Feature-scoping rules

- A feature spec should cover one cohesive, user-facing capability (e.g., "Authentication," "User Management"), not a whole functional area if that area has genuinely divergent flows per role (e.g., Users/Agents vs. Teachers vs. Students may warrant separate specs if their CRUD/permission rules diverge enough — decide this when writing the spec, not in the abstract).
- A spec — and its implementation — should only cover functionality tagged **Confirmed** or **Partially defined** in `product-overview.md`. Anything tagged **TODO** within that feature gets implemented only for the unambiguous parts; the ambiguous part is called out, not guessed.
- Functionality tagged **Future** in `product-overview.md`/`product-scope.md` is not implemented, even partially, without explicit new approval from the user — its existence in the product vision is not standing authorization to build it.

- Navigation must not link to any Future or blocked area, even as a disabled or "coming soon" item.

## When to split tasks into smaller units

- Split when a single feature spans multiple independent CRUD entities with different permission rules (see Feature-scoping rules above).
- Split when part of a feature depends on an architectural decision that hasn't been made yet (see `architecture.md` → Open architectural questions) — implement the parts that don't depend on it, and surface the blocked part explicitly instead of guessing the decision to keep moving.
- Split when a feature's backend contract is undefined — build/mock the frontend behavior that's spec'd, and flag the integration point rather than inventing an API shape.

## Handling missing or ambiguous requirements

- Never invent a resolution to a TODO in `product-overview.md` or a feature spec. Implement around it, mark the gap in the relevant spec/context file, and ask the user.
- If a requirement is ambiguous in a way that materially changes the implementation (not just a styling nuance), stop and ask before writing code for that part — don't pick an interpretation silently.
- If a requirement depends on the missing `functional_requirement_education_platform.pdf` (Accounting, full Lessons workflow — see `product-overview.md` §16–17), do not implement that functionality; it's blocked, not ambiguous-but-solvable.

## Protected files and areas

- `CLAUDE.md` and the six `context/*.md` files are updated deliberately, as part of recording a real decision or completed work — not casually rewritten as a side effect of an unrelated task.
- Root `product-overview.md` / `product-scope.md` are the canonical source documents; `context/project-overview.md` summarizes them. Changes to product scope/requirements update the root docs first, then the summary — not the other way around.
- `package.json` / `package-lock.json` / `angular.json`: only change via actual package-manager commands or deliberate config decisions, never hand-edited to "fix" a dependency issue.
- `dist/` and other build output are never hand-edited or committed to.
- Don't resolve an open architectural question (`architecture.md`) by just picking an approach mid-feature-implementation — raise it as its own decision.

## Documentation synchronization rules

- Finishing a feature (or a meaningful slice of one) updates `context/progress-tracker.md` in the same change — not as an afterthought later.
- If implementation reveals that a status tag in `product-overview.md` should change (e.g., a TODO gets resolved by an explicit user decision), update it there and reflect the change in `context/project-overview.md`'s summary table.
- If a feature's implementation establishes a previously-open architectural or UI decision (e.g., the Bootstrap-theming approach gets chosen), update `architecture.md`/`ui-context.md` to record it as decided, not just "proposed."

## Verification requirements before completing a task

- **No automated tests.** As of 2026-11-06 this project has no spec files or test tooling: Karma, Jasmine, the `test` target, and `tsconfig.spec.json` are gone, and `angular.json` sets `skipTests` for `ng generate`. Don't write tests for new code.
- Run `ng build` before calling a task done. A clean build is a minimum bar, not proof the feature is correct — check it against its spec's user flows too.
- Run `npm run build` rather than `ng build`, or run `npm run icons:check` and `npm run i18n:check` yourself: `ng build` skips the `prebuild` hook, and an unlisted icon or a missing translation fails silently.
- For new UI, follow the [localization rules](./code-standards.md#localization) and check it in all four languages.
- A passing build doesn't prove the app runs. Dependency injection errors only appear at runtime, so load the app in a browser after changing providers or routes.
- For UI work, check light and dark modes, and confirm the bundle stays within the budget in `architecture.md`.
- Confirm no TODO/open question was silently closed without an explicit decision backing it.
- Confirm the relevant context files (progress tracker, and any architecture/UI/feature spec affected) were updated in the same pass.
