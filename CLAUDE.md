# alhirad-ai — Education Platform Admin Panel

An Angular admin panel for a learning-center/education platform: staff (admins, teachers, top management) manage users, groups, educational content (themes, levels, tasks — manual or AI-generated), the library, and attendance. A student interface and several other capabilities are part of the long-term product vision but are **not** part of the current implementation phase (see [context/project-overview.md](context/project-overview.md)).

## The `context/` folder

`context/` is this project's persistent memory across Claude Code sessions. It holds six global files plus a `features/` folder for per-feature specs:

| File | Answers |
|---|---|
| [context/project-overview.md](context/project-overview.md) | What is this product, who's it for, what's in/out of scope right now? |
| [context/architecture.md](context/architecture.md) | What's actually in the stack, and how is the app structured? |
| [context/ui-context.md](context/ui-context.md) | What should things look like — tokens, typography, components, icons? |
| [context/code-standards.md](context/code-standards.md) | How do we write Angular/TypeScript/SCSS here? |
| [context/ai-workflow-rules.md](context/ai-workflow-rules.md) | How should Claude Code scope, sequence, and verify work? |
| [context/progress-tracker.md](context/progress-tracker.md) | Where are we right now, and what's next? |
| [context/features/](context/features/) | Numbered, concise per-feature specs (purpose, scope and requirements, technical constraints, out of scope, acceptance criteria, dependencies). See [context/features/README.md](context/features/README.md) for the convention. |

Root-level [product-overview.md](product-overview.md) and [product-scope.md](product-scope.md) remain the detailed, feature-by-feature source documents (Confirmed / Partially defined / TODO / Future tags) that `context/project-overview.md` summarizes from.

## When to consult what

- **Before starting any task:** read `context/progress-tracker.md` for current state, then `context/architecture.md` and `context/ui-context.md` for standing technical/design decisions.
- **Before implementing a specific feature:** read its spec in `context/features/`. If no spec exists yet for that feature, create one first (using the `context/features/README.md` convention) before writing code.
- **Before writing any Angular/TypeScript/SCSS code:** follow `context/code-standards.md`.
- **Before scoping, splitting, or verifying a task:** follow `context/ai-workflow-rules.md`.
- **After finishing a task:** update `context/progress-tracker.md`, and update any context file whose decisions changed as a result of the work.

## Rules

- Do not invent product requirements, architecture, or design decisions that aren't recorded in `context/` or `product-overview.md`. If something is unclear, record it as an open question (in the relevant file and/or `progress-tracker.md`) rather than assuming an answer.
- Do not silently resolve a TODO/unresolved item from `product-overview.md` or a feature spec — resolving it requires an explicit decision from the user.
- Do not ignore established conventions in `architecture.md`, `ui-context.md`, or `code-standards.md` to take a shortcut. If an existing convention genuinely doesn't fit a new situation, raise it rather than deviating silently.
- Do not duplicate content across context files — link to the file that owns a given decision instead of re-explaining it.
