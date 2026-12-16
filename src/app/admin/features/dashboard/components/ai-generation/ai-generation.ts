import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { AiDefault } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';

type LoadState = 'loading' | 'ready' | 'failed';

/**
 * Each AI feature's default model, read-only (13-dashboard.md). Defaults change only on the AI
 * Dashboard, which Manage models opens. No usage statistics (§B.11).
 */
@Component({
  selector: 'app-dashboard-ai-generation',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './ai-generation.html',
  host: { class: 'd-block' }
})
export class AiGeneration {
  private readonly service = inject(DashboardService);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  protected readonly defaults = signal<AiDefault[] | null>(null);

  constructor() {
    void this.load();
  }

  /** Loads or refreshes the defaults. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    if (this.defaults()) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.defaults.set(await this.service.aiDefaults());
      this.state.set('ready');
    } catch {
      this.defaults.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }
}
