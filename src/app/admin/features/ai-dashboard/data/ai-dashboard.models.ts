// View models for the AI Dashboard, not an API contract (10-ai-dashboard.md). Staff choose which AI
// model each AI feature uses by default; the person generating can override it in the generation
// form (user decision, 2026-12-09).

/** An AI model staff can choose. The name is a product name and isn't translated. */
export interface AiModel {
  readonly id: string;
  readonly name: string;
  /** Translation key for a one-line description. No prices (user decision, 2026-12-09). */
  readonly description: string;
}

/**
 * Where staff use the feature. The consuming feature owns the flow; the dashboard only links to it.
 * `pending` means the consuming page doesn't exist yet, so no button may lead there.
 */
export type AiFeatureLaunch =
  | {
      readonly kind: 'route';
      readonly route: string;
      readonly label: string;
      /** The permission target the route needs (15-permissions.md). */
      readonly target: string;
    }
  | { readonly kind: 'pending'; readonly note: string };

/** A platform feature that generates content with AI. Every text field is a translation key. */
export interface AiFeature {
  readonly key: string;
  /** A full Tabler class written as a literal, so the icon checker sees it. */
  readonly icon: string;
  readonly name: string;
  readonly description: string;
  /** "Default model for task generation": the select's accessible name. */
  readonly selectLabel: string;
  /** "Default for task generation": the badge on the chosen model's card. */
  readonly defaultBadge: string;
  /** "Task generation now uses {{model}} by default.": the toast after a change. */
  readonly savedMessage: string;
  readonly launch: AiFeatureLaunch;
  readonly defaultModelId: string;
}

export interface AiOverview {
  readonly models: readonly AiModel[];
  readonly features: readonly AiFeature[];
}
