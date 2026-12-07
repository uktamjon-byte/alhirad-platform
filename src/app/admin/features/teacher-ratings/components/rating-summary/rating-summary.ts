import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import {
  formatDecimal,
  formatNumber,
  formatPercent,
  pluralKey
} from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { TeacherRatingSummary, maxScore, scores } from '../../data/teacher-ratings.models';

/**
 * A teacher's student ratings at a glance: the average, the count, and how many gave each score.
 * Titled by its source, so another source can get its own card later.
 */
@Component({
  selector: 'app-rating-summary',
  imports: [TranslocoPipe],
  templateUrl: './rating-summary.html',
  styleUrl: './rating-summary.scss',
  host: { class: 'card' }
})
export class RatingSummary {
  private readonly preferences = inject(Preferences);

  readonly summary = input.required<TeacherRatingSummary>();

  protected readonly average = computed(() => {
    const average = this.summary().averageScore;
    return average === null ? null : formatDecimal(average, this.preferences.language());
  });

  protected readonly max = computed(() => formatNumber(maxScore, this.preferences.language()));

  protected readonly basedOn = computed(() => {
    const count = this.summary().ratingCount;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'teacherRatings.summary.basedOnOne',
      few: 'teacherRatings.summary.basedOnFew',
      many: 'teacherRatings.summary.basedOnMany',
      other: 'teacherRatings.summary.basedOnOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  // One row per score, highest first. Each row's numbers are written out, so the bar length is
  // never the only cue.
  protected readonly rows = computed(() => {
    const { distribution, ratingCount } = this.summary();
    const language = this.preferences.language();
    return scores.map((score) => {
      const count = distribution[score];
      const fraction = ratingCount ? count / ratingCount : 0;
      return {
        score,
        label: formatNumber(score, language),
        count: formatNumber(count, language),
        percent: formatPercent(fraction, language),
        width: fraction * 100
      };
    });
  });
}
