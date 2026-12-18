// MOCK seed for the AI Dashboard (10-ai-dashboard.md). The models and the AI features are the ones
// the user named (2026-12-09); both features start on Claude Opus 5.5.

import { AiFeature, AiModel } from './ai-dashboard.models';

/**
 * Review-only switches, read from the page URL by the service: `?mock=fail` fails loading,
 * `?mock=empty` returns no models, and `?mock=save-fail` fails every default-model change.
 */
export const mockSwitchParam = 'mock';

/** Most capable first. */
export const mockModels: readonly AiModel[] = [
  { id: 'claude-fable-5-2', name: 'Claude Fable 5.2', description: 'aiDashboard.modelDescriptions.fable' },
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', description: 'aiDashboard.modelDescriptions.opus' },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', description: 'aiDashboard.modelDescriptions.sonnet' },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', description: 'aiDashboard.modelDescriptions.haiku' }
];

export function createMockFeatures(): AiFeature[] {
  return [
    {
      key: 'task-generation',
      icon: 'ti-checklist',
      name: 'aiDashboard.features.taskGeneration.name',
      description: 'aiDashboard.features.taskGeneration.description',
      selectLabel: 'aiDashboard.features.taskGeneration.selectLabel',
      defaultBadge: 'aiDashboard.features.taskGeneration.defaultBadge',
      savedMessage: 'aiDashboard.features.taskGeneration.saved',
      launch: { kind: 'pending', note: 'aiDashboard.launch.tasksPending' },
      defaultModelId: 'claude-opus-5-5'
    },
    {
      key: 'theme-content',
      icon: 'ti-category',
      name: 'aiDashboard.features.themeContent.name',
      description: 'aiDashboard.features.themeContent.description',
      selectLabel: 'aiDashboard.features.themeContent.selectLabel',
      defaultBadge: 'aiDashboard.features.themeContent.defaultBadge',
      savedMessage: 'aiDashboard.features.themeContent.saved',
      launch: {
        kind: 'route',
        route: '/themes/new',
        label: 'aiDashboard.launch.generateThemeContent',
        target: 'themes:create'
      },
      defaultModelId: 'claude-opus-5-5'
    }
  ];
}
