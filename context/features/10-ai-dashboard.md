# 10. AI Dashboard

## Purpose

Staff create tasks and themes by hand or with AI. The AI Dashboard is where staff choose **which AI model each AI feature uses by default**, and see the models they can choose from ([product-overview.md](../../product-overview.md) §B.11, §B.9, §B.5). This phase builds the frontend against an in-memory mock, with no backend and no real generation.

**History** (2026-12-09):
- A first version treated "modules" as platform features with abstract plans. The user reviewed it and corrected it the same day: the AI models are the modules (Opus, Fable, Sonnet), and staff choose between them. That version was replaced.
- This spec records the user's answers from that correction, and is built.

## Scope and requirements

### Decisions (user, 2026-12-09)

- **Models offered:** Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, and Claude Haiku 5.5.
- **Who chooses:** the dashboard sets a **default model per AI feature**. The person generating a task or theme can switch to another model for that one generation, in the generation form (see [Connection to generation](#connection-to-generation)).
- **No plans.** The dashboard is about models only.
- **Model info:** the name and a short translated description. **No prices.**
- **Access:** the page needs `aiDashboard:view`, and changing defaults needs `aiDashboard:changeDefaults` ([15-permissions.md](./15-permissions.md)). Without it, each default model shows as text. The mock gives no permission for changing defaults, so everyone can, until one is created.
- **Text:** feature and description text are frontend translation keys. Model names are product names and aren't translated.

### Data model (interim)

An **interim view model**, not an API contract (`data/ai-dashboard.models.ts`).

- **`AiModel`:** `id` (the model id, such as `claude-opus-5-5`), `name` ("Claude Opus 5.5"), and `description` (a key).
- **`AiFeature`:**
  - `key` (`task-generation`, `theme-content`) and `icon`.
  - `name` and `description`, plus three keys of its own: the select's accessible name, the badge text, and the toast text. These sentences differ per feature, so they're whole keys rather than joined pieces.
  - `launch`: a route to the page where generation happens, or a `pending` note while that page doesn't exist.
  - `defaultModelId`.

Both features start on Claude Opus 5.5.

### Page: `/ai-dashboard`

At the existing menu item (Insights › AI Dashboard, `ti-sparkles`). Header "AI Dashboard", breadcrumb Dashboard › Insights › AI Dashboard, no header actions. Two cards:

1. **Default models.** A help line: "Each feature starts with its default model. When generating, staff can switch to another model for that one generation." Then a flush `list-group` with one row per AI feature:
   - On the left, a soft icon avatar, the name, and the description. Under them, the launch action:
     - Theme generation: **Generate a theme** (`btn-sm btn-label-primary`, `ti-sparkles`) to `/themes/new`.
     - Task generation: no button, and the muted note "Task generation will open from the Tasks page once it's built."
   - On the right (stacked below `md`): **Default model**, a `form-select` listing the four models. Its accessible name is "Default model for task generation", and so on per feature.
2. **AI models.** A help line, then one bordered card per model (`col-md-6 col-xxl-3`) with the name and description. A model that is some feature's default has a primary border and a `bg-label-success` badge per feature, such as "Default for task generation".

### Changing a default

- Choosing a model in a select **saves at once**, with no confirmation. It's one reversible choice, and the result is visible immediately.
- **While saving:** that select is disabled, with a small spinner and visually hidden "Saving…" by its label.
- **Success:** the badges move to the new model, and a toast says "Task generation now uses *Claude Sonnet 5.5* by default."
- **Failure:** an error toast ("Couldn't save the changes"), and the select returns to the saved model.

### Connection to generation

The dashboard doesn't generate; each feature owns its generation flow.

- **Theme generation:** the AI card in Themes slice 2 ([07-themes.md](./07-themes.md#ai-generation-slice-2-interim)) gets a **Model** select that starts at theme generation's default and applies to that one generation only.
- **Task generation:** the future Tasks feature does the same.
- **Shared defaults:** those forms need the defaults, so when the first of them is built, the defaults move from the feature-scoped `AiDashboardService` to a service both can reach. That isn't done now, because no form reads them yet.
- When Tasks exists, task generation's `launch` becomes a route.

### States

| State | What shows |
|---|---|
| First load | B7 spinner card |
| Error | `app-empty-state` error variant with **Try again** |
| No models | `ti-sparkles`, "No AI models yet", "AI models appear here once they're set up." |
| Saving, saved, save failed | As above |

### Mock and the service boundary

- `AiDashboardService`, provided on the feature route, is the only code that touches data: `overview()` (models and features) and `setDefaultModel(featureKey, modelId)`. Moving to HTTP changes only this file. Defaults live in memory, so a reload resets them.
- 300–600 ms latency.
- **Review-only switches,** read from the page URL by the service:
  - `?mock=fail` fails loading.
  - `?mock=empty` returns no models.
  - `?mock=save-fail` fails every change.

## Technical constraints

- **Folders:** `admin/features/ai-dashboard/`: `ai-dashboard.routes.ts` (lazy, claimed in `featureRoutes` with title and breadcrumb), `pages/ai-dashboard-page/`, and `data/` (models, mock, service). No sub-components: the page is two cards.
- **No PrimeNG.** Bootstrap cards, `list-group`, and `form-select` cover it.
- **Icons:** `ti-sparkles`, `ti-checklist`, `ti-category`, `ti-refresh`, all in the subset.
- **Text:** an `aiDashboard` key group in all four languages.
- **Bundle:** `ai-dashboard-routes` is a lazy 9.17 kB (3.01 kB transferred). No new dependencies.

## Out of scope

- Real AI calls, prompts, and the Tasks feature itself.
- The per-generation model select in the generation forms. It belongs to Themes slice 2 and Tasks.
- Prices, usage, token consumption, and statistics (§B.11 "eventually").
- API keys, provider settings, and model parameters such as effort.
- Who may change defaults in the real role matrix. The check itself exists since [15-permissions.md](./15-permissions.md).

## Acceptance criteria

All met on 2026-12-09:

- `/ai-dashboard` shows both AI features with their default model, and all four models with their descriptions and default badges. There are no prices.
- Changing a default by mouse or keyboard saves at once, shows the busy state, moves the badges, and toasts. A failure toasts and restores the select.
- Generate a theme opens `/themes/new`. Task generation shows its note, with no button.
- First load, error with Try again, and no models show their states.
- Four languages, light and dark, 320 to 1600px with no overflow, and no console errors.
- `npm run build` passes under budget, with `icons:check` and `i18n:check`.

## Dependencies

- **Needs:** Part B (done).
- **Feeds:** Themes slice 2 and Tasks, which add the per-generation Model select and read the defaults.
- **Still open:**
  1. Who may change defaults once permissions exist, and the permission keys. *Interim:* everyone.
  2. Whether generators may pick any of the four models, or only some. *Interim:* any.
  3. Usage and token statistics (§B.11): later here, in a separate spec, or dropped.
  4. The backend contract, including where the model list comes from. `AiDashboardService` is the only integration point.
