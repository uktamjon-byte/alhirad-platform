import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { AiFeature, AiModel } from '../../data/ai-dashboard.models';
import { AiDashboardService } from '../../data/ai-dashboard.service';

type LoadState = 'loading' | 'ready' | 'failed';

/**
 * The AI Dashboard at `/ai-dashboard`: the default AI model for each AI feature, and the models
 * staff can choose from (10-ai-dashboard.md).
 */
@Component({
  selector: 'app-ai-dashboard-page',
  imports: [AdminPageHeader, EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './ai-dashboard-page.html',
  host: { class: 'd-block' }
})
export class AiDashboardPage {
  protected readonly access = inject(Access);
  /** Shown instead of the select to users who may not change defaults. */
  protected modelName(modelId: string): string {
    return this.models().find(({ id }) => id === modelId)?.name ?? modelId;
  }

  private readonly service = inject(AiDashboardService);
  private readonly toasts = inject(Toasts);

  protected readonly loadState = signal<LoadState>('loading');
  protected readonly models = signal<readonly AiModel[]>([]);
  protected readonly features = signal<readonly AiFeature[]>([]);
  /** The feature whose default model is being saved, if any. */
  protected readonly saving = signal<string | null>(null);

  /** For each model, the features that use it by default, for the badges on its card. */
  protected readonly defaultsByModel = computed(() => {
    const byModel = new Map<string, AiFeature[]>();
    for (const feature of this.features()) {
      byModel.set(feature.defaultModelId, [...(byModel.get(feature.defaultModelId) ?? []), feature]);
    }
    return byModel;
  });

  constructor() {
    void this.load();
  }

  /** The consuming page to open, when it exists. */
  protected launchRoute(feature: AiFeature) {
    return feature.launch.kind === 'route' && this.access.can(feature.launch.target) ? feature.launch : null;
  }

  /** Shown instead of a button while the consuming page doesn't exist, so none leads nowhere. */
  protected pendingNote(feature: AiFeature): string | null {
    return feature.launch.kind === 'pending' ? feature.launch.note : null;
  }

  protected async load(): Promise<void> {
    this.loadState.set('loading');
    try {
      const overview = await this.service.overview();
      this.models.set(overview.models);
      this.features.set(overview.features);
      this.loadState.set('ready');
    } catch {
      this.loadState.set('failed');
    }
  }

  /**
   * Saves the model chosen in a feature's select. A change is one reversible choice, so it saves at
   * once with no confirmation; on failure the select goes back to the saved model.
   */
  protected async changeDefault(feature: AiFeature, select: HTMLSelectElement): Promise<void> {
    const modelId = select.value;
    if (modelId === feature.defaultModelId) {
      return;
    }
    this.saving.set(feature.key);
    try {
      const updated = await this.service.setDefaultModel(feature.key, modelId);
      this.features.update((features) =>
        features.map((candidate) => (candidate.key === updated.key ? updated : candidate))
      );
      const model = this.models().find((candidate) => candidate.id === modelId);
      this.toasts.success(updated.savedMessage, { model: model?.name ?? modelId });
    } catch {
      select.value = feature.defaultModelId;
      this.toasts.error('common.errors.saveFailed');
    } finally {
      this.saving.set(null);
    }
  }
}
