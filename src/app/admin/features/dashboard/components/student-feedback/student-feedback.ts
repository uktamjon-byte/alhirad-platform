import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatDate, formatDecimal, formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { maxScore, scoreTone } from '../../../teacher-ratings/data/teacher-ratings.models';
import { StudentFeedbackSummary } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';

type LoadState = 'loading' | 'ready' | 'failed';

/** How many comments the widget lists (D11). */
const visibleItems = 3;

/**
 * Student ratings (13-dashboard.md, D4, D10, D11): the average, how many came in each week, and the
 * newest comments. Never the student. Only for staff who may see Teacher Ratings; teachers never
 * see it (§B.12). The chart is plain CSS.
 */
@Component({
  selector: 'app-dashboard-student-feedback',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './student-feedback.html',
  styleUrl: './student-feedback.scss',
  host: { class: 'd-block' }
})
export class StudentFeedback {
  private readonly service = inject(DashboardService);
  private readonly preferences = inject(Preferences);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  private readonly feedback = signal<StudentFeedbackSummary | null>(null);

  /** Everything the template shows, or null when there are no ratings. */
  protected readonly view = computed(() => {
    const feedback = this.feedback();
    if (!feedback || feedback.averageScore === null) {
      return null;
    }
    const language = this.preferences.language();
    const max = formatNumber(maxScore, language);
    const highest = Math.max(1, ...feedback.weeks.map((week) => week.count));
    return {
      average: formatDecimal(feedback.averageScore, language),
      total: formatNumber(feedback.ratingCount, language),
      weeks: feedback.weeks.map((week) => ({
        date: formatDate(week.start, language),
        count: formatNumber(week.count, language),
        height: `${(week.count / highest) * 100}%`
      })),
      items: feedback.latestComments.map((item) => ({
        ...item,
        tone: scoreTone(item.score),
        score: { score: formatNumber(item.score, language), max },
        // Date only, as Teacher Ratings shows it.
        date: formatDate(item.submittedAt, language)
      }))
    };
  });

  constructor() {
    void this.load();
  }

  /** Loads or refreshes the ratings. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    if (this.feedback()) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.feedback.set(await this.service.studentFeedback(visibleItems));
      this.state.set('ready');
    } catch {
      this.feedback.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }
}
