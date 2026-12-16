import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatDate, formatDateTime, formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { ThemeCategory, categoryLabels } from '../../../themes/data/themes.models';
import { ReviewQueue } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';

type LoadState = 'loading' | 'ready' | 'failed';

/** How many themes the widget lists; View all opens the rest on the Themes page. */
const visibleItems = 5;

/** Full Tabler classes and soft colors, written as literals so the checkers see them. */
const categoryIcons: Readonly<Record<ThemeCategory, { icon: string; tone: string }>> = {
  topic: { icon: 'ti-category', tone: 'bg-label-info' },
  grammar: { icon: 'ti-book', tone: 'bg-label-primary' }
};

/** Whole calendar days from the date to today, so yesterday evening is 1. */
function daysSince(date: Date): number {
  const midnight = (value: Date) => new Date(value).setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((midnight(new Date()) - midnight(date)) / (24 * 60 * 60 * 1000)));
}

/**
 * The themes awaiting review, the longest-waiting first (13-dashboard.md, D2). It only links to
 * them: approving and rejecting belong to the Themes module.
 */
@Component({
  selector: 'app-dashboard-awaiting-review',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './awaiting-review.html',
  host: { class: 'd-block' }
})
export class AwaitingReview {
  private readonly service = inject(DashboardService);
  private readonly preferences = inject(Preferences);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  private readonly queue = signal<ReviewQueue | null>(null);

  protected readonly total = computed(() => this.queue()?.total ?? 0);
  protected readonly formattedTotal = computed(() =>
    formatNumber(this.total(), this.preferences.language())
  );

  protected readonly rows = computed(() => {
    const language = this.preferences.language();
    return (this.queue()?.items ?? []).map((item) => ({
      ...item,
      ...categoryIcons[item.category],
      waited: this.waited(daysSince(item.waitingSince)),
      category: categoryLabels[item.category],
      date: formatDate(item.waitingSince, language),
      dateTime: formatDateTime(item.waitingSince, language)
    }));
  });

  constructor() {
    void this.load();
  }

  private waited(days: number): { key: string; count: string } {
    const language = this.preferences.language();
    const key =
      days === 0
        ? 'dashboard.review.today'
        : pluralKey(days, language, {
            one: 'dashboard.review.daysOne',
            few: 'dashboard.review.daysFew',
            many: 'dashboard.review.daysMany',
            other: 'dashboard.review.daysOther'
          });
    return { key, count: formatNumber(days, language) };
  }

  /** Loads or refreshes the list. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    if (this.queue()) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.queue.set(await this.service.reviewQueue(visibleItems));
      this.state.set('ready');
    } catch {
      this.queue.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }
}
