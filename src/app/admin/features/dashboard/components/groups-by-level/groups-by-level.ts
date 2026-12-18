import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Access } from '../../../../access/access';
import { LevelSummary } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';

type LoadState = 'loading' | 'ready' | 'failed';

/** One color per row, in level order, then around again. Decorative: the code and name identify it. */
const tones: readonly { badge: string; bar: string }[] = [
  { badge: 'bg-label-primary', bar: 'bg-primary' },
  { badge: 'bg-label-info', bar: 'bg-info' },
  { badge: 'bg-label-success', bar: 'bg-success' },
  { badge: 'bg-label-warning', bar: 'bg-warning' },
  { badge: 'bg-label-danger', bar: 'bg-danger' },
  { badge: 'bg-label-secondary', bar: 'bg-secondary' }
];

/**
 * How groups and their students spread across levels, in level order (13-dashboard.md). Each row
 * opens Groups filtered to that level. Bootstrap progress bars, no chart library (D7).
 */
@Component({
  selector: 'app-dashboard-groups-by-level',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './groups-by-level.html',
  styleUrl: './groups-by-level.scss',
  host: { class: 'd-block' }
})
export class GroupsByLevel {
  protected readonly access = inject(Access);
  private readonly service = inject(DashboardService);
  private readonly preferences = inject(Preferences);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  private readonly levels = signal<LevelSummary[] | null>(null);

  protected readonly rows = computed(() => {
    const language = this.preferences.language();
    return (this.levels() ?? []).map((level, index) => ({
      ...level,
      tone: tones[index % tones.length],
      groups: {
        key: pluralKey(level.groupCount, language, {
          one: 'dashboard.levels.groupCountOne',
          few: 'dashboard.levels.groupCountFew',
          many: 'dashboard.levels.groupCountMany',
          other: 'dashboard.levels.groupCountOther'
        }),
        count: formatNumber(level.groupCount, language)
      },
      students: {
        key: pluralKey(level.studentCount, language, {
          one: 'dashboard.levels.studentCountOne',
          few: 'dashboard.levels.studentCountFew',
          many: 'dashboard.levels.studentCountMany',
          other: 'dashboard.levels.studentCountOther'
        }),
        count: formatNumber(level.studentCount, language)
      },
      width: `${Math.round(level.share * 100)}%`
    }));
  });

  constructor() {
    void this.load();
  }

  /** Loads or refreshes the levels. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    if (this.levels()) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.levels.set(await this.service.groupsByLevel());
      this.state.set('ready');
    } catch {
      this.levels.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }
}
