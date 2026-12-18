# Feature Specifications — Convention

This folder holds one Markdown spec per application feature. This file establishes the convention and the rule for creating them. Do not pre-create specs for features that aren't about to be implemented.

Current specs: [01-design-system.md](./01-design-system.md), [02-admin-dashboard-shell.md](./02-admin-dashboard-shell.md), [03-localization.md](./03-localization.md), [04-application-foundation.md](./04-application-foundation.md), [05-library.md](./05-library.md), [06-levels.md](./06-levels.md), [07-themes.md](./07-themes.md) (slice 1 built), [08-teacher-ratings.md](./08-teacher-ratings.md) (built), [09-groups.md](./09-groups.md) (built), [10-ai-dashboard.md](./10-ai-dashboard.md) (built), [11-students.md](./11-students.md) (built), [12-teachers.md](./12-teachers.md) (built), [13-dashboard.md](./13-dashboard.md) (built, with the visual refresh), [14-roles.md](./14-roles.md) (built), [15-permissions.md](./15-permissions.md) (built).

## Naming

`NN-feature-name.md`, zero-padded two-digit prefix in rough build order, kebab-case name. Example future names (illustrative only — not yet created): `04-authentication.md`, `05-user-management.md`. Numbering reflects sequence, not priority weighting — it's fine to insert e.g. `03a-` if a feature needs to split later (see `ai-workflow-rules.md` → feature-scoping rules).

## When to create one

Before implementing any feature listed in `context/project-overview.md`'s feature-categories table — create its spec first, get it reviewed/confirmed if anything in it is uncertain, then implement against it. **Claude Code must consult the relevant feature spec before implementing that feature**, and must create one if it doesn't exist yet rather than implementing from memory of `product-overview.md` alone.

## Required structure for each spec

```markdown
# NN. <Feature Name>

## Purpose
What this feature does and why, in one or two sentences. Link the relevant product-overview.md section.

## Scope and requirements
What gets built, as a short list. Include key user flows or screens only where the requirement isn't clear without them.

## Technical constraints
Only what's specific to building this feature. Link to global rules rather than restating them.

## Out of scope
What a reader might assume is included but isn't.

## Acceptance criteria
Checkable statements that define done.

## Dependencies
Features, decisions, or backend contracts needed before or during this work, and what this feature unblocks.
```

## Writing style

A spec is a concise implementation guide, not a technical report. Aim for a page or two.

**Each thing lives in one place.** A spec links to the file that owns a topic, and doesn't copy it:

| Content | Where it belongs |
|---|---|
| Design tokens, UI conventions, icon rules | `ui-context.md` |
| Stack, build configuration, architectural decisions and the evidence behind them | `architecture.md` |
| Coding rules, folder structure | `code-standards.md` |
| Workflow and verification rules | `ai-workflow-rules.md` |
| Status, next steps, index of open questions | `progress-tracker.md` |

**Keep out of specs:**

- Evidence, measurements, and options considered. Keep evidence only where it preserves an important decision, and record it with that decision in the owning file.
- Rules that apply beyond this feature. Move them to the owning file.
- Open questions. Record them in the context file that owns the topic and index them in `progress-tracker.md`. If one blocks a feature, list it under Dependencies. Don't resolve them by guessing.
