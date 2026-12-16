import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatNumber, formatPercent } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { ThemeStatus as Status, statusLabels } from '../../../themes/data/themes.models';
import { ThemeStatusCounts } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';

type LoadState = 'loading' | 'ready' | 'failed';

/** The order around the ring and down the list, with each status's Bootstrap color. */
const segments: readonly { status: Status; color: string }[] = [
  { status: 'approved', color: 'text-success' },
  { status: 'pending', color: 'text-warning' },
  { status: 'rejected', color: 'text-danger' }
];

/**
 * How many themes are approved, pending, and rejected, as an SVG ring (13-dashboard.md, D12). The
 * ring is decorative: the list beside it carries every figure, and opens Themes with that filter.
 */
@Component({
  selector: 'app-dashboard-theme-status',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './theme-status.html',
  styleUrl: './theme-status.scss',
  host: { class: 'd-block' }
})
export class ThemeStatus {
  private readonly service = inject(DashboardService);
  private readonly preferences = inject(Preferences);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  private readonly counts = signal<ThemeStatusCounts | null>(null);

  protected readonly total = computed(() => {
    const counts = this.counts();
    return counts ? counts.approved + counts.pending + counts.rejected : 0;
  });

  protected readonly approvedShare = computed(() =>
    formatPercent((this.counts()?.approved ?? 0) / (this.total() || 1), this.preferences.language())
  );

  /** The circles set `pathLength` to 100, so lengths and offsets are percentages. */
  protected readonly rows = computed(() => {
    const counts = this.counts();
    if (!counts) {
      return [];
    }
    const language = this.preferences.language();
    let offset = 0;
    return segments.map(({ status, color }) => {
      const length = (counts[status] / (this.total() || 1)) * 100;
      const row = {
        status,
        color,
        label: statusLabels[status],
        count: formatNumber(counts[status], language),
        length,
        dash: `${length} ${100 - length}`,
        offset: -offset
      };
      offset += length;
      return row;
    });
  });

  constructor() {
    void this.load();
  }

  /** Loads or refreshes the counts. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    if (this.counts()) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.counts.set(await this.service.themeStatus());
      this.state.set('ready');
    } catch {
      this.counts.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }
}
