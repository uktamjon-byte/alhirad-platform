# Feature Specifications — Convention

This folder holds one Markdown spec per application feature. **No numbered specs exist yet** — this file only establishes the convention and the rule for creating them. Do not pre-create specs for features that aren't about to be implemented.

## Naming

`NN-feature-name.md`, zero-padded two-digit prefix in rough build order, kebab-case name. Example future names (illustrative only — not yet created): `01-design-system.md`, `02-authentication.md`, `03-user-management.md`. Numbering reflects sequence, not priority weighting — it's fine to insert e.g. `03a-` if a feature needs to split later (see `ai-workflow-rules.md` → feature-scoping rules).

## When to create one

Before implementing any feature listed in `context/project-overview.md`'s feature-categories table — create its spec first, get it reviewed/confirmed if anything in it is uncertain, then implement against it. **Claude Code must consult the relevant feature spec before implementing that feature**, and must create one if it doesn't exist yet rather than implementing from memory of `product-overview.md` alone (the spec is where feature-level detail — exact flows, UI states, edge cases — belongs; `product-overview.md` stays at the product-requirements level).

## Required structure for each spec

```markdown
# NN. <Feature Name>

## Purpose
What this feature does and why, one or two sentences.

## Status
Confirmed / Partially defined / TODO / Future — per product-overview.md. Link back to the relevant section there.

## Requirements
Bullet list, derived from product-overview.md plus any detail clarified while scoping this spec.

## User flows
Step-by-step, one per distinct flow (e.g., "create a group," "add a student to an existing group").

## UI behavior
Screens/states involved, referencing context/ui-context.md conventions (components, layout patterns) rather than redefining them here.

## Business rules
Validation, permission checks, edge cases specific to this feature.

## Dependencies
Other features, architectural decisions (context/architecture.md open questions), or backend contracts this feature needs before/while being built.

## Open questions
Anything unresolved — copy forward unresolved items from product-overview.md that apply to this feature, plus anything new discovered while writing the spec. Do not resolve these by guessing.
```

Keep specs practical and specific to this project — not a generic feature-template essay. Omit a section if it genuinely doesn't apply to that feature (e.g., a pure-UI feature may have no "Business rules").
